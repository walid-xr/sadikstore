import { createHash, randomBytes, randomUUID } from 'node:crypto'
// In-process local Workers simulation only. Each scenario uses a fresh D1 instance.
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import os from 'node:os'
import { Miniflare, convertV4MiniflareOptions } from 'miniflare'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'sadik-burst-'))
let script
try {
  for (const file of ['public', 'worker', 'build.mjs', 'photos.mjs'])
    fs.cpSync(file, path.join(temp, file), { recursive: true })
  execFileSync(process.execPath, ['build.mjs'], {
    cwd: temp,
    env: { ...process.env, WHATSAPP: '212600000000' },
  })
  script = fs.readFileSync(path.join(temp, 'dist/_worker.js'), 'utf8')
} finally {
  fs.rmSync(temp, { recursive: true, force: true })
}
const schema = fs.readFileSync('schema.sql', 'utf8')
// Verify recovery and simultaneous confirmations against workerd and local D1.
async function checkRaces() {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script,
      compatibilityDate: '2026-06-01',
      d1Databases: ['DB'],
      d1Persist: false,
      outboundService: () => new Response('No network', { status: 403 }),
    }),
  )
  try {
    const db = await mf.getD1Database('DB')
    await db.exec(schema.trim())
    const seed = JSON.parse(fs.readFileSync('worker/start.json', 'utf8'))
    seed.settings.phone = '212600000000'
    const item = seed.items[0],
      size = item.sizes.split(',')[0]
    item.stock[size] = 1
    const lines = [{ id: item.id, size, price: item.price, qty: 1 }]
    const now = Date.now()
    seed.orders = Array.from({ length: 320 }, (_, i) => ({
      ref: (i + 1).toString(16).padStart(12, '0').toUpperCase(),
      summary: 'Legacy ' + i,
      lines,
      status: 'En attente',
      date: now - i,
    }))
    seed.orders[319].status = 'Confirmée'
    seed.orders[318].date = now - 8 * 86400000
    await db
      .prepare('INSERT INTO shop VALUES(1,9,?)')
      .bind(JSON.stringify(seed))
      .run()
    const sid = randomBytes(32).toString('hex')
    await db
      .prepare('INSERT INTO sessions VALUES(?,?)')
      .bind(createHash('sha256').update(sid).digest('hex'), now + 1200000)
      .run()
    const call = async (path, data, admin = false) => {
      const body = JSON.stringify(data)
      const headers = {
        origin: 'https://shop.test',
        'content-type': 'application/json',
      }
      if (admin) headers.cookie = '__Host-sadik-v3=' + sid
      if (body) headers['content-length'] = String(Buffer.byteLength(body))
      const res = await mf.dispatchFetch('https://shop.test/api/' + path, {
        headers,
        method: body ? 'POST' : 'GET',
        body,
      })
      return { status: res.status, body: await res.json() }
    }
    const admin = (path, data) => call(path, data, true)
    const first = await Promise.all([admin('admin'), admin('admin')])
    for (const result of first) {
      assert.equal(result.status, 200)
      assert.equal(result.body.pendingCount, 318)
      assert.equal(result.body.orders.length, 50)
    }
    const refs = first[0].body.orders.map((o) => o.ref)
    let cursor = first[0].body.next
    while (cursor) {
      const { body } = await admin('orders?before=' + cursor)
      refs.push(...body.orders.map((o) => o.ref))
      cursor = body.next
    }
    assert.equal(refs.length, 319)
    assert.equal(new Set(refs).size, 319)
    const legacy = seed.orders[319]
    assert.equal(refs.at(-1), legacy.ref)
    assert.equal(
      (await admin('orders?q=' + legacy.ref)).body.orders[0].status,
      'Confirmée',
    )
    assert.equal(
      (await admin('orders?q=' + legacy.ref + '&pending=1')).body.orders.length,
      0,
    )
    assert.equal((await call('orders')).status, 401)
    const submit = (requestId) => call('order', { lines, requestId })
    const requestId = randomUUID()
    const duplicates = await Promise.all([
      submit(requestId),
      submit(requestId),
      submit(requestId),
    ])
    for (const d of duplicates) assert.equal(d.status, 200)
    assert.equal(new Set(duplicates.map((d) => d.body.url)).size, 1)
    assert.equal(
      (await call('order', { lines: [{ ...lines[0], qty: 2 }], requestId }))
        .status,
      422,
    )
    const other = await submit(randomUUID())
    const refOf = (result) =>
      new URL(result.body.url).searchParams.get('text').match(/#([A-F0-9]+)/)[1]
    const a = refOf(duplicates[0]),
      b = refOf(other)
    assert.notEqual(a, b)
    const confirm = (ref) => admin('status', { ref, status: 'Confirmée' })
    const stock = async () => (await call('shop')).body.items[0].stock[size]
    assert.equal(await stock(), 1)
    const results = await Promise.all([confirm(a), confirm(b)])
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409])
    assert.equal(await stock(), 0)
    const winner = results[0].status === 200 ? a : b
    assert.equal((await submit(requestId)).body.url, duplicates[0].body.url)
    assert.equal((await confirm(winner)).status, 200)
    assert.equal(await stock(), 0)
    const cancel = () => admin('status', { ref: winner, status: 'Annulée' })
    const cancelled = await Promise.all([cancel(), cancel()])
    assert(cancelled.every((r) => r.status === 200))
    assert.equal(await stock(), 1)
    const both = await Promise.all([confirm(winner), confirm(winner)])
    assert(both.every((r) => r.status === 200))
    assert.equal(await stock(), 0)
    assert.equal(
      (
        await db
          .prepare(
            'SELECT count(*) AS n FROM orders WHERE request_id IS NOT NULL',
          )
          .first()
      ).n,
      2,
    )
    console.log(
      'PASS migration, pagination, search, duplicate checkouts, last unit, cancellation and repeat confirmation',
    )
  } finally {
    await mf.dispose()
  }
}
await checkRaces()

const data = []
for (const [count, batch, readOnly] of [
  [1, 1, false],
  [10, 10, false],
  [1000, 1000, false],
  [1000, 1000, true],
  [100, 1, false],
]) {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script,
      compatibilityDate: '2026-06-01',
      d1Databases: ['DB'],
      d1Persist: false,
      outboundService: () =>
        new Response('No external requests', { status: 403 }),
    }),
  )
  try {
    const db = await mf.getD1Database('DB')
    await db.exec(schema.trim())
    const initial = await (
      await mf.dispatchFetch('https://shop.test/api/shop')
    ).json()
    const item = initial.items[0]
    assert(item.price && item.sizes && !Object.keys(item.stock).length)
    const body = JSON.stringify({
      lines: [
        {
          id: item.id,
          price: item.price,
          size: item.sizes.split(',')[0],
          qty: 1,
        },
      ],
    })
    const statuses = {},
      refs = new Set(),
      latencies = []
    const start = performance.now()
    const client = async (i) => {
      const t = performance.now()
      const headers = {
        'cf-connecting-ip': '2001:db8::' + (i + 1).toString(16),
      }
      try {
        const res = await mf.dispatchFetch(
          'https://shop.test/api/' + (readOnly ? 'shop' : 'order'),
          readOnly
            ? { headers }
            : {
                method: 'POST',
                headers: {
                  ...headers,
                  origin: 'https://shop.test',
                  'content-type': 'application/json',
                  'content-length': String(Buffer.byteLength(body)),
                },
                body,
              },
        )
        const result = await res.json()
        let status = res.status
        if (res.ok) {
          if (readOnly) {
            if (result.items?.length !== 24) status = 'invalid catalog'
          } else {
            const url = new URL(result.url),
              ref = url.searchParams.get('text')?.match(/#([A-F0-9]{12})/)?.[1]
            if (url.origin !== 'https://wa.me' || !ref)
              status = 'invalid handoff'
            else refs.add(ref)
          }
        }
        statuses[status] = (statuses[status] || 0) + 1
      } catch (error) {
        statuses[error.name] = (statuses[error.name] || 0) + 1
      }
      latencies.push(performance.now() - t)
    }
    for (let offset = 0; offset < count; offset += batch)
      await Promise.all(
        Array.from({ length: Math.min(batch, count - offset) }, (_, i) =>
          client(i + offset),
        ),
      )
    const duration = Math.round(performance.now() - start)
    latencies.sort((a, b) => a - b)
    const state = await db.prepare('SELECT ref FROM orders').all()
    for (const { ref } of state.results) assert(refs.has(ref))
    const limitRows = await db
      .prepare('SELECT COUNT(*) AS n FROM limits')
      .first()
    const after = await mf.dispatchFetch('https://shop.test/api/shop')
    const report = {
      operation: readOnly ? 'catalog' : 'order',
      count,
      batch,
      statuses,
      saved: state.results.length,
      uniqueRefs: refs.size,
      clientBuckets: limitRows.n,
      catalogAfter: after.status,
      durationMs: duration,
      p95ms: Math.round(latencies[Math.ceil(0.95 * latencies.length) - 1]),
    }
    data.push(report)
    if (process.env.RESULTS_FILE)
      fs.writeFileSync(
        process.env.RESULTS_FILE,
        JSON.stringify(data, null, 2) + '\n',
      )
    console.log(JSON.stringify(report))
    assert.equal(state.results.length, refs.size)
    assert.equal(statuses[200], count)
    assert.equal(after.status, 200)
    if (!readOnly) assert.equal(refs.size, count)
  } finally {
    await mf.dispose()
  }
}
