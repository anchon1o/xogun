// Le unha lista de xogos pegada ou dun ficheiro: un nome por liña ou un CSV con cabeceira
// (p. ex. a exportación da colección de BoardGameGeek: objectname, objectid, own, wishlist…).
// Devolve { items: [{ name, bggId, status, include }], csv, total, truncated }.
import { normalizeText } from '../hooks/useGames'

export const MAX_LIST = 150

const NAME_KEYS = ['objectname', 'name', 'nome', 'nombre', 'title', 'titulo', 'xogo', 'juego', 'game', 'boardgame']
const ID_KEYS = ['objectid', 'bggid', 'bgg_id', 'bgg', 'idbgg', 'id']

// CSV completo (aspas con comas ou saltos de liña dentro, "" = aspa)
function parseCsv(text, sep) {
  const rows = []
  let row = [], field = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++ } else q = false }
      else field += c
    } else if (c === '"' && field === '') q = true
    else if (c === sep) { row.push(field); field = '' }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = '' }
    else if (c !== '\r') field += c
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows.filter(r => r.some(x => x.trim()))
}

const key = s => normalizeText(String(s || '')).replace(/[^a-z0-9_]/g, '')
const yes = v => ['1', 'true', 'si', 'yes', 'x'].includes(key(v))

function fromCsv(text) {
  const first = text.split('\n', 1)[0]
  const seps = [',', ';', '\t'].filter(s => first.includes(s))
  for (const sep of seps) {
    const rows = parseCsv(text, sep)
    if (rows.length < 2) continue
    const head = rows[0].map(key)
    const ni = head.findIndex(h => NAME_KEYS.includes(h))
    if (ni < 0) continue
    const ii = head.findIndex(h => ID_KEYS.includes(h))
    const own = head.indexOf('own'), wish = ['wishlist', 'want', 'wanttobuy'].map(k => head.indexOf(k)).filter(i => i >= 0)
    const hasStatus = own >= 0
    return rows.slice(1).map(r => {
      const name = (r[ni] || '').trim()
      const id = ii >= 0 ? parseInt(r[ii], 10) : NaN
      let status = null
      if (hasStatus) status = yes(r[own]) ? 'owned' : wish.some(i => yes(r[i])) ? 'wishlist' : null
      // Na exportación de BGG van tamén os xogos que xa non tes ou que só valoraches: esos quedan sen marcar
      return { name, bggId: id > 0 ? id : null, status, include: hasStatus ? !!status : true }
    }).filter(x => x.name || x.bggId)
  }
  return null
}

function fromLines(text) {
  return text.split('\n')
    .map(l => l.trim().replace(/^(?:[-*•·]|\d{1,3}[.)])\s+/, '').trim())
    .filter(Boolean)
    .map(name => ({ name, bggId: null, status: null, include: true }))
}

export function parseGameList(raw) {
  const text = String(raw || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n')
  const csvItems = fromCsv(text)
  const all = csvItems || fromLines(text)
  const seen = new Set()
  const items = all.filter(x => {
    const k = x.bggId ? `#${x.bggId}` : normalizeText(x.name)
    if (seen.has(k)) return false
    seen.add(k); return true
  })
  return { items: items.slice(0, MAX_LIST), csv: !!csvItems, total: items.length, truncated: items.length > MAX_LIST }
}
