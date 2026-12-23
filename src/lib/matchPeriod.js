// Filtro de Partidas por data (Plan 31.1).
// Clave do período: '' (calquera), 'd30', 'd90', 'y2026' (ano) ou 'm2026-12' (mes).
import { tx, locale } from '../i18n'

// Data dunha partida: as planificadas pola hora prevista; o resto por cando rematou
export function matchDate(m) {
  const raw = m.status === 'planned'
    ? (m.planned_at || m.created_at)
    : (m.finished_at || m.started_at || m.planned_at || m.created_at)
  const d = raw ? new Date(raw) : null
  return d && !isNaN(d) ? d : null
}

const pad = n => String(n).padStart(2, '0')
const monthKey = d => `m${d.getFullYear()}-${pad(d.getMonth() + 1)}`

export function inPeriod(m, key, now = Date.now()) {
  if (!key) return true
  const d = matchDate(m)
  if (!d) return false
  if (key === 'd30' || key === 'd90') {
    const days = key === 'd30' ? 30 : 90
    return d.getTime() >= now - days * 86400000 && d.getTime() <= now + 86400000
  }
  if (key[0] === 'y') return String(d.getFullYear()) === key.slice(1)
  if (key[0] === 'm') return monthKey(d) === key
  return true
}

export function monthLabel(key) {
  const [y, mo] = key.slice(1).split('-').map(Number)
  const label = new Date(y, mo - 1, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function periodLabel(key) {
  if (!key) return ''
  if (key === 'd30') return tx("Últimos 30 días")
  if (key === 'd90') return tx("Últimos 3 meses")
  if (key[0] === 'y') return key.slice(1)
  if (key[0] === 'm') return monthLabel(key)
  return ''
}

// Meses e anos con partidas (os máis recentes primeiro), co número de partidas
export function periodOptions(matches) {
  const months = new Map(), years = new Map()
  for (const m of matches) {
    const d = matchDate(m)
    if (!d) continue
    const mk = monthKey(d), yk = `y${d.getFullYear()}`
    months.set(mk, (months.get(mk) || 0) + 1)
    years.set(yk, (years.get(yk) || 0) + 1)
  }
  const sortDesc = map => [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, n]) => ({ key, n, label: periodLabel(key) }))
  return { months: sortDesc(months), years: sortDesc(years) }
}

// Nome curto para o ficheiro CSV
export function periodFileLabel(key) {
  if (!key) return ''
  if (key[0] === 'm' || key[0] === 'y') return key.slice(1)
  return periodLabel(key)
}
