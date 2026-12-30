import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { DatabaseSync } from 'node:sqlite'
import { timingSafeEqual } from 'node:crypto'

test('Pages build, access control, stock checks and WhatsApp handoff', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sadik-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  for (const file of ['public', 'worker', 'build.mjs', 'setup.mjs', 'photos.mjs', 'package.json', 'wrangler.example.jsonc']) {
    fs.cpSync(file, path.join(dir, file), { recursive: true })
  }
  // Requests never go out to the network.
  const phone = '212600000000'
  for (const script of ['setup.mjs', 'build.mjs']) {
    execFileSync(process.execPath, [script], {
      cwd: dir,
      env: { ...process.env, WHATSAPP: phone },
    })
  }
  const password = fs.readFileSync(path.join(dir, 'private/admin.txt'), 'utf8')
  const verifier = fs.readFileSync(path.join(dir, '.dev.vars'), 'utf8').split('"')[1]
  const out = path.join(dir, 'dist')
  for (const f of fs.readdirSync(out)) {
    const data = fs.readFileSync(path.join(out, f))
    assert(!data.includes(password) && !data.includes(verifier))
  }
  const { default: worker } = await import(pathToFileURL(path.join(out, '_worker.js')))
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(fs.readFileSync('schema.sql', 'utf8'))
  const DB = {
    prepare(sql) {
      const stmt = db.prepare(sql)
      const bind = (...args) => ({
        first: () => stmt.get(...args),
        all: () => ({ results: stmt.all(...args) }),
        run: () => ({ meta: stmt.run(...args) }),
      })
      return { ...bind(), bind }
    },
    batch: (queries) => queries.map(q => q.run()),
  }
  if (!crypto.subtle.timingSafeEqual) crypto.subtle.timingSafeEqual = timingSafeEqual
  const host = 'https://shop.test'
  let cookie = ''
  const api = async (route, data, origin = host) => {
    const body = JSON.stringify(data)
    const req = new Request(host + '/api/' + route, {
      method: body ? 'POST' : 'GET',
      body,
      headers: {
        origin, cookie,
        'content-type': 'application/json',
        'content-length': String(body ? Buffer.byteLength(body) : 0),
      },
    })
    return worker.fetch(req, { DB, ADMIN_VERIFIER: verifier }, { waitUntil() {} })
  }
  const shop = await (await api('shop')).json()
  assert.equal(shop.items.length, 24)
  assert.equal(new Set(shop.items.map(item => item.category)).size, 5)
  for (const item of shop.items) {
    for (const image of item.images) assert(fs.existsSync(path.join(out, image)))
  }
  assert.equal((await api('admin')).status, 401)
  assert.equal((await api('product/delete', {})).status, 401)
  assert.equal((await api('login', { password }, 'https://other.test')).status, 403)
  assert.equal((await api('login', { password: 'wrong-password' })).status, 401)
  const login = await api('login', { password })
  assert.equal(login.status, 200)
  cookie = login.headers.get('set-cookie').split(';')[0]
  assert.equal((await api('admin')).status, 200)
  const [product] = shop.items
  const line = { id: product.id, size: product.sizes.split(',')[0], price: product.price, qty: 1 }
  assert.equal((await api('order', { lines: [{ ...line, price: 1 }] })).status, 409)
  await api('product', { ...product, stock: { [line.size]: 0 } })
  assert.equal((await api('order', { lines: [line] })).status, 409)
  const updated = (await (await api('shop')).json()).items[0]
  assert.equal((await api('product', { ...updated, stock: { [line.size]: 1 } })).status, 200)
  const order = await (await api('order', { lines: [line] })).json()
  const target = new URL(order.url)
  assert.equal(target.origin, 'https://wa.me')
  assert.equal(target.pathname, '/' + phone)
  const ref = (await (await api('admin')).json()).orders[0].ref
  assert(target.searchParams.get('text').includes(ref))
  assert.equal((await api('status', { ref, status: 'Confirmée' })).status, 200)
  assert.equal((await (await api('shop')).json()).items[0].stock[line.size], 0)
  assert.equal((await api('logout', {})).status, 200)
  assert.equal((await api('admin')).status, 401)
})

