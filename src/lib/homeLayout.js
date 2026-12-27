import { useEffect, useState } from 'react'

// Plan 48.1: Inicio á medida. Cada persoa pode agochar ou cambiar de orde as
// seccións do Inicio; gárdase neste dispositivo en `xogun.homeLayout`
// ({ order: [ids], hidden: [ids] }). «Continuar partida» queda sempre arriba.
// Unha sección nova engádese a HOME_SECTIONS (orde por defecto, P100) e no
// mapa de HomePage; quen xa personalizou véa no seu sitio por defecto.

const KEY = 'xogun.homeLayout'
const EVENT = 'xogun:home-layout-changed'

// Orde por defecto (P100). `admin`: só para admins.
export const HOME_SECTIONS = [
  { id: 'quedadas' },
  { id: 'cando' },
  { id: 'levar' },
  { id: 'dubidas' },
  { id: 'explicacions' },
  { id: 'ler' },
  { id: 'prestamos' },
  { id: 'planner' },
  { id: 'estanoite' },
  { id: 'cifras' },
  { id: 'vistos' },
  { id: 'prestados' },
  { id: 'valorar' },
  { id: 'esquecidos' },
  { id: 'novo' },
  { id: 'reto' },
  { id: 'grupos' },
  { id: 'instalar' },
  { id: 'ultimos' },
  { id: 'revisar', admin: true },
  { id: 'portadas', admin: true },
  { id: 'ferramentas' },
]

const DEFAULT_IDS = HOME_SECTIONS.map(s => s.id)

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (!raw || typeof raw !== 'object') return null
    return {
      order: Array.isArray(raw.order) ? raw.order.filter(id => typeof id === 'string') : [],
      hidden: Array.isArray(raw.hidden) ? raw.hidden.filter(id => typeof id === 'string') : [],
    }
  } catch { return null }
}

function write(value) {
  try {
    if (value) localStorage.setItem(KEY, JSON.stringify(value))
    else localStorage.removeItem(KEY)
  } catch { /* sen almacenamento: só nesta visita */ }
  try { window.dispatchEvent(new Event(EVENT)) } catch { /* nada */ }
}

// Xunta a orde gardada coa orde por defecto: quita ids que xa non existen e
// mete os novos detrás do que tiñan diante por defecto.
export function mergeOrder(stored, defaults = DEFAULT_IDS) {
  const known = new Set(defaults)
  const order = (stored || []).filter((id, i, a) => known.has(id) && a.indexOf(id) === i)
  for (let i = 0; i < defaults.length; i++) {
    const id = defaults[i]
    if (order.includes(id)) continue
    let pos = 0
    for (let j = i - 1; j >= 0; j--) {
      const k = order.indexOf(defaults[j])
      if (k !== -1) { pos = k + 1; break }
    }
    order.splice(pos, 0, id)
  }
  return order
}

export function useHomeLayout() {
  const [saved, setSaved] = useState(read)

  useEffect(() => {
    const sync = () => setSaved(read())
    const onStorage = e => { if (e.key === KEY) sync() }
    window.addEventListener(EVENT, sync)
    window.addEventListener('storage', onStorage)
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener('storage', onStorage) }
  }, [])

  const order = mergeOrder(saved?.order)
  const hidden = new Set(saved?.hidden || [])
  const customized = !!saved && (saved.hidden.length > 0 || order.some((id, i) => id !== DEFAULT_IDS[i]))

  const save = next => write({ order: next.order, hidden: [...next.hidden] })

  return {
    order,
    hidden,
    customized,
    setOrder: next => save({ order: next, hidden }),
    toggleHidden: id => {
      const h = new Set(hidden)
      if (h.has(id)) h.delete(id); else h.add(id)
      save({ order, hidden: h })
    },
    reset: () => write(null),
  }
}
