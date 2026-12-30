// Apply the saved choice before the stylesheet paints the page.
;(() => {
  const root = document.documentElement
  const system = matchMedia('(prefers-color-scheme: dark)')
  let saved
  try {
    saved = localStorage.getItem('sadik-theme')
  } catch {}
  root.dataset.theme =
    saved === 'dark' || saved === 'light'
      ? saved
      : system.matches
        ? 'dark'
        : 'light'
  function sync() {
    const button = document.getElementById('theme')
    if (!button) return
    const dark = root.dataset.theme === 'dark'
    const label = t(dark ? 'Mode clair' : 'Mode sombre')
    button.title = label
    button.setAttribute('aria-label', label)
    button
      .querySelector('use')
      .setAttribute('href', '/icons.svg#' + (dark ? 'sun' : 'moon'))
  }
  function set(value) {
    root.dataset.theme = value
    sync()
  }
  system.addEventListener('change', () => {
    if (!saved) set(system.matches ? 'dark' : 'light')
  })
  window.addEventListener('storage', (e) => {
    if (e.key !== 'sadik-theme') return
    saved = e.newValue
    set(saved || (system.matches ? 'dark' : 'light'))
  })
  document.addEventListener('DOMContentLoaded', () => {
    sync()
    document.getElementById('theme').onclick = () => {
      saved = root.dataset.theme === 'dark' ? 'light' : 'dark'
      set(saved)
      try {
        localStorage.setItem('sadik-theme', saved)
      } catch {}
    }
  })
})()
