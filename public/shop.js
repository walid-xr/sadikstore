const $ = (s) => document.querySelector(s),
  dialog = $('dialog'),
  body = $('#body')
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;')
const icon = (n) =>
  '<svg aria-hidden="true"><use href="/icons.svg#' + n + '"/></svg>'
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k)) || []
  } catch {
    return []
  }
}
let settings = {},
  items = [],
  phone = '',
  cart = read('cart'),
  likes = read('likes'),
  all = false,
  category = ''
const product = (id) => items.find((p) => p.id === +id)
const categories = () => [...new Set(items.map((p) => p.category))]
function save() {
  $('#count').textContent = cart.reduce((n, l) => n + l.qty, 0)
  try {
    localStorage.setItem('cart', JSON.stringify(cart))
    localStorage.setItem('likes', JSON.stringify(likes))
  } catch {}
}
function panel(title, html) {
  $('#title').textContent = title
  body.innerHTML = html
  dialog.setAttribute('aria-labelledby', 'title')
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
$('#close').onclick = () => dialog.close()
dialog.onclick = (e) => {
  if (
    e.target === dialog &&
    (e.clientX < dialog.getBoundingClientRect().left ||
      e.clientX > dialog.getBoundingClientRect().right)
  )
    dialog.close()
}
let listing = [],
  shown = 0
const more = $('#more')
const observer =
  'IntersectionObserver' in window
    ? new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting) && !more.hidden)
            appendProducts()
        },
        { rootMargin: '0px 0px 340px 0px' },
      )
    : null
function appendProducts() {
  const next = listing.slice(shown, shown + 8)
  $('#grid').insertAdjacentHTML(
    'beforeend',
    next
      .map(
        (p) =>
          `<article><button class="product" data-id="${p.id}"><img src="${p.image}" loading="lazy" alt="">${esc(t(p.name))}<span class="price">${cost(p)}</span></button><button class="fav" data-like="${p.id}" aria-pressed="${likes.includes(p.id)}" aria-label="${t('Favori')} · ${esc(t(p.name))}">${icon('heart')}</button></article>`,
      )
      .join(''),
  )
  shown += next.length
  $('#progress').textContent =
    lang === 'ar'
      ? shown + ' من ' + listing.length + ' منتجًا'
      : lang === 'en'
        ? shown + ' of ' + listing.length + ' products'
        : shown + ' sur ' + listing.length + ' articles'
  more.hidden = shown >= listing.length
  $('#top').hidden = !more.hidden
  observer?.disconnect()
  if (!more.hidden) observer?.observe(more)
}
more.onclick = appendProducts
$('#top').onclick = () => {
  window.scrollTo(0, 0)
  $('header .logo').focus({ preventScroll: true })
}
// Prefer distinct editorial covers, falling back to a visible product in every category.
const covers = new Map([
  ['Vestes', '/sadik-15.webp'],
  ['Baskets', '/sadik-24.webp'],
  ['Pantalons', '/sadik-44.webp'],
  ['Pulls', '/sadik-38.webp'],
  ['Sweats', '/sadik-20.webp'],
])
function showCategories() {
  const names = categories()
  $('#categories').hidden = all || !names.length
  if (all) return
  $('.category-list').innerHTML = names
    .map((name, index) => {
      const members = items.filter((p) => p.category === name)
      const cover =
        members.find((p) => p.image === covers.get(name)) ||
        members.find((p) => !listing.includes(p)) ||
        members[0]
      return (
        '<button class="category-tile" data-cat="' +
        (index + 1) +
        '"><img loading="lazy" src="' +
        cover.image +
        '" alt=""><span>' +
        esc(t(name)) +
        icon('arrow-right') +
        '</span></button>'
      )
    })
    .join('')
}
function render() {
  observer?.disconnect()
  shown = 0
  listing = !all
    ? [
        ...new Set([
          ...settings.featured.map(product).filter(Boolean),
          ...items,
        ]),
      ].slice(0, 4)
    : items.filter((p) => !category || p.category === category)
  $('#heading').textContent = !all ? t('Nouveautés') : t('Boutique')
  $('#viewAll').hidden = all
  $('#backHome').hidden = !all
  $('.sections .current')?.classList.remove('current')
  $(all ? '#shop' : '.sections a').classList.add('current')
  showCategories()
  $('#filters').innerHTML = !all
    ? ''
    : ['', ...categories()]
        .map(
          (c, i) =>
            `<button class="option" data-cat="${i}" aria-pressed="${c === category}">${esc(t(c || t('Tout')))}</button>`,
        )
        .join('')
  $('#grid').innerHTML = listing.length
    ? ''
    : '<p>' + t('Aucun article disponible.') + '</p>'
  $('#browse').hidden = !all || !listing.length
  appendProducts()
}
function catalog(show, c = '') {
  dialog.close()
  all = show
  category = c
  render()
  $('#catalog').scrollIntoView()
}
function rows(list) {
  return list
    .map(
      (p) =>
        `<button class="line" data-id="${p.id}"><img src="${p.image}" alt=""><span>${esc(t(p.name))}<br>${cost(p)}</span>${icon('arrow-right')}</button>`,
    )
    .join('')
}
const limit = (p, s) => Math.min(10, p.stock[s] ?? 10)
const sold = (p) => p.sizes && p.sizes.split(',').every((s) => p.stock[s] === 0)
function gallery(p) {
  return (
    '<img class="detail" src="' +
    p.image +
    '" alt="' +
    esc(t(p.name)) +
    '">' +
    (p.images.length > 1
      ? '<div class="thumbs">' +
        p.images
          .map(
            (src, i) =>
              '<button aria-label="' +
              t('Photo') +
              ' ' +
              (i + 1) +
              '" data-photo="' +
              i +
              '" aria-pressed="' +
              (i === 0) +
              '"><img src="' +
              src +
              '" alt=""></button>',
          )
          .join('') +
        '</div>'
      : '')
  )
}
body.addEventListener('click', (e) => {
  const b = e.target.closest('[data-photo]')
  if (!b) return
  $('.detail').src = b.querySelector('img').src
  for (const el of b.parentNode.children)
    el.setAttribute('aria-pressed', el === b)
})
const cost = (p) =>
  sold(p)
    ? t('Épuisé')
    : p.price
      ? p.price + ' ' + t('DH')
      : t('Prix sur demande')
function detail(p) {
  const source = p.source
    ? '<a class="link" target="_blank" rel="noopener" href="' +
      p.source +
      '">' +
      t('Voir sur Instagram ↗') +
      '</a>'
    : ''
  if (!p.price || !p.sizes) {
    const msg =
      t(
        'Bonjour SADIK, pouvez-vous confirmer le prix et les tailles disponibles pour',
      ) +
      ' ' +
      t(p.name) +
      (lang === 'ar' ? '؟ ' : ' ? ') +
      (p.source || '')
    return panel(
      t(p.name),
      gallery(p) +
        '<h3>' +
        cost(p) +
        '</h3><p>' +
        (p.sizes
          ? t('Tailles indiquées') + ' · ' + p.sizes.split(',').join(' / ')
          : t('Tailles à confirmer')) +
        '</p><a class="primary" href="https://wa.me/' +
        phone +
        '?text=' +
        encodeURIComponent(msg) +
        '">' +
        t('Demander sur WhatsApp') +
        '</a>' +
        source,
    )
  }
  panel(
    t(p.name),
    `${gallery(p)}<h3>${cost(p)}</h3><span>${t('Choisir la taille')}</span><div class="options">${p.sizes
      .split(',')
      .map(
        (s) =>
          `<button class="option" data-size="${s}" ${p.stock[s] === 0 ? 'disabled aria-label="' + s + ' ' + t('épuisé') + '"' : ''}>${s}</button>`,
      )
      .join(
        '',
      )}</div><button class="primary" id="add" disabled>${t('Ajouter au panier')} ${icon('shopping-bag')}</button><button class="link" data-like="${p.id}">${likes.includes(p.id) ? t('Retirer des favoris') : t('Ajouter aux favoris')} ${icon('heart')}</button>${source}`,
  )
  let size
  $('.options').onclick = (e) => {
    if (!e.target.dataset.size) return
    size = e.target.dataset.size
    for (const b of $('.options').children)
      b.setAttribute('aria-pressed', b.dataset.size === size)
    const current = cart.find((l) => l.id === p.id && l.size === size)?.qty || 0
    $('#add').disabled = current >= limit(p, size)
    $('#add').textContent = $('#add').disabled
      ? t('Quantité maximale dans le panier')
      : t('Ajouter au panier')
  }
  $('#add').onclick = () => {
    const line = cart.find((l) => l.id === p.id && l.size === size)
    if ((line && line.qty >= limit(p, size)) || (!line && cart.length >= 12)) {
      $('#add').textContent = t('Limite du panier atteinte')
      return
    }
    if (line) line.qty++
    else cart.push({ id: p.id, size, qty: 1, price: p.price })
    save()
    basket()
  }
}
// Retain a checkout key if the browser loses the response after a successful
// write. Retrying that cart returns the same WhatsApp reference.
let attempt
async function submitOrder(lines) {
  const cartKey = JSON.stringify(lines)
  attempt ||= read('pendingCheckout')
  if (
    attempt?.cartKey !== cartKey ||
    !attempt?.requestId ||
    Date.now() - attempt.started > 30 * 60 * 1000
  ) {
    attempt = { cartKey, started: Date.now(), requestId: crypto.randomUUID() }
    try {
      localStorage.setItem('pendingCheckout', JSON.stringify(attempt))
    } catch {}
  }
  const requestId = attempt.requestId
  const payload = JSON.stringify({ lines, requestId })
  for (let retry = 0; ; retry++) {
    try {
      const response = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        signal: AbortSignal.timeout?.(45000),
      })
      if (!response.ok) throw response.status
      const result = await response.json()
      const url = new URL(result.url)
      if (url.origin !== 'https://wa.me') throw 400
      return { url, requestId }
    } catch (err) {
      if (retry >= 2 || (typeof err === 'number' && err < 500)) throw err
      await new Promise((resolve) =>
        setTimeout(resolve, 400 * 2 ** retry + Math.random() * 400),
      )
    }
  }
}
function basket() {
  if (!cart.length)
    return panel(
      t('Panier'),
      '<p>' +
        t('Votre panier est vide.') +
        '</p><button class="primary" data-all>' +
        t('Voir la boutique') +
        '</button>',
    )
  panel(
    t('Panier'),
    cart
      .map(({ id, size, qty }, i) => {
        const p = product(id)
        return `<div class="line"><img src="${p.image}" alt=""><div>${esc(t(p.name))}<br><small>${t('Taille')} ${size} · ${p.price * qty} ${t('DH')}</small><br><button data-delta="-1" data-i="${i}" aria-label="${t('Diminuer')}">${icon('minus')}</button> ${qty} <button data-delta="1" data-i="${i}" aria-label="${t('Augmenter')}" ${qty >= limit(p, size) ? 'disabled' : ''}>${icon('plus')}</button></div><button data-delta="-10" data-i="${i}" aria-label="${t('Supprimer')}">${icon('trash-2')}</button></div>`
      })
      .join('') +
      `<div class="row"><strong>${t('Total hors livraison')}</strong><strong>${cart.reduce((t, l) => t + l.qty * l.price, 0)} ${t('DH')}</strong></div><p>${t('Envoyez le message préparé sur WhatsApp. La boutique vous confirmera la disponibilité et les frais de livraison.')}</p><button id="order" class="primary">${icon('message-circle')} ${t('Commander sur WhatsApp')}</button><button id="continue" class="link">${t('Continuer mes achats')}</button><p class="error" role="alert"></p>`,
  )
  $('#continue').onclick = () => dialog.close()
  $('#order').onclick = async (e) => {
    const btn = e.currentTarget
    btn.disabled = true
    try {
      const { url: wa, requestId } = await submitOrder(cart)
      if (!btn.isConnected || !dialog.open) return
      wa.searchParams.set('text', localizedOrder(wa.searchParams.get('text')))
      location.assign(wa.href)
      if (attempt?.requestId === requestId) attempt = undefined
      try {
        if (read('pendingCheckout')?.requestId === requestId)
          localStorage.removeItem('pendingCheckout')
      } catch {}
    } catch (err) {
      if (!btn.isConnected) return
      $('.error').textContent =
        err === 409
          ? t(
              'Stock ou prix modifié. Rechargez la page pour vérifier votre panier.',
            )
          : err === 429
            ? t('Réessayez dans une minute.')
            : err >= 500
              ? t('Boutique occupée. Réessayez dans un instant.')
              : t('Connexion impossible. Réessayez.')
    } finally {
      btn.disabled = false
    }
  }
}
$('#bag').onclick = basket
$('#likes').onclick = () =>
  panel(
    t('Favoris'),
    rows(items.filter((p) => likes.includes(p.id))) ||
      '<p>' +
        t('Aucun favori pour le moment.') +
        '</p><button data-all class="primary">' +
        t('Voir la boutique') +
        '</button>',
  )
$('#search').onclick = () => {
  panel(
    t('Recherche'),
    '<input type="search" placeholder="' +
      t('Rechercher un article') +
      '" aria-label="' +
      t('Rechercher un article') +
      '"><div class="stack"></div>',
  )
  const input = $('input'),
    norm = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  input.oninput = () =>
    ($('.stack').innerHTML =
      rows(
        items.filter((p) =>
          norm(
            p.name + ' ' + p.category + ' ' + t(p.name) + ' ' + t(p.category),
          ).includes(norm(input.value.trim())),
        ),
      ) || '<p>' + t('Aucun résultat.') + '</p>')
  input.oninput()
  input.focus()
}
$('#shop').onclick = $('#menu').onclick = () =>
  panel(
    t('Boutique'),
    '<button class="line" data-all>' +
      t('Tous les articles') +
      '</button>' +
      categories()
        .map(
          (c, i) =>
            `<button class="line" data-cat="${i + 1}">${esc(t(c))}</button>`,
        )
        .join('') +
      '<button class="line" data-new>' +
      t('Nouveautés') +
      '</button><button class="line" data-contact>' +
      t('Contact') +
      '</button>',
  )
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const d = b.dataset
  if ('all' in d) catalog(true)
  if ('new' in d) catalog(false)
  if ('cat' in d) catalog(true, categories()[+d.cat - 1])
  if ('contact' in d)
    panel(
      t('Contact'),
      `<p>SADIK · ${esc(t(settings.city))}<br>${esc(t(settings.banner))}</p><a class="primary" href="https://wa.me/${phone}">WhatsApp ${icon('arrow-up-right')}</a><a class="link" href="https://www.instagram.com/sadikstore.ma/">@sadikstore.ma ↗</a>`,
    )
  if (d.id) {
    const previous = dialog.open ? $('#title').textContent : ''
    const query = body.querySelector('input')?.value || ''
    const scroll = dialog.scrollTop
    detail(product(d.id))
    if ([t('Recherche'), t('Favoris')].includes(previous)) {
      const back = document.createElement('button')
      back.id = 'returnList'
      back.innerHTML = icon('arrow-left') + previous
      body.prepend(back)
      back.onclick = () => {
        if (previous === t('Recherche')) {
          $('#search').click()
          const input = body.querySelector('input')
          input.value = query
          input.oninput()
        } else $('#likes').click()
        dialog.scrollTop = scroll
      }
    }
  }
  if (d.like) {
    const id = +d.like
    likes = likes.includes(id) ? likes.filter((n) => n !== id) : [...likes, id]
    save()
    document
      .querySelector('[data-like="' + id + '"].fav')
      ?.setAttribute('aria-pressed', likes.includes(id))
    if (dialog.open)
      b.innerHTML =
        (likes.includes(id)
          ? t('Retirer des favoris')
          : t('Ajouter aux favoris')) +
        ' ' +
        icon('heart')
  }
  if (d.delta) {
    cart[d.i].qty += +d.delta
    cart = cart.filter((l) => l.qty > 0)
    save()
    basket()
  }
})
async function load() {
  const r = await fetch('/api/shop')
  ;({ items, phone, settings } = await r.json())
  $('.strip span').textContent = t(settings.banner)
  $('footer span').textContent = t(settings.city)
  $('.kicker').textContent = t(settings.label)
  $('h1').textContent = t(settings.title)
  $('h1').classList.toggle(
    'long',
    t(settings.title).length > 20 ||
      t(settings.title)
        .split(' ')
        .some((w) => w.length > 10),
  )
  $('.campaign').innerHTML = [settings.left, settings.right]
    .filter(Boolean)
    .map((image) => '<img fetchpriority="high" alt="" src="' + image + '">')
    .join('')
  $('.hero').hidden = !items.length
  cart = cart
    .filter(
      (l) =>
        product(l.id)?.price &&
        limit(product(l.id), l.size) > 0 &&
        product(l.id).sizes.split(',').includes(l.size) &&
        Number.isInteger(l.qty) &&
        l.qty > 0 &&
        l.qty <= 10,
    )
    .map((l) => ({
      ...l,
      qty: Math.min(l.qty, limit(product(l.id), l.size)),
      price: product(l.id).price,
    }))
  save()
  render()
}
load().catch(
  () =>
    ($('#grid').innerHTML =
      '<a href="/">' + t('Recharger la boutique') + '</a>'),
)
