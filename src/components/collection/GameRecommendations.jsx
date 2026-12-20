import { useEffect, useState } from 'react'
import { Star, Sparkles } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { GAME_LIST_COLUMNS } from '../../hooks/useGames'
import { useRatingStats } from '../../hooks/useGameRating'
import ImagePreview from '../shared/ImagePreview'
import { tx } from '../../i18n'

// «Se che gusta este…»: xogos do catálogo parecidos ao aberto.
// Sinais, de máis a menos forte:
//  1. mecánicas e categorías en común (mecánica pesa o dobre)
//  2. «a quen lle gusta este tamén lle gusta…» (notas ≥ 7 das mesmas persoas)
//  3. perfil parecido: complexidade, duración e número de xogadores
// A Media Xōgun empurra os ben valorados. Se o catálogo aínda non ten
// categorías/mecánicas, as recomendacións saen só dos sinais 2 e 3.
const MAX = 8
const LIKE = 7

function avgDuration(g) {
  const a = g.min_duration || g.max_duration, b = g.max_duration || g.min_duration
  return a && b ? (a + b) / 2 : null
}

// Familia: «Flip 7» e «Flip 7: With a Vengeance», «7 Wonders» e «7 Wonders Duel»
const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const familyOf = name => norm(name).split(/\s*[:(–—-]\s+|\s*[:(]/)[0].trim()
function sameFamily(a, b) {
  const fa = familyOf(a), fb = familyOf(b)
  if (fa.length < 4 || fb.length < 4) return false
  const na = norm(a), nb = norm(b)
  return na.startsWith(fb) || nb.startsWith(fa)
}
const isExpansion = name => /expansi[oó]n|expansao|expansion|\bpromo\b/i.test(norm(name))

function playersOverlap(a, b) {
  const lo = Math.max(a.min_players || 1, b.min_players || 1)
  const hi = Math.min(a.max_players || a.min_players || 99, b.max_players || b.min_players || 99)
  return hi >= lo
}

function score(base, g, rating, coLikes) {
  const family = sameFamily(base.name, g.name)
  // As expansións só se recomendan se son do mesmo xogo
  if (!family && isExpansion(g.name)) return null
  const sharedMech = (g.mechanic_ids || []).filter(id => (base.mechanic_ids || []).includes(id)).length
  const sharedCat = (g.category_ids || []).filter(id => (base.category_ids || []).includes(id)).length

  // Perfil: 0…3
  let profile = 0
  const cxKnown = base.complexity && g.complexity
  const cxDiff = cxKnown ? Math.abs(base.complexity - g.complexity) : null
  if (cxKnown) profile += Math.max(0, 1 - cxDiff / 0.75)
  const da = avgDuration(base), db = avgDuration(g)
  const durRatio = da && db ? Math.max(da, db) / Math.min(da, db) : null
  if (durRatio) profile += Math.max(0, 1 - (durRatio - 1) / 1)
  const overlap = playersOverlap(base, g)
  if (overlap) profile += 1
  const similarProfile = cxKnown && cxDiff <= 0.5 && durRatio && durRatio <= 1.5 && overlap

  if (!family && !sharedMech && sharedCat < 2 && !coLikes && !similarProfile) return null

  let s = (family ? 4 : 0) + sharedMech * 2 + sharedCat + coLikes * 1.5 + profile
  if (rating?.count >= 2) s += (rating.avg - 6) * 0.4
  return { s, family, sharedMech, sharedCat, coLikes }
}

function reason(r) {
  if (r.family) return tx("Da mesma familia")
  if (r.sharedMech || r.sharedCat) {
    const parts = []
    if (r.sharedMech) parts.push(r.sharedMech === 1 ? tx("1 mecánica") : tx("{0} mecánicas", r.sharedMech))
    if (r.sharedCat) parts.push(r.sharedCat === 1 ? tx("1 categoría") : tx("{0} categorías", r.sharedCat))
    return tx("{0} en común", parts.join(' + '))
  }
  if (r.coLikes) return tx("Gústalle a quen lle gusta este")
  return tx("Peso e duración parecidos")
}

async function loadCandidates(game) {
  const cats = game.category_ids || []
  const mechs = game.mechanic_ids || []
  const q = () => supabase.from('games').select(GAME_LIST_COLUMNS).eq('approved', true).neq('id', game.id)

  // Quen lle deu ≥ 7 a este xogo, e que outros xogos lle gustan
  const coLikes = {}
  const { data: fans } = await supabase.from('game_ratings').select('user_id').eq('game_id', game.id).gte('rating', LIKE)
  const fanIds = (fans || []).map(f => f.user_id)
  if (fanIds.length) {
    const { data: liked } = await supabase.from('game_ratings').select('game_id').in('user_id', fanIds).gte('rating', LIKE).neq('game_id', game.id)
    for (const r of liked || []) coLikes[r.game_id] = (coLikes[r.game_id] || 0) + 1
  }

  const cx = Number(game.complexity)
  const empty = Promise.resolve({ data: [] })
  const fam = familyOf(game.name).replace(/[%_,()]/g, '')
  const [a, b, c, d, e] = await Promise.all([
    mechs.length ? q().overlaps('mechanic_ids', mechs) : empty,
    cats.length ? q().overlaps('category_ids', cats) : empty,
    cx ? q().gte('complexity', cx - 0.5).lte('complexity', cx + 0.5) : empty,
    Object.keys(coLikes).length ? q().in('id', Object.keys(coLikes)) : empty,
    fam.length >= 4 ? q().ilike('name', `${fam}%`).limit(20) : empty,
  ])
  const byId = new Map()
  for (const g of [...(a.data || []), ...(b.data || []), ...(c.data || []), ...(d.data || []), ...(e.data || [])]) byId.set(g.id, g)
  return { games: [...byId.values()], coLikes }
}

export default function GameRecommendations({ game, isMine, onOpen }) {
  const ratings = useRatingStats()
  const [data, setData] = useState(null)

  useEffect(() => {
    let alive = true
    loadCandidates(game).then(r => { if (alive) setData(r) }).catch(() => { if (alive) setData({ games: [], coLikes: {} }) })
    return () => { alive = false }
  }, [game.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!data || data.games.length === 0 || !onOpen) return null

  const list = data.games
    .map(g => ({ g, r: score(game, g, ratings[g.id], data.coLikes[g.id] || 0) }))
    .filter(x => x.r)
    .sort((x, y) => y.r.s - x.r.s || x.g.name.localeCompare(y.g.name))
    .slice(0, MAX)

  if (list.length === 0) return null

  return (
    <section className="mt-6" aria-labelledby="recs-title">
      <h3 id="recs-title" className="label mb-2 flex items-center gap-1.5">
        <Sparkles size={13} className="text-xogun-accent" /> {tx("Se che gusta este…")}
      </h3>
      <div className="flex gap-3 overflow-x-auto snap-x pb-2 -mx-4 px-4 md:mx-0 md:px-0">
        {list.map(({ g, r }) => {
          const rating = ratings[g.id]
          const mine = isMine?.(g.id)
          return (
            <button key={g.id} onClick={() => onOpen(g)}
              className="snap-start flex-shrink-0 w-28 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-xogun-accent rounded-xl"
              aria-label={`${g.name} · ${reason(r)}`}>
              <div className="relative w-28 h-28 rounded-xl overflow-hidden bg-xogun-surface border border-xogun-border group-hover:border-xogun-accent transition-colors">
                {g.images?.[0]
                  ? <ImagePreview src={g.images[0]} alt="" fill fallbackIcon="🎲" />
                  : <div className="w-full h-full flex items-center justify-center text-3xl">🎲</div>}
                {rating?.count > 0 && (
                  <span className="absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded-full bg-black/70 text-xogun-accent text-[10px] px-1.5 py-0.5">
                    <Star size={9} fill="currentColor" />{rating.avg.toFixed(1)}
                  </span>
                )}
                {mine && (
                  <span className="absolute top-1 right-1 rounded-full bg-black/70 text-white text-[10px] px-1.5 py-0.5">{tx("Teño")}</span>
                )}
              </div>
              <p className="text-xs text-xogun-text mt-1.5 leading-tight line-clamp-2">{g.name}</p>
              <p className="text-[10px] text-xogun-muted mt-0.5 leading-tight">{reason(r)}</p>
            </button>
          )
        })}
      </div>
    </section>
  )
}
