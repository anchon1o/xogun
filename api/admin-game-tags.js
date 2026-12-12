// Completa as categorías e mecánicas dun xogo do catálogo a partir da súa ficha pública en BGG
// (os mesmos datos que usa a web de BGG; sen API nin token). Só administradores.
//   POST { gameId, overwrite? } → { category_ids, mechanic_ids, bgg_tags, updated }
// Sen overwrite, só enche os campos que estean baleiros (nunca borra o que se puxo a man).
const { requireAdmin } = require('./_admin')
const { tagNamesFrom, bggTagsToIds } = require('./_bggTags')

const HEAD = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',
  'Accept-Language': 'es,en;q=0.8', Referer: 'https://boardgamegeek.com/', Accept: 'application/json',
}

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Método non permitido' })
    const ctx = await requireAdmin(req, res)
    if (!ctx) return
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
    const gameId = body.gameId
    if (!gameId) return res.status(400).json({ error: 'Falta o xogo' })

    const { data: game, error } = await ctx.admin.from('games')
      .select('id, bgg_id, category_ids, mechanic_ids').eq('id', gameId).single()
    if (error || !game) return res.status(404).json({ error: 'Non atopei ese xogo' })
    if (!game.bgg_id) return res.status(400).json({ error: 'Este xogo non ten ID de BGG' })

    const r = await fetch(`https://api.geekdo.com/api/geekitems?objectid=${game.bgg_id}&objecttype=thing&nosession=1`, { headers: HEAD })
    if (!r.ok) return res.status(502).json({ error: `BGG respondeu ${r.status}` })
    const j = await r.json()
    if (!j?.item) return res.status(404).json({ error: 'Non atopei ese xogo en BGG' })

    const bgg_tags = tagNamesFrom(j.item)
    const ids = await bggTagsToIds(ctx.admin, bgg_tags)
    const patch = {}
    const empty = a => !Array.isArray(a) || a.length === 0
    if (ids.category_ids.length && (body.overwrite || empty(game.category_ids))) patch.category_ids = ids.category_ids
    if (ids.mechanic_ids.length && (body.overwrite || empty(game.mechanic_ids))) patch.mechanic_ids = ids.mechanic_ids
    if (Object.keys(patch).length) {
      const { error: e2 } = await ctx.admin.from('games').update(patch).eq('id', game.id)
      if (e2) return res.status(500).json({ error: 'Erro no servidor: ' + e2.message })
    }
    return res.status(200).json({
      category_ids: patch.category_ids || game.category_ids || [],
      mechanic_ids: patch.mechanic_ids || game.mechanic_ids || [],
      bgg_tags, updated: Object.keys(patch).length > 0,
    })
  } catch (e) {
    return res.status(502).json({ error: e?.message || 'Non se puido consultar BGG' })
  }
}
