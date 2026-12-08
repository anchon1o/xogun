import { tx, lang } from '../i18n'
// Fundas: [{ w, h, count, label }] en mm. w/h a null se non se coñece a medida.
const NAMES = [
  [41, 63, 'Mini USA'], [43, 65, 'Mini Chimera'], [44, 63, 'Mini Everdell'], [44, 67, tx("Mini europeo")], [44, 68, tx("Mini europeo")],
  [45, 68, tx("Mini europeo")], [54, 80, 'Catan'], [56, 87, 'Estándar USA'], [57, 89, 'Estándar USA'], [59, 92, tx("Estándar europeo")],
  [63, 88, 'Estándar (tipo Magic)'], [63.5, 88, 'Estándar (tipo Magic)'], [65, 100, '7 Wonders'], [70, 70, tx("Cadradas 70")],
  [70, 110, 'Lost Cities'], [70, 120, 'Tarot'], [80, 80, tx("Cadradas 80")], [80, 120, 'Dixit'],
]
export function sleeveName(w, h) {
  if (!w || !h) return null
  const hit = NAMES.find(([a, b]) => Math.abs(a - w) <= 0.6 && Math.abs(b - h) <= 0.6)
  return hit ? hit[2] : null
}
const mm = n => String(n).replace('.', ',')
export function sizeLabel(s) { return s.w && s.h ? `${mm(s.w)} × ${mm(s.h)} mm` : 'medida por confirmar' }

// Etiqueta no idioma da app: en castelán usa label_es se existe
export function sleeveLabel(s) { return (lang === 'es' && s?.label_es) || s?.label || '' }

// Texto do editor: unha liña por tamaño → «111 44x67 Cartas»
export function sleevesToText(list) {
  return (list || []).map(s => [s.count || '', s.w && s.h ? `${mm(s.w)}x${mm(s.h)}` : '?', sleeveLabel(s)].join(' ').trim()).join('\n')
}
// prev: lista anterior, para conservar label e label_es das etiquetas que non cambian
export function parseSleeves(text, prev = []) {
  const out = []
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const m = line.match(/^(\d+)\s*(?:cartas?\s*)?(?:(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)|\?)?\s*(.*)$/i)
    if (!m) continue
    const num = v => (v ? parseFloat(v.replace(',', '.')) : null)
    const label = m[4]?.trim() || null
    const item = { count: parseInt(m[1], 10), w: num(m[2]), h: num(m[3]), label }
    const old = label && (prev || []).find(p => p.label === label || p.label_es === label)
    if (old) { item.label = old.label; if (old.label_es) item.label_es = old.label_es }
    out.push(item)
  }
  return out
}

// Lista da compra para unha colección: agrupa por medida
export function sleeveShopping(games) {
  const sizes = new Map(), unknown = []
  for (const g of games) {
    for (const s of g.sleeves || []) {
      if (!s.w || !s.h) { unknown.push({ game: g.name, count: s.count, label: sleeveLabel(s) }); continue }
      const k = `${s.w}x${s.h}`
      const e = sizes.get(k) || { w: s.w, h: s.h, count: 0, games: [] }
      e.count += s.count || 0
      e.games.push({ name: g.name, count: s.count })
      sizes.set(k, e)
    }
  }
  return { sizes: [...sizes.values()].sort((a, b) => b.count - a.count), unknown }
}
