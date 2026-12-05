// Garda a portada dun xogo en Xōgun (bucket xogun-capas) sen API de BGG.
//   POST { gameId }             → busca a portada na páxina pública do xogo en BoardGameGeek
//   POST { gameId, url }        → descarga a imaxe desa ligazón
// A imaxe descárgase e gárdase en Supabase, así non depende de que a outra web a siga servindo.
const { requireAdmin } = require('./_admin')

const BUCKET = 'xogun-capas'
const MAX_BYTES = 6 * 1024 * 1024
const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36'

function unescapeUrl(s) {
  return s.replace(/\\\//g, '/').replace(/&amp;/g, '&')
}

// 1.º o JSON que usa a propia web de BGG (api.geekdo.com, sen token); 2.º a páxina HTML.
async function coverFromGeekdo(bggId) {
  const res = await fetch(`https://api.geekdo.com/api/geekitems?objectid=${bggId}&objecttype=thing&nosession=1`, {
    headers: { 'User-Agent': UA, Accept: 'application/json', Referer: 'https://boardgamegeek.com/' },
  })
  if (!res.ok) throw new Error(`BGG respondeu ${res.status}`)
  const json = await res.json()
  const item = json?.item || {}
  const img = item.images || {}
  const url = img.itemrep || img.imagepage || img.medium || item.imageurl || img.original
  if (!url) throw new Error('BGG non ten portada para este xogo')
  return url
}

async function coverFromBgg(bggId) {
  try { return await coverFromGeekdo(bggId) } catch (e) { /* probamos coa páxina */ }
  const res = await fetch(`https://boardgamegeek.com/boardgame/${bggId}`, {
    headers: { 'User-Agent': UA, Accept: 'text/html', 'Accept-Language': 'es,en;q=0.8' },
    redirect: 'follow',
  })
  if (!res.ok) throw new Error(`BGG respondeu ${res.status}`)
  const html = await res.text()
  for (const key of ['itemrep', 'imagepage', 'medium', 'original']) {
    const m = html.match(new RegExp(`"${key}"\\s*:\\s*"(https:\\\\?/\\\\?/cf\\.geekdo-images\\.com[^"]+)"`))
    if (m) return unescapeUrl(m[1])
  }
  const og = html.match(/property="og:image"\s+content="([^"]+)"/) || html.match(/content="([^"]+)"\s+property="og:image"/)
  if (og) return unescapeUrl(og[1])
  throw new Error('Non atopei a portada na páxina de BGG')
}

async function download(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'image/*' }, redirect: 'follow' })
  if (!res.ok) throw new Error(`A imaxe respondeu ${res.status}`)
  const type = (res.headers.get('content-type') || '').split(';')[0].trim()
  if (!type.startsWith('image/')) throw new Error('A ligazón non é unha imaxe (copia o enderezo da imaxe, non da páxina)')
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length > MAX_BYTES) throw new Error('Imaxe demasiado grande (máx. 6 MB)')
  return { buf, type }
}

module.exports = async function handler(req, res) {
  try {
    return await run(req, res)
  } catch (e) {
    return res.status(500).json({ error: 'Erro no servidor: ' + (e?.message || e) })
  }
}

async function run(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método non permitido' })
  const ctx = await requireAdmin(req, res)
  if (!ctx) return
  const { admin } = ctx

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  const { gameId, url } = body
  if (!gameId) return res.status(400).json({ error: 'Falta o xogo' })

  const { data: game, error: gErr } = await admin.from('games').select('id, bgg_id, name').eq('id', gameId).single()
  if (gErr || !game) return res.status(404).json({ error: 'Xogo non atopado' })

  try {
    let source = (url || '').trim()
    if (!source) {
      if (!game.bgg_id) return res.status(400).json({ error: 'Este xogo non ten ID de BGG' })
      source = await coverFromBgg(game.bgg_id)
    }
    if (!/^https?:\/\//i.test(source)) return res.status(400).json({ error: 'A ligazón ten que empezar por http' })

    const { buf, type } = await download(source)
    const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' }[type] || 'jpg'
    const path = `${game.bgg_id || game.id}/web-${Date.now()}.${ext}`
    const { error: upErr } = await admin.storage.from(BUCKET).upload(path, buf, {
      contentType: type, cacheControl: '31536000', upsert: false,
    })
    if (upErr) throw new Error(upErr.message)
    const publicUrl = admin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl

    const { error: updErr } = await admin.from('games').update({ images: [publicUrl] }).eq('id', game.id)
    if (updErr) throw new Error(updErr.message)
    return res.status(200).json({ url: publicUrl, sizeKb: Math.round(buf.length / 1024) })
  } catch (e) {
    return res.status(502).json({ error: e.message || 'Non se puido gardar a imaxe' })
  }
}
