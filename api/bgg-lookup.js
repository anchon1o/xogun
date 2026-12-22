// Busca de xogos en BoardGameGeek sen API nin token: usa os mesmos datos públicos que a web de BGG.
//   POST { q }   → lista de coincidencias [{ bggId, name, year }]
//                  (se q é unha ligazón ou un número de BGG, devolve directamente a ficha)
//   POST { id }  → ficha lista para gardar en Xōgun
const { requireMember } = require('./_admin')
const { tagNamesFrom, bggTagsToIds } = require('./_bggTags')

const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36'
const HEAD = { 'User-Agent': UA, 'Accept-Language': 'es,en;q=0.8', Referer: 'https://boardgamegeek.com/' }

function bggIdFrom(q) {
  const s = String(q || '').trim()
  const m = s.match(/boardgamegeek\.com\/boardgame(?:expansion)?\/(\d+)/i) || s.match(/^(\d{1,7})$/)
  return m ? Number(m[1]) : null
}

function decode(s) {
  return String(s || '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–')
}
function plain(html) {
  return decode(String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]+>/g, ''))
    .replace(/\n{3,}/g, '\n\n').trim()
}
const num = v => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : null }

async function search(q) {
  // 1) buscador JSON da web
  try {
    const r = await fetch(`https://boardgamegeek.com/search/boardgame?q=${encodeURIComponent(q)}&nosession=1&showcount=15`,
      { headers: { ...HEAD, Accept: 'application/json' } })
    if (r.ok) {
      const j = await r.json()
      const items = (j.items || []).map(it => ({
        bggId: Number(it.objectid), name: decode(it.name), year: num(it.yearpublished),
      })).filter(x => x.bggId)
      if (items.length) return items
    }
  } catch (e) { /* probamos o seguinte */ }
  // 2) páxina de resultados clásica
  const r = await fetch(`https://boardgamegeek.com/geeksearch.php?action=search&objecttype=boardgame&q=${encodeURIComponent(q)}`,
    { headers: { ...HEAD, Accept: 'text/html' } })
  if (!r.ok) throw new Error(`BGG respondeu ${r.status}`)
  const html = await r.text()
  const out = [], seen = new Set()
  const re = /<a\s+href="\/boardgame(?:expansion)?\/(\d+)\/[^"]*"\s+class=['"]primary['"]\s*>([^<]+)<\/a>(?:[\s\S]{0,200}?<span class=['"]smallerfont dull['"]>\((\d{4})\)<\/span>)?/g
  let m
  while ((m = re.exec(html)) && out.length < 15) {
    if (seen.has(m[1])) continue
    seen.add(m[1])
    out.push({ bggId: Number(m[1]), name: decode(m[2].trim()), year: num(m[3]) })
  }
  return out
}

async function details(id) {
  const r = await fetch(`https://api.geekdo.com/api/geekitems?objectid=${id}&objecttype=thing&nosession=1`,
    { headers: { ...HEAD, Accept: 'application/json' } })
  if (!r.ok) throw new Error(`BGG respondeu ${r.status}`)
  const j = await r.json()
  const it = j?.item
  if (!it) throw new Error('Non atopei ese xogo en BGG')
  const links = it.links || {}
  const names = key => (links[key] || []).map(x => decode(x.name)).filter(Boolean)
  const publishers = (links.boardgamepublisher || [])
  const mainPub = publishers.filter(x => String(x.primarylink) === '1').map(x => decode(x.name))
  const img = it.images || {}
  let description = plain(it.description)
  if (description.length > 1500) description = description.slice(0, 1500).replace(/\s+\S*$/, '') + '…'
  return {
    bgg_id: Number(id),
    name: decode(it.primaryname?.name || it.name || ''),
    alt_names: (it.alternatenames || []).map(a => decode(a.name)).slice(0, 12),
    year_published: num(it.yearpublished),
    min_players: num(it.minplayers),
    max_players: num(it.maxplayers),
    min_duration: num(it.minplaytime),
    max_duration: num(it.maxplaytime),
    age: num(it.minage),
    designer: names('boardgamedesigner').slice(0, 4).join(', ') || null,
    artists: names('boardgameartist').slice(0, 4).join(', ') || null,
    publisher: (mainPub.length ? mainPub : names('boardgamepublisher')).slice(0, 3).join(', ') || null,
    description: description || null,
    is_expansion: it.subtype === 'boardgameexpansion',
    // Plan 27.1: xogos base que amplía (para ligala ao base se xa está no catálogo)
    base_bgg_ids: (links.expandsboardgame || []).map(x => Number(x.objectid)).filter(Boolean).slice(0, 10),
    cover: it.imageurl || img.previewthumb || img.thumb || null,
    thumb: img.thumb || img.micro || null,
    bgg_tags: tagNamesFrom(it),
  }
}

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Método non permitido' })
    const ctx = await requireMember(req, res)
    if (!ctx) return
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
    const id = body.id ? Number(body.id) : bggIdFrom(body.q)
    if (id) {
      const game = await details(id)
      // Categorías e mecánicas de Xōgun (se falla, a ficha vale igual sen elas)
      try { Object.assign(game, await bggTagsToIds(ctx.admin, game.bgg_tags)) } catch (e) { /* sen etiquetas */ }
      return res.status(200).json({ game })
    }
    const q = String(body.q || '').trim()
    if (q.length < 2) return res.status(400).json({ error: 'Escribe polo menos 2 letras' })
    return res.status(200).json({ results: await search(q) })
  } catch (e) {
    return res.status(502).json({ error: e?.message || 'Non se puido consultar BGG' })
  }
}
