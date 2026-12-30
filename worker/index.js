const headers = {
  'content-security-policy':
    "default-src 'self'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'cache-control': 'no-store',
}
const json = (data, status = 200, h = {}) =>
  Response.json(data, { status, headers: { ...headers, ...h } })
const check = (v, n = 400) => {
  if (!v) throw n
}
const id = () => crypto.randomUUID().replaceAll('-', '')
const digest = async (s) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)),
    ),
    (n) => n.toString(16).padStart(2, '0'),
  ).join('')
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const img = (data, type) =>
  new Response(data, {
    headers: {
      ...headers,
      'content-type': type,
      'cache-control': 'private,max-age=86400',
    },
  })
const text = (s, max = 60) =>
  typeof s === 'string' && s.trim() && s.length <= max && !/[\x00-\x1f]/.test(s)
async function verifyAdmin(password, record) {
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    password.length > 256 ||
    !record
  )
    return false
  const [salt, expected] = record.split(':')
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const calculated = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    key,
    256,
  )
  return crypto.subtle.timingSafeEqual(
    new Uint8Array(calculated),
    bytes(expected),
  )
}
const pending = 'En attente'
const confirmed = 'Confirmée'
const week = 7 * 24 * 60 * 60 * 1000

// Move embedded orders in a single D1 transaction. A stale catalog revision
// changes neither table, so another request can finish the migration safely.
async function readShop(db, sql) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const row = await sql(
      'SELECT version,payload FROM shop WHERE id=?',
      1,
    ).first()
    if (!row) {
      await sql(
        'INSERT OR IGNORE INTO shop VALUES (1,0,?)',
        JSON.stringify(initial),
      ).run()
      continue
    }
    const state = JSON.parse(row.payload)
    if (!state.orders?.length) return { version: row.version, state }
    await db.batch([
      sql(
        `INSERT INTO orders(ref,summary,lines,status,date)
        SELECT json_extract(o.value,'$.ref'),json_extract(o.value,'$.summary'),
               json_extract(o.value,'$.lines'),json_extract(o.value,'$.status'),json_extract(o.value,'$.date')
        FROM shop AS s, json_each(s.payload,'$.orders') AS o
        WHERE s.id=1 AND s.version=? ORDER BY CAST(o.key AS INTEGER) DESC`,
        row.version,
      ),
      sql(
        "UPDATE shop SET payload=json_set(payload,'$.orders',json('[]')),version=version+1 WHERE id=1 AND version=?",
        row.version,
      ),
    ])
  }
  throw 503
}

function handoff(phone, ref, summary) {
  return json({
    url:
      'https://wa.me/' +
      phone +
      '?text=' +
      encodeURIComponent(
        'Bonjour SADIK, je souhaite confirmer ma commande #' +
          ref +
          '\n' +
          summary +
          '\nPouvez-vous confirmer la disponibilité et les frais de livraison ?',
      ),
  })
}

async function checkout(db, sql, row, body, now) {
  check(
    Array.isArray(body.lines) && body.lines.length && body.lines.length <= 12,
  )
  const requestId = body.requestId ?? crypto.randomUUID()
  check(
    typeof requestId === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        requestId,
      ),
  )
  const canonical = ({ id, size, price, qty }) => ({ id, size, price, qty })
  const lines = body.lines.map((line) => {
    check(line && typeof line === 'object')
    return canonical(line)
  })
  const encoded = JSON.stringify(lines)
  const replay = async () => {
    const prior = await sql(
      'SELECT ref,lines,summary FROM orders WHERE request_id=?',
      requestId,
    ).first()
    if (!prior) return null
    check(
      JSON.stringify(JSON.parse(prior.lines).map(canonical)) === encoded,
      422,
    )
    return handoff(row.state.settings.phone, prior.ref, prior.summary)
  }

  for (let attempt = 0; attempt < 4; attempt++) {
    const { items, settings } = row.state
    const seen = new Set(),
      parts = []
    let total = 0
    for (const { id, size, qty, price } of lines) {
      const p = items.find((item) => item.id === id)
      const key = id + '/' + size
      if (
        !p?.active ||
        !price ||
        price !== p.price ||
        typeof size !== 'string' ||
        !size ||
        !p.sizes.split(',').includes(size) ||
        !Number.isInteger(qty) ||
        qty < 1 ||
        qty > Math.min(10, p.stock[size] ?? 10) ||
        seen.has(key)
      ) {
        // A retry may arrive after stock changed, even though the first call committed.
        const saved = await replay()
        if (saved) return saved
        throw 409
      }
      seen.add(key)
      total += price * qty
      parts.push(
        qty + ' × ' + p.name + ' (' + size + ') — ' + qty * price + ' DH',
      )
    }
    const summary =
      parts.join('\n') + '\nTotal hors livraison : ' + total + ' DH'
    const ref = id().slice(0, 12).toUpperCase()
    // Check the catalog revision and insert in one statement. Buyers never
    // rewrite the catalog or conflict with unrelated pending orders.
    const result = await sql(
      `INSERT INTO orders(ref,request_id,summary,lines,status,date)
        SELECT ?,?,?,?,?,? FROM shop WHERE id=1 AND version=?
        ON CONFLICT DO NOTHING`,
      ref,
      requestId,
      summary,
      encoded,
      pending,
      now,
      row.version,
    ).run()
    if (result.meta.changes === 1) return handoff(settings.phone, ref, summary)
    const saved = await replay()
    if (saved) return saved
    row = await readShop(db, sql)
  }
  throw 503
}

async function setStatus(db, sql, row, body, now) {
  check(
    typeof body.ref === 'string' &&
      [confirmed, 'Annulée', pending].includes(body.status),
  )
  for (let attempt = 0; attempt < 5; attempt++) {
    const order = await sql(
      'SELECT lines,status,date,change_id FROM orders WHERE ref=?',
      body.ref,
    ).first()
    check(order && (order.status !== pending || order.date > now - week), 409)
    if (order.status === body.status) return json({ ok: true })
    check(body.revision === undefined || body.revision === order.change_id, 409)
    const lines = JSON.parse(order.lines)
    const deduct = body.status === confirmed
    let changed = false
    if (deduct !== (order.status === confirmed)) {
      for (const line of lines) {
        const p = row.state.items.find((item) => item.id === line.id)
        if (deduct)
          check(
            p?.active &&
              p.sizes.split(',').includes(line.size) &&
              p.price === line.price,
            409,
          )
        if (!p || (!deduct && !line.deducted)) continue
        line.deducted = false
        if (p.stock[line.size] == null) continue
        if (deduct) check(p.stock[line.size] >= line.qty, 409)
        p.stock[line.size] += deduct ? -line.qty : line.qty
        p.revision++
        line.deducted = deduct
        changed = true
      }
    }
    // Only the request that wins BOTH revision checks may update stock. D1
    // commits these statements together or rolls the whole batch back.
    const token = id()
    const statements = [
      sql(
        `UPDATE orders SET status=?,lines=?,change_id=?
        WHERE ref=? AND change_id=? AND EXISTS (SELECT 1 FROM shop WHERE id=1 AND version=?)`,
        body.status,
        JSON.stringify(lines),
        token,
        body.ref,
        order.change_id,
        row.version,
      ),
    ]
    if (changed) {
      const payload = JSON.stringify(row.state)
      check(new TextEncoder().encode(payload).length < 1800000, 507)
      statements.push(
        sql(
          `UPDATE shop SET payload=?,version=version+1 WHERE id=1 AND version=?
        AND EXISTS (SELECT 1 FROM orders WHERE ref=? AND change_id=?)`,
          payload,
          row.version,
          body.ref,
          token,
        ),
      )
    }
    const [result] = await db.batch(statements)
    if (result.meta.changes === 1) return json({ ok: true })
    row = await readShop(db, sql)
  }
  throw 503
}

async function listOrders(sql, params, now) {
  const before = Number(params.get('before') || Number.MAX_SAFE_INTEGER)
  const q = (params.get('q') || '').trim().replace(/^#/, '')
  check(Number.isSafeInteger(before) && before > 0 && q.length <= 100)
  const cutoff = now - week
  const clauses = ['seq<?', "(status!='En attente' OR date>?)"]
  const args = [before, cutoff]
  if (params.get('pending') === '1') clauses.push("status='En attente'")
  if (q) {
    const terms = [q, ...params.getAll('alias')]
    check(
      terms.length <= 25 &&
        terms.every((term) => term.length > 0 && term.length <= 100),
    )
    clauses.push(
      '(instr(lower(ref),lower(?)) OR ' +
        terms.map(() => 'instr(lower(summary),lower(?))').join(' OR ') +
        ')',
    )
    args.push(q, ...terms)
  }
  const { results } = await sql(
    `SELECT seq,ref,status,summary,date,change_id AS revision FROM orders
    WHERE ${clauses.join(' AND ')} ORDER BY seq DESC LIMIT 51`,
    ...args,
  ).all()
  const orders = results.slice(0, 50)
  return { orders, next: results.length > 50 ? orders[49].seq : null }
}

export default {
  async fetch(req, env, ctx) {
    try {
      const url = new URL(req.url),
        path = url.pathname,
        post = req.method === 'POST',
        now = Date.now()
      const sql = (q, ...values) => env.DB.prepare(q).bind(...values)
      check(post || req.method === 'GET', 405)
      if (!post && !path.startsWith('/api/')) {
        const file =
          path === '/'
            ? '/index.html'
            : path === '/gestion-sadik'
              ? '/admin.html'
              : path
        check(path !== '/admin.html', 404)
        if (Object.hasOwn(assets, file)) {
          const type = {
            html: 'text/html; charset=utf-8',
            js: 'text/javascript; charset=utf-8',
            css: 'text/css',
            svg: 'image/svg+xml',
            woff2: 'font/woff2',
            webp: 'image/webp',
          }[file.split('.').pop()]
          return new Response(bytes(assets[file]), {
            headers: {
              ...headers,
              'content-type': type,
              'cache-control': /webp|woff2/.test(type)
                ? 'private,max-age=86400'
                : 'no-cache',
            },
          })
        }
        if (/^\/photo\/[a-f0-9]{32}\.webp$/.test(file)) {
          const obj = await env.BUCKET.get(file)
          if (obj) return img(obj.body, 'image/webp')
        }
        throw 404
      }
      const sid = (req.headers.get('cookie') || '').match(
        /(?:^|; *)__Host-sadik-v3=([a-f0-9]{64})(?:;|$)/,
      )?.[1]
      const key = sid ? await digest(sid) : ''
      const admin =
        key &&
        (await sql(
          'SELECT id,expires FROM sessions WHERE id=? AND expires>?',
          key,
          now,
        ).first())
      if (!['/api/login', '/api/order', '/api/shop'].includes(path))
        check(admin, 401)
      let b, snapshot
      if (post) {
        check(
          req.headers.get('origin') === url.origin &&
            req.headers.get('content-type') === 'application/json',
          403,
        )
        const max = admin && path === '/api/product' ? 16100000 : 8192
        check(Number(req.headers.get('content-length') || Infinity) <= max, 413)
        const rate = await digest(
          (req.headers.get('cf-connecting-ip') || 'shared') +
            ':' +
            (admin ? 'admin' : path === '/api/login' ? 'login' : 'guest') +
            Math.floor(now / 60000),
        )
        // Include the catalog snapshot in the rate-limit round trip at checkout.
        const snapshotColumns =
          path === '/api/order'
            ? ', (SELECT version FROM shop WHERE id=1) AS version, (SELECT payload FROM shop WHERE id=1) AS payload'
            : ''
        const hit = await sql(
          'INSERT INTO limits VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET count=count+1 RETURNING count' +
            snapshotColumns,
          rate,
          now + 60000,
        ).first()
        check(hit.count <= (admin ? 100 : path === '/api/login' ? 6 : 12), 429)
        if (hit.payload) {
          const state = JSON.parse(hit.payload)
          if (!state.orders?.length) snapshot = { version: hit.version, state }
        }
        if (hit.count === 1 && (admin || Math.random() < 1 / 64))
          ctx.waitUntil(
            env.DB.batch([
              sql('DELETE FROM limits WHERE expires<?', now),
              sql('DELETE FROM sessions WHERE expires<?', now),
              sql(
                "DELETE FROM orders WHERE status='En attente' AND date<=?",
                now - week,
              ),
            ]),
          )
        b = await req.json().catch(() => null)
        check(b && typeof b === 'object')
        if (path === '/api/login' || path === '/api/logout') {
          const login = path === '/api/login'
          if (login)
            check(await verifyAdmin(b.password, env.ADMIN_VERIFIER), 401)
          const token = id() + id()
          if (key) await sql('DELETE FROM sessions WHERE id=?', key).run()
          if (login)
            await env.DB.batch([
              env.DB.prepare('DELETE FROM sessions'),
              sql(
                'INSERT INTO sessions VALUES (?,?)',
                await digest(token),
                now + 1200000,
              ),
            ])
          return json({ ok: true }, 200, {
            'set-cookie':
              '__Host-sadik-v3=' +
              token +
              '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' +
              (login ? 1200 : 0),
          })
        }
      }
      const row = snapshot ?? (await readShop(env.DB, sql))
      if (post && path === '/api/order')
        return await checkout(env.DB, sql, row, b, now)
      if (post && path === '/api/status')
        return await setStatus(env.DB, sql, row, b, now)
      if (!post && path === '/api/orders')
        return json(await listOrders(sql, url.searchParams, now))
      const state = row.state,
        { items, settings } = state,
        live = items.filter((p) => p.active)
      const product = (i) => items.find((p) => p.id === i)
      for (const [i, k] of ['left', 'right'].entries())
        if (!live.some((p) => p.image === settings[k]))
          settings[k] = live[i]?.image || live[0]?.image || ''
      if (!post && path === '/api/shop')
        return json({ items: live, settings, phone: settings.phone })
      if (!post && path === '/api/admin')
        return json({
          expires: admin.expires,
          items,
          settings,
          ...(await listOrders(sql, url.searchParams, now)),
          pendingCount: (
            await sql(
              "SELECT count(*) AS n FROM orders WHERE status='En attente' AND date>?",
              now - week,
            ).first()
          ).n,
        })
      check(post, 405)
      let removed = []
      const uploads = []
      if (path === '/api/settings') {
        const { title, label, banner, city, left, right, phone, featured } = b
        check(
          text(title, 32) &&
            text(label, 24) &&
            text(banner, 65) &&
            text(city, 40) &&
            typeof phone === 'string' &&
            /^212[67]\d{8}$/.test(phone) &&
            [left, right].every((v) => live.some((p) => p.image === v)) &&
            Array.isArray(featured) &&
            featured.length <= 4 &&
            featured.every((i) => product(i)?.active),
        )
        state.settings = {
          title,
          label,
          banner,
          city,
          left,
          right,
          phone,
          featured,
        }
      } else if (path === '/api/product/delete') {
        const p = product(b.id)
        check(p && p.name === b.name, 409)
        removed = p.images
        items.splice(items.indexOf(p), 1)
        settings.featured = settings.featured.filter((i) => i !== p.id)
      } else if (path === '/api/product') {
        const { name, category, price, sizes, stock } = b,
          p = product(b.id)
        check(b.id === 0 || (p && p.revision === b.revision), 409)
        check(
          text(name) &&
            text(category) &&
            Number.isInteger(price) &&
            price >= 0 &&
            price <= 99999 &&
            typeof sizes === 'string' &&
            (!sizes || /^[A-Z0-9]{1,6}(,[A-Z0-9]{1,6}){0,11}$/.test(sizes)),
        )
        const labels = sizes ? sizes.split(',') : []
        check(
          new Set(labels).size === labels.length &&
            stock &&
            typeof stock === 'object' &&
            !Array.isArray(stock) &&
            Object.entries(stock).every(
              ([k, v]) =>
                labels.includes(k) &&
                Number.isInteger(v) &&
                v >= 0 &&
                v <= 999999,
            ),
        )
        check(
          Array.isArray(b.images) &&
            b.images.length >= 1 &&
            b.images.length <= 3,
        )
        const images = []
        for (const src of b.images) {
          if (p?.images.includes(src)) {
            images.push(src)
            continue
          }
          check(
            typeof src === 'string' &&
              src.startsWith('data:image/webp;base64,'),
          )
          const data = bytes(src.split(',')[1])
          check(
            data.length <= 4000000 &&
              String.fromCharCode(...data.slice(0, 4)) === 'RIFF' &&
              String.fromCharCode(...data.slice(8, 12)) === 'WEBP',
          )
          const file = '/photo/' + id() + '.webp'
          uploads.push([file, data])
          images.push(file)
        }
        const fields = {
          name,
          category,
          price,
          sizes,
          stock,
          active: b.active ? 1 : 0,
          image: images[0],
          images,
        }
        if (p) {
          removed = p.images.filter((x) => !images.includes(x))
          for (const k of ['left', 'right'])
            if (settings[k] === p.image) settings[k] = images[0]
          Object.assign(p, fields, { revision: p.revision + 1 })
        } else items.unshift({ ...fields, id: state.next++, revision: 0 })
      } else throw 404
      const payload = JSON.stringify(state)
      check(new TextEncoder().encode(payload).length < 1800000, 507)
      for (const [file, data] of uploads) await env.BUCKET.put(file, data)
      const result = await sql(
        'UPDATE shop SET payload=?,version=version+1 WHERE id=1 AND version=?',
        payload,
        row.version,
      ).run()
      if (!result.meta.changes) {
        for (const [file] of uploads) await env.BUCKET.delete(file)
        throw 409
      }
      for (const file of removed)
        if (file.startsWith('/photo/')) ctx.waitUntil(env.BUCKET.delete(file))
      return json({ ok: true })
    } catch (e) {
      const code =
        typeof e === 'number'
          ? e
          : /D1_|database|overloaded/i.test(String(e))
            ? 503
            : 400
      return json({ error: code }, code)
    }
  },
}
