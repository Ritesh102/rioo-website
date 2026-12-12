import Database from 'better-sqlite3'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dir = path.join(__dirname, '..', 'data')

if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })

const db = new Database(path.join(dir, 'rioo.sqlite'))

db.exec(`
  create table if not exists projects (
    id integer primary key autoincrement,
    slug text unique not null,
    title text not null,
    client text not null,
    category text not null,
    summary text not null,
    image text not null,
    video text,
    width integer not null,
    height integer not null,
    sort_order integer not null,
    tags text,
    strategy text,
    approach text,
    result text,
    bts_image text,
    bts_video text,
    media_json text,
    stats_json text,
    reels_json text
  )
`)

const cols = db.prepare('pragma table_info(projects)').all().map((c) => c.name)
const add = (name, type = 'text') => {
  if (!cols.includes(name)) db.exec(`alter table projects add column ${name} ${type}`)
}
add('tags')
add('strategy')
add('approach')
add('result')
add('bts_image')
add('bts_video')
add('media_json')
add('stats_json')
add('reels_json')

export default db
