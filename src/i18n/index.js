// Idiomas de Xōgun. O texto galego é a clave; os dicionarios traducen desde el.
// Ao cambiar de idioma gárdase no navegador e recárgase a páxina (así tamén se traducen as constantes).
export const LANGS = [
  { id: 'gl', label: 'Galego', flag: '/flags/gl.svg', locale: 'gl-ES', voice: 'gl' },
  { id: 'es', label: 'Castellano', flag: '/flags/es.svg', locale: 'es-ES', voice: 'es' },
]
const KEY = 'xogun.lang'

function detect() {
  try { const v = localStorage.getItem(KEY); if (v && LANGS.some(l => l.id === v)) return v } catch {}
  return 'gl'
}

export const lang = detect()
export const langInfo = LANGS.find(l => l.id === lang)
export const locale = langInfo.locale
if (typeof document !== 'undefined') document.documentElement.lang = lang

let dict = null

// Descarga o dicionario do idioma (o galego é a clave e non precisa ningún).
// main.jsx agárdao antes de cargar a app. Se falla (sen rede), amósase o galego.
export function loadLang() {
  if (lang !== 'es') return Promise.resolve()
  return import('./es.js').then(m => { dict = m.default }, () => {})
}

// tx('Quedan {0} xogos', n) → «Quedan 3 xogos» (ou «Quedan 3 juegos»)
export function tx(text, ...args) {
  let out = (dict && dict[text]) || text
  if (args.length) out = out.replace(/\{(\d+)\}/g, (m, i) => (args[i] ?? ''))
  return out
}

export function setLang(id) {
  try { localStorage.setItem(KEY, id) } catch {}
  window.location.reload()
}
