import fs from 'fs'
import https from 'https'
import http from 'http'
import { URL } from 'url'

function get(url) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http
    lib
      .get(url, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return get(res.headers.location).then(resolve, reject)
        }
        const chunks = []
        res.on('data', (c) => chunks.push(c))
        res.on('end', () => resolve(Buffer.concat(chunks)))
      })
      .on('error', reject)
  })
}

const html = (await get('https://rioo.co.in/')).toString('utf8')
const urls = [...html.matchAll(/https?:[^"'\\\s>]+\.(?:png|svg|webp|jpg)/gi)].map((m) => m[0])
const uniq = [...new Set(urls)]
for (const u of uniq) {
  if (/logo|rioo|brand|header|site-icon|favicon/i.test(u) || u.includes('/uploads/')) {
    console.log(u)
  }
}
