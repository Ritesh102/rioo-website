import fs from 'fs'
import { execSync } from 'child_process'

const dir = 'C:/Users/rites/AppData/Local/Temp/cursor/screenshots'
const files = fs
  .readdirSync(dir)
  .filter((f) => f.startsWith('page-') && f.endsWith('.png'))
  .map((f) => ({ f, t: fs.statSync(`${dir}/${f}`).mtimeMs }))
  .sort((a, b) => b.t - a.t)
const latest = `${dir}/${files[0].f}`
console.log('latest', files[0].f)
const raw = `${dir}/sample.raw`
execSync(`ffmpeg -y -i "${latest}" -f rawvideo -pix_fmt rgb24 "${raw}"`, { stdio: 'pipe' })
const probe = execSync(
  `ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "${latest}"`,
  { encoding: 'utf8' }
).trim()
console.log('size', probe)
const [w, h] = probe.split(',').map(Number)
const b = fs.readFileSync(raw)
function sample(x, y) {
  const i = (y * w + x) * 3
  return [b[i], b[i + 1], b[i + 2]]
}
console.log('top-center', sample(Math.floor(w / 2), 40))
console.log('mid-center', sample(Math.floor(w / 2), Math.floor(h / 2)))
console.log('bottom-center', sample(Math.floor(w / 2), Math.floor(h * 0.85)))
console.log('lower-left', sample(80, Math.floor(h * 0.7)))
console.log('lower-right', sample(w - 80, Math.floor(h * 0.7)))
