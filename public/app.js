const view = document.querySelector('#view')
const status = document.querySelector('#status')
let mode, version, selected, state, busy = false
const page = () => location.hash === '#booking' ? 'booking' : 'crm'

const paths = {
  arrow:'M4 12h16m-7-7 7 7-7 7',
  ok:'m5 12 5 5L20 7',
  warn:'M5 8h13l-4-4M19 16H6l4 4',
  error:'M6 6l12 12M6 18 18 6',
  message:'M3 4h18v13H9l-6 4z M7 9h10M7 13h6',
  reset:'M4 10a8 8 0 1 1 2 8M4 4v6h6',
  seat:'M5 12V6q0-3 3-3h8q3 0 3 3v6M4 12h16v6H4zM6 18v3m12-3v3'
}
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`
const button = (action,text,id='',cls='primary') =>
  `<button class="${cls}" data-action="${action}" data-id="${id}">${text}${cls==='primary'?icon('arrow'):''}</button>`
const empty = text => `<p class="empty">${text}</p>`

function decision(row){
  const n = '№ '+row.taskId
  const task = state.tasks.find(t=>t.id===row.taskId)
  const event = state.events.find(e=>e.id===row.eventId)
  if(!event) return null // Records saved before structured decisions
  const labels = {
    created:['Создана задача '+n, event.id==='update' ? 'Уточнение поступило раньше заявки.' : task?.department+' · '+task?.title],
    duplicate:['Дубликат отклонён','Событие уже обработано. Задача '+n+' без изменений.'],
    updated:['Задача '+n+' обновлена',event.text],
    linked:['Заявка связана с задачей '+n,'Уточнение поступило раньше заявки.'],
    failed:['Запись не прошла','Сбой в тестовой CRM. Задача не создана.'],
    retried:['Создана задача '+n,'Повторная запись выполнена. '+task?.title+'.']
  }
  return labels[row.decision]
}

function audit(){
  const rows = state.log.map((row,i)=>{
    const label = mode==='crm' && decision(row)
    const body = label ? `<strong>${label[0]}</strong><p>${label[1]}</p>` : row.text
    return `<li class="${row.kind}"><span class="mark">${icon(row.kind)}</span>
      <div>${body}</div><small>${String(state.log.length-i).padStart(2,'0')}</small></li>`
  })
  return `<section class="journal"><h2>Журнал действий</h2>
    ${rows.length?`<ol>${rows.slice(0,2).join('')}</ol>`:empty(mode==='crm'?
      'Здесь будет видно, кому досталась заявка и что произошло при повторе.':
      'Здесь появятся согласование и условия каждой тестовой записи.')}
    ${rows.length>2?`<details><summary>Предыдущие действия (${rows.length-2})</summary><ol>${rows.slice(2).join('')}</ol></details>`:''}
    ${mode==='crm' && rows.length?`<details><summary>Подробности событий</summary>
      ${state.log.map(r=>`<p class="raw">${r.text}</p>`).join('')}</details>`:''}
    </section>`
}

const actions = {
  new:'Обработать заявку',repeat:'Проверить повтор',update:'Уточнить срок по счёту',
  other:'Проверить сбой программы',failure:'Вызвать сбой',unknown:'Разобрать неясный запрос'
}
function inbox(){
  const {events,tasks,log,pending,processed} = state
  const row = log[0]
  const current = events.find(e=>e.id===row?.eventId)
  const task = tasks.find(t=>t.id===row?.taskId)
  const retry = pending.length>0
  const duplicate = row?.decision==='duplicate'
  const replayed = log.some(r=>r.decision==='duplicate' && ['new','repeat'].includes(r.eventId))
  const next = retry ? 'failure' : events.find(e=>
    e.id==='repeat' ? !replayed : !processed.includes(e.key)
  )?.id
  const label = id=>id==='failure' && processed.includes('event-301')?'Повторить событие':actions[id]
  const control = (id,cls)=>id==='failure' && retry?
    button('retry','Повторить запись',id,cls):button('process',label(id),id,cls)
  const heading = current ? decision(row)[0] : log.length?'Задачи в CRM':'Одна заявка — одна задача'
  const summary = current ? current.text : log.length?'Сохранённые события в журнале':events[0].text
  const result = task ? `<p class="owner">${task.department} · ${task.title}</p>`:
    empty(retry?'Задача не создана. Можно повторить запись.':
      log.length?'Выберите пример ниже.':'Проверьте, что будет, если сообщение придёт дважды.')
  const branch = active=>`<div class="branch" role="group" aria-label="Проверка события">
    <span class="${active==='new'?'chosen':''}">Новая заявка<b>Новая задача</b></span>
    <span class="${active==='repeat'?'chosen':''}">Повтор<b>Без новой задачи</b></span></div>`
  const flow = duplicate || (row?.decision==='created' && current.id!=='update') || !log.length ?
    branch(duplicate?'repeat':task?'new':''):''
  const main = `<section class="outcome">
    <p class="source">${icon('message')}${summary}</p>
    <h1 tabindex="-1">${duplicate?`Дубликат отклонён<span>Задача № ${task.id} без изменений</span>`:heading}</h1>
    ${result}${flow}
    ${retry && row?.decision!=='failed'?'<p class="pending">Акт за прошлый месяц ещё не записан.</p>':''}
    <div class="actions">${next?control(next,'primary'):'<a href="#booking">Перейти к записи и акциям →</a>'}</div>
    </section>`
  const list = events.filter(e=>e.id!==next).map(e=>
    `<div class="example"><div><b>${e.label}</b><p>${e.text}</p><small>${e.key}</small></div>
    ${control(e.id,'plain')}</div>`).join('')
  const cards = tasks.map(t=>`<article><b>№ ${t.id} · ${t.department}</b>
    <h3>${t.title}</h3>${t.updates.map(u=>`<p>${u}</p>`).join('')}</article>`).join('')
  return `<div class="lead">${main}${audit()}</div><div class="below">
    <section><h2>Другие примеры</h2>${list}</section>
    <section><h2>Задачи в CRM <small>Всего: ${tasks.length}</small></h2>
    ${cards||empty('Пока нет задач.')}</section></div>`
}

function calendar(){
  const {days,offer:o,clients} = state
  const active = o && o.remaining>0
  const eligible = d=>d.booked*2<d.capacity
  const day = days.find(d=>d.id===(active?o.id:selected || o?.id)) ?? days.find(eligible) ?? days[0]
  selected = day.id
  const free = day.capacity-day.booked
  const offer = o?.id===day.id ? o : null
  const seats = Array.from({length:day.capacity},(_,i)=>
    `<span class="${i<day.booked?'taken':''}">${icon('seat')}</span>`).join('')
  const setup = eligible(day) ? `<div class="controls">
    <label>Скидка<select id="discount"><option value="5">5%</option><option value="10" selected>10%</option><option value="15">15%</option></select></label>
    <label>Мест по акции<select id="count">${[1,2,3].filter(n=>n<=free).map(n=>`<option ${n===2?'selected':''}>${n}</option>`).join('')}</select></label></div>
    ${button('propose','Подготовить пост',day.id)}` : empty('Для акции выберите день с загрузкой ниже 50%.')
  const book = free ? button('book','+ Тестовая запись',day.id, active||offer?'primary':'secondary'):''
  const title = !free?'Все места заняты':!offer?`Свободно ${free} из ${day.capacity} мест`:
    !offer.approved?'Черновик для Telegram':active?`Скидка ${o.discount}% одобрена`:'Лимит скидок исчерпан'
  const preview = offer ? (offer.approved?
    `<p>${active?`Осталось мест по акции: ${o.remaining} из ${o.count}`:free?'Следующая запись — без скидки.':'Выберите другой день.'}</p>`:
    `<p>${o.text}</p>`):''
  let controls = setup+book
  if(active){
    controls = o.approved ? book :
      button('approve','Согласовать пост')+button('discard','Отменить','','secondary')
  }else if(offer){
    controls = book+(eligible(day)?`<details><summary>Новая акция</summary>${setup}</details>`:'')
  }
  const main = `<section class="outcome booking"><p class="source">${day.label} 2027${offer?' · Свободно '+free+' из '+day.capacity:''}</p>
    <h1 tabindex="-1">${title}</h1><div class="seats" aria-hidden="true">${seats}</div>
    ${preview}<div class="actions">${controls}</div>
    ${offer?.approved?'<details><summary>Согласованный текст</summary><p>'+o.text+'</p></details>':''}
    <p class="note">Шаблон для Telegram · Ничего не отправлено</p></section>`
  const week = days.map(d=>`<button class="day" data-action="day" data-id="${d.id}"
    aria-pressed="${day===d}" ${active && day!==d?'disabled':''}>
    <b>${d.label.split(' января')[0]}</b><meter min="0" max="${d.capacity}" value="${d.booked}" aria-label="Занято"></meter>
    ${d.booked} из ${d.capacity}<small>${eligible(d)?'Для акции':'—'}</small></button>`).join('')
  const list = clients.map(c=>`<div class="client"><div><b>${c.name}</b> · ${c.inactiveDays} дн. без визита
    <p>${c.consent?'Есть согласие':'Нет согласия'} · ${c.eligible?'Можно предложить':c.consent?'Недавний визит':'Исключён'}</p></div>
    ${c.eligible?`<details><summary>Пример сообщения</summary><p>${c.text}</p></details>`:''}</div>`).join('')
  return `<div class="lead">${main}${audit()}</div>
    <section class="week-section"><h2>Загрузка студии <small>Январь 2027</small></h2>
    <p>Занятые места по дням. Акция доступна при загрузке ниже 50%.${active?' Дата закреплена за акцией.':''}</p>
    <div class="week">${week}</div></section>
    <section class="clients"><h2>Кому предложить запись <small>${clients.filter(c=>c.eligible).length} из ${clients.length}</small></h2>
    <p>Только с согласия клиента и спустя 60 дней после визита.</p>${list}</section>`
}

function render(){
  document.querySelectorAll('nav a').forEach(a=>{
    if(a.hash==='#'+mode) a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  })
  view.innerHTML = (mode==='crm'?inbox():calendar())+
    '<div class="end">'+button('reset',icon('reset')+'Сбросить демо','','plain')+'</div>'
  view.dataset.version=version
}
function showResult(){
  view.querySelector('h1').focus({preventScroll:true})
  window.scrollTo(0,0)
}

async function request(action) {
  if (busy) return
  busy=true
  status.textContent=''
  const target=page()
  if (mode!==target) view.textContent='Загрузка…'
  try {
    const response=await fetch('/api/'+target,action ? {method:'POST',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({version,action})}: {})
    if (!response.ok && response.status!==409) throw Error()
    const result=await response.json()
    if (target!==mode || action?.type==='reset') selected=null
    mode=target
    state=result.state
    version=result.version
    render()
    if(action) showResult()
    else window.scrollTo(0,0)
    status.className=response.status===409?'warn':action?.type==='reset'?'ok':state.log[0]?.kind || 'ok'
    status.classList.toggle('notice',response.status===409)
    if (response.status===409) status.textContent='Данные изменились в другой вкладке. Проверьте их и повторите действие.'
    else if (action) status.textContent=action.type==='reset'?'Демо сброшено.':state.log[0]?.text
  } catch {
    status.className='error notice'
    if (mode!==target) view.replaceChildren()
    window.scrollTo(0,0)
    status.textContent='Не удалось обновить данные. Проверьте сервер и перезагрузите страницу.'
  } finally {
    busy=false
    if (target!==page()) request()
  }
}
view.addEventListener('click',e=>{
  const el=e.target.closest('button')
  if (!el || busy || mode!==page()) return
  const {action:type,id}=el.dataset
  if (type==='day') {
    selected=id
    status.className=''
    status.textContent=''
    render()
    return showResult()
  }
  if (type==='reset' && !confirm('Начать этот сценарий заново? Тестовые изменения и журнал этого раздела будут сброшены.')) return
  const action={type,id}
  if(type==='propose') {
    action.discount=Number(document.querySelector('#discount').value)
    action.count=Number(document.querySelector('#count').value)
  }
  if(type==='approve') action.version=state.offer.version
  request(action)
})
window.addEventListener('hashchange',()=>request())
request()
