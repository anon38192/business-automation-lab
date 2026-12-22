const view = document.querySelector('#view')
const status = document.querySelector('#status')
let mode, version, selected, state, busy = false
const page = () => location.hash === '#booking' ? 'booking' : 'crm'
const empty = text => `<p class="empty">${text}</p>`
const tag = (text,kind='ok') => `<span class="tag ${kind}">${text}</span>`
const button = (action,text,id='',cls='primary') =>
  `<button class="${cls}" data-action="${action}" data-id="${id}">${text}</button>`
const panel = (title,html,aside='') =>
  `<section><div class="row"><h2>${title}</h2>${aside}</div>${html}</section>`

function audit(items) {
  const rows = items.map(({text,kind},i) =>
    `<li><b class="${kind}">${String(items.length-i).padStart(2,'0')}</b>${text}</li>`).join('')
  return panel('Журнал действий',rows ? `<ol>${rows}</ol>` : empty('Здесь появится результат каждого шага.'),
    '<small>Сначала новые</small>')
}

function inbox() {
  const {events,tasks,log,pending} = state
  const queue = events.map((e,i) => {
    const retry = pending.includes(e.id)
    return `<div class="event">
      <small>0${i+1}</small><div><b>${e.label}</b><p>${e.text}</p><small>${e.key}</small></div>
      ${button(retry?'retry':'process',retry?'Повторить':e.id==='failure'?(state.processed.includes(e.key)?'Повторить событие':'Вызвать сбой'):'Проверить',e.id,
        retry || (!log.length && !i) ? 'primary' : 'outline')}
    </div>`
  }).join('')
  const cards = tasks.map(t => `<article><small>№ ${t.id}</small> ${tag(t.department)}
    <h3>${t.title}</h3>${t.updates.map(u=>`<p>${u}</p>`).join('')}</article>`).join('')
  return `<div class="grid"><div>
    ${panel('Входящие',queue,tag(events.length+' сценариев','muted'))}
    <p class="hint">Первые два сообщения имеют один номер события. Проверьте оба и сравните число задач.</p>
    </div><div>
    ${panel('Задачи в CRM', cards || empty('Проверьте первое сообщение, чтобы создать задачу.'),
      tag('Всего: '+tasks.length))}
    ${pending.length ? '<div class="alert">Запись не прошла. Нажмите «Повторить» в пятом сценарии.</div>':''}
    ${audit(log)}</div></div>`
}

function calendar() {
  const {days,offer:o,clients,log} = state
  const active = o && o.remaining>0
  const eligible = d => d.booked*2 < d.capacity
  const day = days.find(d=>d.id===(active?o.id:selected)) ?? days.find(eligible) ?? days[0]
  selected = day.id
  const week = days.map(d=>`<button class="day ${eligible(d)?'low':''}" data-action="day" data-id="${d.id}"
    aria-pressed="${day===d}" ${active && day!==d?'disabled':''}>
    ${d.label.split(' января')[0]}<meter min="0" max="${d.capacity}" value="${d.booked}"></meter>
    <strong>${d.booked} из ${d.capacity}</strong></button>`).join('')
  const schedule = panel('Загрузка студии',`<div class="week">${week}</div>
    <p class="hint">Январь 2027 · Выделены дни с загрузкой ниже 50%. Для них можно предложить скидку.</p>`,
    tag(days.filter(eligible).length+' дн. для акции','muted'))
  const setup = eligible(day) ? `
    <div class="controls"><label>Скидка<select id="discount"><option value="5">5%</option><option value="10" selected>10%</option><option value="15">15%</option></select></label>
    <label>Мест по акции<select id="count">${[1,2,3].filter(n=>n<=day.capacity-day.booked).map(n=>`<option ${n===2?'selected':''}>${n}</option>`).join('')}</select></label></div>
    ${button('propose','Подготовить пост',day.id)}` : empty('Для акции выберите день с загрузкой ниже 50%.')
  const preview = o ? `<article class="post">
    ${tag(o.approved ? (active?'Согласовано':'Лимит исчерпан') : 'Черновик', o.approved?'ok':'warn')}
    <p>${o.text}</p>${o.approved?`<b>Осталось мест по акции: ${o.remaining} из ${o.count}</b>`:''}</article>` : ''
  const actions = active ? (o.approved ? '' : button('approve','Согласовать пост')+' '+button('discard','Отменить','', 'outline')) : setup
  const offerPanel = panel('Пост для Telegram',`
    <p class="sub">${day.label} · Свободно: ${day.capacity-day.booked}</p>
    ${active || o?.id===day.id ? preview : ''}${actions}
    ${(!active || o.approved) && day.booked<day.capacity ? button('book','+ Тестовая запись',day.id,'outline add'):''}
    <p class="hint">Текст по шаблону. Согласование действует только в демо. Публикации нет.</p>`)
  const list = clients.map(c=>`<div class="client"><div class="row"><b>${c.name}</b>
    ${tag(c.eligible?'Можно предложить':c.consent?'Недавний визит':'Нет согласия',c.eligible?'ok':'muted')}</div>
    <small>Без визитов: ${c.inactiveDays} дн. · Согласие: ${c.consent?'да':'нет'}</small>
    ${c.eligible?`<details><summary>Пример сообщения</summary><p>${c.text}</p></details>`:''}</div>`).join('')
  return schedule+`<div class="grid"><div>${offerPanel}${audit(log)}</div><div>${panel('Возврат клиентов',
    '<p class="sub">Согласие на сообщения и минимум 60 дней без визита.</p>'+list,
    tag(clients.filter(c=>c.eligible).length+' из '+clients.length))}</div></div>`
}

function render() {
  const crm = mode==='crm'
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('selected',a.hash==='#'+mode))
  view.innerHTML = `<div class="intro row"><div>
    <h1>${crm?'Из сообщения в задачу':'Свободные места и скидки'}</h1>
    <p>${crm?'Запускайте сценарии по порядку. Маршрут определяют правила по словам в тексте.':'Выберите день, проверьте текст акции и добавьте тестовые записи.'}</p>
    </div>${button('reset','↻ Сбросить демо','','reset')}</div>`+(crm?inbox():calendar())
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
    status.className=response.status===409?'warn':action?.type==='reset'?'ok':state.log[0]?.kind || 'ok'
    if (response.status===409) status.textContent='Данные изменились в другой вкладке. Проверьте их и повторите действие.'
    else if (action) status.textContent=action.type==='reset'?'Демо сброшено.':state.log[0]?.text
  } catch {
    status.className='error'
    if (mode!==target) view.replaceChildren()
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
    status.textContent=''
    return render()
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
