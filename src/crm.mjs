// Synthetic messages and simulated connector only. No external writes occur.
const scenarios = [
  {id:'new', key:'event-101', request:'invoice', label:'Новая заявка', text:'Нужен счёт на оплату услуг.'},
  {id:'repeat', key:'event-101', request:'invoice', label:'Повтор того же события', text:'Нужен счёт на оплату услуг.'},
  {id:'update', key:'event-102', request:'invoice', label:'Уточнение к заявке', text:'Уточнение: счёт нужен к пятнице.'},
  {id:'other', key:'event-201', request:'access', label:'Отдельная заявка', text:'Не открывается рабочая программа.'},
  {id:'failure', key:'event-301', request:'act', label:'Ошибка записи и повтор', text:'Нужен акт за прошлый месяц.'},
  {id:'unknown', key:'event-401', request:'unknown', label:'Нужен ручной разбор', text:'Поговорим завтра.'},
];

// Small transparent rules, not an AI model. Unknown text requires human review.
export function classify(text) {
  const normalized = String(text).toLocaleLowerCase('ru').replaceAll('ё', 'е');
  if (/(^|[^а-я])счет(?:а|у|ом|е)?([^а-я]|$)/u.test(normalized)) {
    return {category:'invoice', title:'Подготовить счёт на услуги', department:'Бухгалтерия'};
  }
  if (/(^|[^а-я])акт(?:а|у|ом|е|ы)?([^а-я]|$)/u.test(normalized)) {
    return {category:'act', title:'Подготовить акт за прошлый месяц', department:'Бухгалтерия'};
  }
  if (/программ|не открывается|нет доступа|не работает/u.test(normalized)) {
    return {category:'technical', title:'Проверить доступ к программе', department:'Техническая поддержка'};
  }
  return {category:'unknown', title:'Разобрать заявку вручную', department:'Ручной разбор'};
}

export function initial() {
  return {tasks:[], log:[], pending:[], processed:[], links:{}, nextTaskId:17,
    events:scenarios.map(({id,key,text,label})=>({id,key,text,label}))};
}

// Mutates and returns state. Callers persist it after each successful action.
export function apply(state, action) {
  const event = scenarios.find(e=>e.id===action?.id);
  if (!event || !['process','retry'].includes(action?.type)) throw new Error('Unknown CRM action');
  if (action.type==='retry' && event.id!=='failure') throw new Error('Only failed writes can be retried');
  const log = (decision, kind, text) => state.log.unshift({
    eventId: event.id, taskId: state.links[event.request] ?? null, decision,
    kind, text: `[${event.key}] ${text}`
  });
  if (state.processed.includes(event.key)) {
    log('duplicate','warn',`Дубликат отклонён: ${event.text} Повторная задача не создана.`);
    return state;
  }
  if (event.id==='failure' && action.type==='process') {
    if (!state.pending.includes(event.id)) state.pending.push(event.id);
    log('failed','error','Ошибка записи в тестовой CRM: акт не записан. Можно повторить запись.');
    return state;
  }
  if (action.type==='retry' && !state.pending.includes(event.id)) throw new Error('No failed write to retry');
  let task = state.tasks.find(t=>t.id===state.links[event.request]);
  const created = !task;
  const classification = classify(event.text);
  if (!task) {
    task = {id:state.nextTaskId++,title:classification.title,department:classification.department,updates:[]};
    state.tasks.push(task);
    state.links[event.request] = task.id;
  }
  if (event.id==='update') task.updates.push(event.text);
  state.processed.push(event.key);
  state.pending = state.pending.filter(id=>id!==event.id);
  if (event.id==='update') {
    log(created?'created':'updated','ok',`${created?'Создана задача':'Обновлена задача'} #${task.id}: ${event.text}${created?' Исходная заявка ещё не обработана.':''}`);
  } else {
    log(action.type==='retry'?'retried':created?'created':'linked', classification.category==='unknown'?'warn':'ok',`${created?'Создана задача':'Заявка связана с задачей'} #${task.id}: ${task.title}. Отдел: ${task.department}.${action.type==='retry'?' Повторная запись выполнена.':''}`);
  }
  return state;
}
