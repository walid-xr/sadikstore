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
      let b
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
        const hit = await sql(
          'INSERT INTO limits VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET count=count+1 RETURNING count',
          rate,
          now + 60000,
        ).first()
        check(hit.count <= (admin ? 100 : path === '/api/login' ? 6 : 12), 429)
        if (hit.count === 1)
          ctx.waitUntil(
            env.DB.batch([
              sql('DELETE FROM limits WHERE expires<?', now),
              sql('DELETE FROM sessions WHERE expires<?', now),
            ]),
          )
        b = await req.json()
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
      let row = await sql('SELECT * FROM shop WHERE id=?', 1).first()
      if (!row) {
        await sql(
          'INSERT OR IGNORE INTO shop VALUES (1,0,?)',
          JSON.stringify(initial),
        ).run()
        row = await sql('SELECT * FROM shop WHERE id=?', 1).first()
      }
      const state = JSON.parse(row.payload),
        { items, settings } = state,
        live = items.filter((p) => p.active)
      const product = (i) => items.find((p) => p.id === i)
      state.orders = state.orders.filter(
        (o) => o.status !== 'En attente' || now - o.date < 604800000,
      )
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
          orders: state.orders.slice(0, 300),
        })
      check(post, 405)
      let response = { ok: true },
        removed = [],
        uploads = []
      if (path === '/api/order') {
        check(Array.isArray(b.lines) && b.lines.length && b.lines.length <= 12)
        let total = 0
        const lines = [],
          seen = new Set()
        const summary =
          b.lines
            .map(({ id, size, price, qty }) => {
              const p = product(id)
              check(
                p?.active &&
                  price &&
                  price === p.price &&
                  size &&
                  p.sizes.split(',').includes(size) &&
                  Number.isInteger(qty) &&
                  qty > 0 &&
                  qty <= Math.min(10, p.stock[size] ?? 10) &&
                  !seen.has(id + '/' + size),
                409,
              )
              seen.add(id + '/' + size)
              lines.push({ id, size, price, qty })
              total += qty * price
              return (
                qty +
                ' × ' +
                p.name +
                ' (' +
                size +
                ') — ' +
                qty * price +
                ' DH'
              )
            })
            .join('\n') +
          '\nTotal hors livraison : ' +
          total +
          ' DH'
        const ref = id().slice(0, 12).toUpperCase()
        state.orders.unshift({
          ref,
          summary,
          lines,
          status: 'En attente',
          date: now,
        })
        response = {
          url:
            'https://wa.me/' +
            settings.phone +
            '?text=' +
            encodeURIComponent(
              'Bonjour SADIK, je souhaite confirmer ma commande #' +
                ref +
                '\n' +
                summary +
                '\nPouvez-vous confirmer la disponibilité et les frais de livraison ?',
            ),
        }
      } else if (path === '/api/status') {
        const o = state.orders.find((v) => v.ref === b.ref)
        check(o && ['Confirmée', 'Annulée', 'En attente'].includes(b.status))
        const deduct = b.status === 'Confirmée'
        if (deduct !== (o.status === 'Confirmée'))
          for (const line of o.lines) {
            const p = product(line.id)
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
            line.deducted = deduct
            p.revision++
          }
        o.status = b.status
      } else if (path === '/api/settings') {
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
      return json(response)
    } catch (e) {
      const code = typeof e === 'number' ? e : 400
      return json({ error: code }, code)
    }
  },
}
