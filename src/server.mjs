import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import * as crm from './crm.mjs'
import * as booking from './booking.mjs'

const modules = new Map([['/api/crm', crm], ['/api/booking', booking]])
const assets = new Map([
  ['/', ['index.html','text/html']],
  ['/app.js', ['app.js','text/javascript']],
  ['/style.css', ['style.css','text/css']]
])

export function createLab(filename) {
  const db = new DatabaseSync(filename)
  db.exec('CREATE TABLE IF NOT EXISTS demo (path TEXT PRIMARY KEY, version INTEGER, snapshot TEXT)')
  const load = db.prepare('SELECT version,snapshot FROM demo WHERE path=?')
  const write = db.prepare('UPDATE demo SET version=version+1,snapshot=? WHERE path=? AND version=?')
  for (const [path,workflow] of modules) {
    db.prepare('INSERT OR IGNORE INTO demo VALUES (?,0,?)').run(path,JSON.stringify(workflow.initial()))
  }

  const server = createServer(async (req,res) => {
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    const reply = (code, data) => {
      res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'})
      res.end(JSON.stringify(data))
    }
    const host = req.headers.host
    const path = req.url
    const port = server.address().port
    if (!['localhost:'+port,'127.0.0.1:'+port].includes(host)) return reply(403,{})
    try {
      if (assets.has(path) && req.method === 'GET') {
        const [file,mime] = assets.get(path)
        const content = readFileSync(new URL('../public/'+file,import.meta.url))
        res.writeHead(200,{'Content-Type':mime+'; charset=utf-8'})
        return res.end(content)
      }
      const workflow = modules.get(path)
      if (!workflow) return reply(404,{})
      const read = () => {
        const row = load.get(path)
        return { version:row.version, state:JSON.parse(row.snapshot) }
      }
      if (req.method === 'GET') return reply(200,read())
      if (req.method !== 'POST') return reply(405,{})
      if (req.headers.origin !== 'http://'+host) return reply(403,{})
      if (req.headers['content-type'] !== 'application/json') return reply(415,{})
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 1024) return reply(413,{})
      }
      const {action,version} = JSON.parse(body) ?? {}
      if (!Number.isSafeInteger(version) || typeof action?.type !== 'string') return reply(400,{})
      const current = read()
      if (current.version !== version) return reply(409,current)
      let next
      try {
        next = action.type === 'reset' ? workflow.initial() : workflow.apply(current.state,action)
      } catch {
        return reply(400,{})
      }
      // A stale tab must never approve a different draft or overwrite a retry.
      if (!write.run(JSON.stringify(next),path,version).changes) return reply(409,read())
      reply(200,{version:version+1,state:next})
    } catch (error) {
      reply(error instanceof SyntaxError ? 400 : 500,{})
    }
  })
  server.on('close',()=>db.close())
  return server
}

if (import.meta.main) {
  const dir = new URL('../data/',import.meta.url)
  mkdirSync(dir,{recursive:true})
  const server = createLab(fileURLToPath(new URL('lab.sqlite',dir)))
  server.listen(Number(process.env.PORT ?? 4173),'127.0.0.1',()=>{
    console.log('Business Automation Lab  http://127.0.0.1:'+server.address().port)
  })
}
