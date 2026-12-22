import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createLab } from '../src/server.mjs'

async function open(t) {
  const dir = mkdtempSync(join(tmpdir(), 'demo-'))
  let server, url
  async function restart() {
    if (server) await new Promise(resolve => server.close(resolve))
    server = createLab(join(dir, 'test.sqlite'))
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
    url = 'http://127.0.0.1:' + server.address().port
  }
  await restart()
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    rmSync(dir, { recursive: true })
  })
  const get = (path = '/api/crm') => fetch(url + path)
  const post = (action, version, path = '/api/crm', origin = url) =>
    fetch(url + path, { method:'POST', headers:{ 'Content-Type':'application/json', origin },
      body: JSON.stringify({ action, version }) })
  return { restart, get, post }
}

test('restart preserves failed writes, replay protection and a separate booking draft', async t => {
  const {post, get, restart} = await open(t)
  const send = async (id, version, type='process') => {
    const response = await post({type,id}, version)
    assert.equal(response.status, 200)
    return response.json()
  }
  await send('new',0)
  await send('failure',1)
  const day = (await (await get('/api/booking')).json()).state.days.find(d => d.booked*2 < d.capacity)
  assert.equal((await post({type:'propose',id:day.id,discount:10,count:1},0,'/api/booking')).status,200)
  await restart()
  assert.equal((await (await get('/api/booking')).json()).state.offer.id,day.id)
  const {state} = await send('repeat',2)
  assert.equal(state.tasks.length,1)
  assert.deepEqual(state.pending,['failure'])
  assert.equal((await send('failure',3,'retry')).state.tasks.length,2)
  assert.equal((await post({type:'reset'},4)).status,200)
  await restart()
  assert.equal((await (await get()).json()).state.tasks.length,0)
  assert.equal((await (await get('/api/booking')).json()).version,1)
})

test('one writer wins, invalid or cross-site commands cannot change state', async t => {
  const {post,get} = await open(t)
  const action = {type:'process',id:'new'}
  assert.equal((await post(action,0,'/api/crm','https://example.org')).status,403)
  assert.equal((await post({type:'delete'},0)).status,400)
  const both = await Promise.all([post(action,0),post(action,0)])
  assert.deepEqual(both.map(r=>r.status).sort(),[200,409])
  assert.equal((await (await get()).json()).state.log.length,1)
  assert.equal((await get('/data/lab.sqlite')).status,404)
  assert.equal((await get('/src/server.mjs')).status,404)
  assert.match(await (await get('/')).text(),/lang="ru"/)
})
