import express from 'express'
import compression from 'compression'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import db from './db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const dist = path.join(root, 'dist')
const isProd = process.env.NODE_ENV === 'production'
const port = Number(process.env.PORT) || 3000

const app = express()
app.use(compression())

const n = db.prepare('select count(*) as n from projects').get().n
if (n === 0) {
  import('./seed.js').catch((err) => console.error('seed failed', err))
}

app.get('/api/projects', (req, res) => {
  const { category } = req.query
  let rows
  if (category && category !== 'All') {
    rows = db
      .prepare('select * from projects where category = ? order by sort_order')
      .all(category)
  } else {
    rows = db.prepare('select * from projects order by sort_order').all()
  }
  res.json(rows)
})

app.get('/api/projects/:slug', (req, res) => {
  const row = db.prepare('select * from projects where slug = ?').get(req.params.slug)
  if (!row) return res.status(404).json({ error: 'not found' })
  res.json(row)
})

async function start() {
  if (!isProd) {
    const { createServer } = await import('vite')
    const vite = await createServer({
      root,
      server: { middlewareMode: true },
      appType: 'custom',
    })
    app.use(vite.middlewares)
    app.use('*', async (req, res, next) => {
      try {
        const url = req.originalUrl
        let html = fs.readFileSync(path.join(root, 'index.html'), 'utf-8')
        html = await vite.transformIndexHtml(url, html)
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html)
      } catch (e) {
        vite.ssrFixStacktrace(e)
        next(e)
      }
    })
  } else {
    app.use(express.static(dist))
    app.use(express.static(path.join(root, 'public')))
    app.get('*', (req, res) => {
      res.sendFile(path.join(dist, 'index.html'))
    })
  }

  app.listen(port, () => {
    console.log(`rioo on http://localhost:${port}`)
  })
}

start()
