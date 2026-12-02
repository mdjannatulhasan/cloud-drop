// Tiny upload server for trying the examples. No dependencies; keeps uploads in memory.
//
//   npm run build && node examples/server.mjs     then open http://localhost:4000/examples/vanilla/
//
// POST /api/upload                multipart upload, answers {"url": "/uploads/<name>"}
// GET  /api/presign?name=<name>   answers {"url": "/presigned/<name>?signature=demo"}, like an S3 presign endpoint
// PUT  /presigned/<name>          raw file body, empty answer, like S3
// GET  /uploads/<name>            the uploaded file
// anything else                   static files from the repository
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const port = Number(process.env.PORT) || 4000
const files = new Map() // name -> { type, body }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.map': 'application/json' }

const readBody = (req) =>
  new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })

const json = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(data))
}

const safeName = (name) => String(name || 'file').replace(/[^\w.-]+/g, '_').slice(0, 120)

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`)
  try {
    if (req.method === 'POST' && url.pathname === '/api/upload') {
      const form = await new Request(url, { method: 'POST', headers: req.headers, body: await readBody(req) }).formData()
      const file = form.get('file')
      if (!(file instanceof File)) return json(res, 400, { error: 'no file field' })
      const name = safeName(file.name)
      files.set(name, { type: file.type, body: Buffer.from(await file.arrayBuffer()) })
      return json(res, 200, { url: `/uploads/${name}`, size: file.size })
    }
    if (req.method === 'GET' && url.pathname === '/api/presign') {
      return json(res, 200, { url: `/presigned/${safeName(url.searchParams.get('name'))}?signature=demo` })
    }
    if (req.method === 'PUT' && url.pathname.startsWith('/presigned/')) {
      if (url.searchParams.get('signature') !== 'demo') return json(res, 403, { error: 'bad signature' })
      files.set(safeName(url.pathname.slice('/presigned/'.length)), { type: req.headers['content-type'] || '', body: await readBody(req) })
      res.writeHead(200)
      return res.end()
    }
    const stored = url.pathname.startsWith('/uploads/') || url.pathname.startsWith('/presigned/')
      ? files.get(safeName(url.pathname.split('/').pop()))
      : undefined
    if (stored) {
      res.writeHead(200, { 'Content-Type': stored.type || 'application/octet-stream' })
      return res.end(stored.body)
    }
    if (req.method === 'GET') {
      let path = normalize(join(root, decodeURIComponent(url.pathname)))
      if (!path.startsWith(root)) return json(res, 403, { error: 'forbidden' })
      if (path.endsWith('/')) path = join(path, 'index.html')
      const body = await readFile(path).catch(() => null)
      if (body) {
        res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' })
        return res.end(body)
      }
    }
    json(res, 404, { error: 'not found' })
  } catch (e) {
    console.error(e)
    json(res, 500, { error: String(e) })
  }
}).listen(port, '127.0.0.1', () => console.log(`CloudDrop example server: http://localhost:${port}/examples/vanilla/`))
