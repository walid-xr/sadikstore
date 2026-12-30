const app = document.querySelector('#app'),
  error = document.querySelector('.error'),
  logout = document.querySelector('#logout')
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;')
async function api(path, data) {
  error.textContent = ''
  const r = await fetch(
    '/api/' + path,
    data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      : {},
  )
  if (r.status === 401) {
    login(
      path === 'login'
        ? t('Mot de passe incorrect. Réessayez.')
        : logout.hidden
          ? ''
          : t('Session expirée. Reconnectez-vous.'),
    )
    return
  }
  if (r.status === 409)
    throw Error(
      t(
        'Stock insuffisant ou article modifié. Actualisez les données avant de réessayer.',
      ),
    )
  if (r.status >= 500)
    throw Error(t('Boutique occupée. Réessayez dans un instant.'))
  if (!r.ok)
    throw Error(
      r.status === 429
        ? t('Patientez une minute.')
        : t('Vérifiez les champs et la photo.'),
    )
  return r.json()
}
window.onunhandledrejection = (e) => (error.textContent = e.reason.message)
const icon = (n) =>
  '<svg aria-hidden="true"><use href="/icons.svg#' + n + '"/></svg>'
let expiry,
  timeout,
  query = '',
  filterIndex = 0
function login(message = '') {
  clearTimeout(timeout)
  logout.hidden = true
  document.querySelector('#endTime').textContent = ''
  app.innerHTML = `<section class="signin"><form><div class="loginHead">${icon('lock-keyhole')} ${t('Administration')}</div><h2>${t('Connexion')}</h2>
 <label for="pass">${t('Mot de passe')}</label><div class="passbox"><input id="pass" type="password" autocomplete="current-password" required><button id="reveal" type="button" aria-label="${t('Afficher le mot de passe')}">${icon('eye')}</button></div>

 <button class="primary">${t('Se connecter')} ${icon('arrow-right')}</button><div role="alert" id="hint"></div></form>
 <img src="/sadik-37.webp" alt=""></section>`
  const pass = document.querySelector('#pass'),
    btn = document.querySelector('#reveal')
  document.querySelector('#hint').textContent = message
  btn.onclick = () => {
    const show = pass.type === 'password'
    pass.type = show ? 'text' : 'password'
    btn.setAttribute(
      'aria-label',
      show ? t('Masquer le mot de passe') : t('Afficher le mot de passe'),
    )
    btn.innerHTML = icon(show ? 'eye-off' : 'eye')
  }
  app.querySelector('form').onsubmit = async (e) => {
    e.preventDefault()
    const submit = e.target.querySelector('.primary')
    submit.disabled = true
    try {
      if (
        await api('login', {
          password: pass.value,
        })
      ) {
        await dashboard()
      }
    } finally {
      submit.disabled = false
    }
  }
}
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload()
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !logout.hidden && Date.now() >= expiry)
    login(t('Session expirée. Reconnectez-vous.'))
})

logout.onclick = async () => {
  await api('logout', {})
  login()
}
const $ = (s) => document.querySelector(s)
let current = 'products'
async function dashboard(view = 'products', message = '') {
  const data = await api('admin')
  if (!data) return
  const { items, orders, settings } = data
  const live = items.filter((p) => p.active)
  expiry = data.expires
  clearTimeout(timeout)
  timeout = setTimeout(
    () => login(t('Session expirée. Reconnectez-vous.')),
    Math.max(100, expiry - Date.now()),
  )
  $('#endTime').innerHTML =
    icon('clock') +
    ' ' +
    t('Session jusqu’à') +
    ' ' +
    new Date(expiry).toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
    })
  current = view
  logout.hidden = false
  app.innerHTML = `<aside>
 <strong>${t('Ma boutique')}</strong>
 ${[
   ['products', t('Articles')],
   ['orders', t('Commandes')],
   ['settings', t('Vitrine')],
 ]
   .map(
     ([key, label]) =>
       `<button id="${key}" aria-pressed="${view === key}">${icon({ products: 'package', orders: 'clipboard-list', settings: 'store' }[key])}${label}</button>`,
   )
   .join('')}
 <a href="/" target="_blank" rel="noopener">${icon('arrow-up-right')} ${t('Voir la boutique')}</a></aside>
 <section class="workspace"><div class="stats">
 <button data-filter="1">${t('En ligne')}<b>${live.length}</b></button>
 <button data-filter="3">${t('À compléter')}<b>${items.filter((p) => !p.price || !p.sizes).length}</b></button>
 <button data-filter="4">${t('Stock faible')}<b>${items.filter((p) => inventory(p).low).length}</b></button>
 <button data-filter="orders">${t('En attente')}<b>${data.pendingCount}</b></button>
 </div><div role="status">${message}</div><div id="content"></div></section>`
  for (const el of app.querySelectorAll('aside button'))
    el.onclick = () => {
      query = ''
      filterIndex = 0
      dashboard(el.id)
    }
  app.querySelectorAll('[data-filter]').forEach(
    (btn) =>
      (btn.onclick = () => {
        query = ''
        if (btn.dataset.filter === 'orders') {
          dashboard('orders').then(() => {
            const pending = $('#pending')
            if (pending) pending.click()
          })
          return
        }
        filterIndex = +btn.dataset.filter
        dashboard()
      }),
  )
  const content = $('#content')
  if (view === 'settings') {
    const field = (key, text, max) =>
      `<label>${text}<input required name="${key}" maxlength="${max}" value="${esc(settings[key])}"></label>`
    const cover = (key, text) =>
      `<label><img class="sample" src="${settings[key]}" alt="">${text}<select name="${key}">${live.map((p) => `<option value="${p.image}" ${settings[key] === p.image ? 'selected' : ''}>${esc(t(p.name))}</option>`).join('')}</select></label>`
    content.innerHTML = '<h2>' + t('Vitrine') + '</h2>'
    if (!live.length) {
      content.innerHTML +=
        '<p>' + t('Publiez un article pour configurer la vitrine.') + '</p>'
      return
    }
    content.innerHTML += `<form>
 <div class="duo">${cover('left', t('Photo principale'))}${cover('right', t('Photo de droite'))}</div>
 ${field('title', t('Titre de la collection'), 32)}${field('label', t('Sur-titre'), 24)}
 ${field('banner', t('Bandeau de livraison'), 65)}${field('city', t('Ville et pays'), 40)}
 <label>${t('WhatsApp de commande (212 suivi de 9 chiffres)')}<input type="tel" name="phone" pattern="212[67][0-9]{8}" required value="${settings.phone}"></label>
 <h3>${t('Articles à la une')}</h3><p>${t('Sélectionnez jusqu’à quatre articles. Les nouveautés complètent les places libres.')}</p>
 <div class="choices">${live.map((p) => `<label><input type="checkbox" name="featured" value="${p.id}" ${settings.featured.includes(p.id) ? 'checked' : ''}><img src="${p.image}" alt="">${esc(t(p.name))}</label>`).join('')}</div>
 <button class="primary">${t('Publier les modifications')}</button></form>`
    content
      .querySelectorAll('select')
      .forEach(
        (sel) =>
          (sel.onchange = () =>
            (sel.parentNode.querySelector('img').src = sel.value)),
      )
    const form = content.querySelector('form')
    const limit = () => {
      const full = form.querySelectorAll(':checked').length >= 4
      form
        .querySelectorAll('[name=featured]')
        .forEach((c) => (c.disabled = full && !c.checked))
    }
    form.onchange = limit
    limit()
    form.onsubmit = async (e) => {
      e.preventDefault()
      const fd = new FormData(form)
      if (
        await api('settings', {
          ...Object.fromEntries(fd),
          featured: fd.getAll('featured').map(Number),
        })
      ) {
        await dashboard('settings', t('Modifications publiées.'))
        window.scrollTo(0, 0)
      }
    }
    return
  }
  if (view === 'orders') {
    content.innerHTML = `<div class="row"><h2>${t('Commandes')}</h2><button id="pending" class="option" aria-pressed="false">${t('En attente')}</button><button class="link" id="refresh">${t('Actualiser')}</button></div><p>${t('Vérifiez la référence et le montant reçus sur WhatsApp avant de confirmer.')}</p><input type="search" placeholder="${t('Référence ou article')}" aria-label="${t('Rechercher une commande')}" maxlength="100"><div id="entries"></div><button type="button" id="moreOrders" class="option" hidden>${t('Afficher plus de commandes')}</button>`
    const search = content.querySelector('input')
    const more = $('#moreOrders')
    const toggle = $('#pending')
    let next = data.next,
      generation = 0,
      debounce
    async function loadOrders(append = false) {
      const ticket = ++generation
      const params = new URLSearchParams()
      if (toggle.getAttribute('aria-pressed') === 'true')
        params.set('pending', '1')
      if (append && next) params.set('before', next)
      const q = search.value.trim().toLowerCase()
      if (q) {
        params.set('q', q)
        const aliases = items.filter(
          (p) => t(p.name) !== p.name && t(p.name).toLowerCase().includes(q),
        )
        for (const p of aliases.slice(0, 24)) params.append('alias', p.name)
      }
      more.disabled = true
      try {
        const page = await api('orders?' + params.toString())
        if (!page || ticket !== generation || !content.isConnected) return
        orders.splice(
          append ? orders.length : 0,
          append ? 0 : orders.length,
          ...page.orders,
        )
        next = page.next
        render()
      } finally {
        if (ticket === generation) more.disabled = false
      }
    }
    toggle.onclick = () => {
      clearTimeout(debounce)
      toggle.setAttribute(
        'aria-pressed',
        String(toggle.getAttribute('aria-pressed') !== 'true'),
      )
      loadOrders()
    }
    more.onclick = () => loadOrders(true)
    $('#refresh').onclick = () => dashboard('orders')
    const render = () => {
      more.hidden = !next
      $('#entries').innerHTML =
        orders
          .map(
            (o) =>
              `<div class="order"><div><strong>#${o.ref} · ${new Date(o.date).toLocaleString(locale)}</strong><p class="summary">${esc(localizedOrder(o.summary))}</p></div><select aria-label="${t('État')} ${o.ref}" data-ref="${o.ref}">${['En attente', 'Confirmée', 'Annulée'].map((s) => `<option value="${s}" ${s === o.status ? 'selected' : ''}>${t(s)}</option>`).join('')}</select></div>`,
          )
          .join('') || '<p>' + t('Aucune commande.') + '</p>'
      content.querySelectorAll('select').forEach(
        (b) =>
          (b.onchange = async () => {
            const order = orders.find((o) => o.ref === b.dataset.ref)
            const previous = order.status
            b.disabled = true
            let saved
            try {
              saved = await api('status', {
                ref: b.dataset.ref,
                revision: order.revision,
                status: b.value,
              })
            } finally {
              if (!saved) b.value = previous
              b.disabled = false
            }
            if (saved) dashboard('orders', t('État enregistré.'))
          }),
      )
    }
    search.oninput = () => {
      clearTimeout(debounce)
      generation++
      more.hidden = true
      debounce = setTimeout(() => {
        if (content.isConnected) loadOrders()
      }, 250)
    }
    render()
    return
  }
  content.innerHTML = `<div class="row"><h2>${t('Articles')}</h2><button class="primary" id="create">${t('+ Ajouter un article')}</button></div>
 <div class="controls"><input type="search" placeholder="${t('Rechercher')}" aria-label="${t('Rechercher un article')}"><select aria-label="${t('Filtrer les articles')}"><option>${t('Tous')}</option><option>${t('En ligne')}</option><option>${t('Masqués')}</option><option>${t('À compléter')}</option><option>${t('Stock faible (1–3)')}</option><option>${t('Épuisés')}</option><option>${t('Stock non suivi')}</option></select></div><div id="entries"></div>`
  content.querySelector('input').value = query
  content.querySelector('select').selectedIndex = filterIndex
  $('#create').onclick = () => {
    query = ''
    filterIndex = 0
    edit({})
  }
  const render = () => {
    const q = content.querySelector('input').value.toLowerCase()
    const filter = content.querySelector('select').selectedIndex
    query = content.querySelector('input').value
    filterIndex = filter
    $('#entries').innerHTML =
      items
        .map((p, i) => {
          if (
            !(p.name + ' ' + p.category + ' ' + t(p.name) + ' ' + t(p.category))
              .toLowerCase()
              .includes(q) ||
            ![
              true,
              p.active,
              !p.active,
              !p.price || !p.sizes,
              inventory(p).low,
              inventory(p).out,
              !Object.keys(p.stock).length,
            ][filter]
          )
            return ''
          return `<div class="listing"><button class="entry" data-index="${i}"><img src="${p.image}" loading="lazy" alt=""><span>${esc(t(p.name))}<small>${esc(t(p.category))} · ${p.sizes.split(',').join(' ') || t('Tailles à préciser')}</small><small>${inventory(p).text}</small></span><span>${p.price ? p.price + ' ' + t('DH') : t('Sur demande')}<small>${!p.active ? t('Masqué') : p.price && p.sizes ? t('En ligne') : t('À compléter')}</small></span><span>${t('Modifier')} ${icon('chevron-right')}</span></button><button class="remove" data-remove="${i}" title="${t('Supprimer')}" aria-label="${t('Supprimer')} ${esc(t(p.name))}"><svg aria-hidden="true"><use href="/icons.svg#trash-2"/></svg></button></div>`
        })
        .join('') || '<p>' + t('Aucun résultat.') + '</p>'
    content
      .querySelectorAll('[data-remove]')
      .forEach(
        (b) => (b.onclick = () => removeProduct(items[b.dataset.remove])),
      )
    content
      .querySelectorAll('[data-index]')
      .forEach((b) => (b.onclick = () => edit(items[b.dataset.index])))
  }
  content.querySelector('input').oninput = render
  content.querySelector('select').onchange = render
  render()
}

async function removeProduct(p) {
  if (
    !window.confirm(
      t('Supprimer définitivement «') +
        ' ' +
        t(p.name) +
        ' ' +
        t('» de la boutique ? Les commandes existantes seront conservées.'),
    )
  )
    return
  if (await api('product/delete', { id: p.id, name: p.name }))
    await dashboard('products', t('Article supprimé.'))
}
function inventory(p) {
  const counts = Object.values(p.stock)
  const total = counts.reduce((a, b) => a + b, 0)
  const full = p.sizes && counts.length === p.sizes.split(',').length
  return {
    out: full && total === 0,
    low: counts.some((n) => n > 0 && n <= 3),
    text: !counts.length
      ? t('Stock non suivi')
      : full && !total
        ? t('Épuisé')
        : total +
          ' ' +
          t('en stock') +
          (full ? '' : ' · ' + t('suivi partiel')),
  }
}
function edit(p) {
  window.scrollTo(0, 0)
  const photos = [...(p.images || [])]
  const counts = { ...p.stock }
  $('#content').innerHTML =
    `<form id="editor"><button type="button" id="backList">${icon('arrow-left')} ${t('Articles')}</button><h2>${p.id ? t('Modifier l’article') : t('Nouvel article')}</h2>
 <div class="row"><h3>${t('Photos')}</h3><small id="photoCount"></small></div>
 <div id="photos"></div>
 <label class="upload">${t('Ajouter des photos')}<input type="file" multiple accept="image/jpeg,image/png,image/webp"></label>
 <small>${t('La première photo apparaît dans le catalogue. JPEG, PNG ou WebP, 4 Mo par photo.')}</small>
 ${p.source ? '<a href="' + p.source + '" target="_blank" rel="noopener">' + t('Publication Instagram ↗') + '</a>' : ''}
 <label>${t('Nom')}<input name="name" maxlength="60" value="${esc(p.name || '')}" required></label>
 <div class="duo"><label>${t('Catégorie')}<input name="category" maxlength="60" value="${esc(p.category || '')}" required></label>
 <label>${t('Prix en DH')}<input type="number" name="price" min="1" max="99999" value="${p.price || ''}"></label></div>
 <label>${t('Tailles séparées par des virgules')}<input name="sizes" maxlength="83" value="${p.sizes ?? 'S,M,L,XL'}"></label>
 <small>${t('Sans prix ou tailles, les clients peuvent vous contacter sur WhatsApp.')}</small>
 <div class="row"><h3>${t('Stock par taille')}</h3><strong id="total"></strong></div>
 <div id="counts"></div><small>${t('Laissez vide pour ne pas suivre le stock. Avec 0, la taille est épuisée. Le stock baisse à la confirmation de la commande.')}</small>
 <label><input name="active" type="checkbox" ${p.active === 0 ? '' : 'checked'}> ${t('Visible en boutique')}</label>
 <button class="primary">${t('Enregistrer')}</button><button type="button" id="cancel">${t('Annuler')}</button>
 ${p.id ? '<button type="button" class="remove" id="deleteProduct">' + t('Supprimer cet article') + '</button>' : ''}</form>`
  const form = $('#editor'),
    input = form.querySelector('[type=file]'),
    sizes = form.elements.sizes
  const urls = new Map()
  function draw() {
    for (const [file, url] of urls)
      if (!photos.includes(file)) {
        URL.revokeObjectURL(url)
        urls.delete(file)
      }
    $('#photoCount').textContent = photos.length + ' / 3'
    input.disabled = photos.length === 3
    $('#photos').innerHTML = Array.from({ length: 3 }, (_, i) => {
      const file = photos[i]
      if (!file)
        return (
          '<div class="emptyPhoto">' + t('Photo') + ' ' + (i + 1) + '</div>'
        )
      if (typeof file !== 'string' && !urls.has(file))
        urls.set(file, URL.createObjectURL(file))
      return `<div><img src="${urls.get(file) || file}" alt="${t('Photo')} ${i + 1}"><button type="button" data-first="${i}" ${i === 0 ? 'disabled' : ''}>${i ? t('Mettre en avant') : t('Principale')}</button><button type="button" class="remove" data-drop="${i}">${t('Retirer')}</button></div>`
    }).join('')
  }
  $('#photos').onclick = (e) => {
    const { first, drop } = e.target.dataset
    if (first !== undefined) photos.unshift(...photos.splice(+first, 1))
    if (drop !== undefined) photos.splice(+drop, 1)
    draw()
  }
  input.onchange = () => {
    const files = [...input.files]
    input.value = ''
    error.textContent = ''
    if (files.length + photos.length > 3) {
      error.textContent = t('Choisissez trois photos maximum au total.')
      return
    }
    if (
      files.some(
        (f) =>
          f.size > 4000000 ||
          !['image/jpeg', 'image/png', 'image/webp'].includes(f.type),
      )
    ) {
      error.textContent = t(
        'Vérifiez le format et la taille des photos (4 Mo maximum).',
      )
      return
    }
    photos.push(...files)
    draw()
  }
  draw()
  const labels = () =>
    sizes.value
      .toUpperCase()
      .replaceAll(' ', '')
      .replaceAll('،', ',')
      .split(',')
      .filter(Boolean)
  function stock() {
    return Object.fromEntries(
      labels()
        .filter((s) => counts[s] != null)
        .map((s) => [s, counts[s]]),
    )
  }
  function total() {
    $('#total').textContent = inventory({
      stock: stock(),
      sizes: labels().join(','),
    }).text
  }
  sizes.oninput = () => {
    const list = labels()
    const ok =
      list.length <= 12 &&
      new Set(list).size === list.length &&
      list.every((s) => /^[A-Z0-9]{1,6}$/.test(s))
    sizes.setCustomValidity(
      ok
        ? ''
        : t('Indiquez jusqu’à 12 tailles différentes, en lettres ou chiffres.'),
    )
    $('#counts').innerHTML = ok
      ? list
          .map(
            (s) =>
              `<label>${s}<input type="number" min="0" max="999999" placeholder="—" data-stock="${s}" value="${counts[s] ?? ''}"></label>`,
          )
          .join('')
      : ''
    total()
  }
  $('#counts').oninput = (e) => {
    counts[e.target.dataset.stock] =
      e.target.value === '' ? null : +e.target.value
    total()
  }
  sizes.oninput()
  if (p.id) $('#deleteProduct').onclick = () => removeProduct(p)
  $('#backList').onclick = () => dashboard()
  $('#cancel').onclick = () => dashboard()
  const observer = new MutationObserver(() => {
    if (!form.isConnected) {
      observer.disconnect()
      for (const url of urls.values()) URL.revokeObjectURL(url)
    }
  })
  observer.observe(app, { subtree: true, childList: true })
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (!photos.length) {
      error.textContent = t('Ajoutez au moins une photo.')
      return
    }
    const d = Object.fromEntries(new FormData(form))
    const btn = form.querySelector('.primary')
    btn.disabled = true
    try {
      const images = []
      for (const file of photos) {
        if (typeof file === 'string') {
          images.push(file)
          continue
        }
        const bitmap = await createImageBitmap(file)
        const factor = Math.min(1, 900 / bitmap.width, 1050 / bitmap.height)
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(bitmap.width * factor))
        canvas.height = Math.max(1, Math.round(bitmap.height * factor))
        canvas
          .getContext('2d')
          .drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        bitmap.close()
        images.push(canvas.toDataURL('image/webp', 0.85))
      }
      if (
        await api('product', {
          ...d,
          images,
          stock: stock(),
          revision: p.revision,
          id: p.id || 0,
          price: +d.price,
          sizes: labels().join(','),
        })
      ) {
        await dashboard('products', t('Article enregistré.'))
        window.scrollTo(0, 0)
      }
    } finally {
      btn.disabled = false
    }
  }
}
dashboard()
