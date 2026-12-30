import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const dir = fileURLToPath(new URL('.', import.meta.url))
const source = dir
const output = path.join(dir, 'dist')
const read = (file) => fs.readFileSync(file, 'utf8')
fs.mkdirSync(output, { recursive: true })
const assets = [
  'admin.html',
  'admin.js',
  'index.html',
  'style.css',
  'shop.js',
  'lang.js',
  'theme.js',
  'icons.svg',
  'flag-fr.svg',
  'flag-gb.svg',
  'flag-ma.svg',
  'font.woff2',
]
const allowed = new Set(['404.html', '_routes.json', '_worker.js', '_headers'])
for (const file of fs.readdirSync(path.join(source, 'public'))) {
  if (!assets.includes(file) && !/^sadik-\d+\.webp$/.test(file)) continue
  const name = file === 'admin.html' ? 'gestion-sadik.html' : file
  allowed.add(name)
  fs.copyFileSync(
    path.join(source, 'public', file),
    path.join(output, name),
  )
}
const initial = JSON.parse(read(path.join(source, 'worker/start.json')))
assert.deepEqual(initial.orders, [])
const phone = process.env.WHATSAPP
assert(/^212[67]\d{8}$/.test(phone || ''), 'Set WHATSAPP to your Moroccan mobile number with country code, digits only')
initial.phone = phone
initial.settings.phone = phone
const worker = read(path.join(source, 'worker/index.js'))
assert(worker.includes('export default {'))
const write = (name, contents) =>
  fs.writeFileSync(path.join(output, name), contents)
write(
  '_worker.js',
  [
    'const assets = {}, initial = ' + JSON.stringify(initial) + ';',
    read(path.join(dir, 'photos.mjs')),
    worker.replace('export default {', 'const store = {'),
    `export default {
    async fetch(req, env, ctx) {
      const path = new URL(req.url).pathname
      if (!path.startsWith('/api/') && !path.startsWith('/photo/')) return env.ASSETS.fetch(req)
      return store.fetch(req,{DB:env.DB, ADMIN_VERIFIER:env.ADMIN_VERIFIER, BUCKET:photos(env.DB)},ctx)
    }
  }`,
  ].join('\n'),
)
write(
  '_routes.json',
  JSON.stringify({ version: 1, include: ['/api/*', '/photo/*'], exclude: [] }),
)
write(
  '_headers',
  `/*
  Content-Security-Policy: default-src 'self'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/gestion-sadik
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store
/sadik-*.webp
  Cache-Control: public, max-age=86400
/font.woff2
  Cache-Control: public, max-age=31536000, immutable
`,
)
write(
  '404.html',
  '<!doctype html><title>404 · SADIK</title><a href="/">SADIK</a>',
)
for (const entry of fs.readdirSync(output, { withFileTypes: true })) {
  assert(entry.isFile() && allowed.has(entry.name), 'Unexpected file in Pages output')
}
console.log(
  'Built Cloudflare Pages storefront and API with',
  initial.items.length,
  'products',
)
