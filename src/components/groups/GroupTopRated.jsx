import { useEffect, useMemo, useState } from 'react'
import { Star } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { tx, locale } from '../../i18n'

const SHOWN = 5
const MAX = 15

function fmt(n) {
  return (Math.round(n * 10) / 10).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

/**
 * Plan 23.2 · «Os favoritos do grupo» (páxina do grupo): os xogos con mellor media entre
 * as notas (game_ratings) dos membros. Con 3+ persoas no grupo, só xogos con 2+ notas
 * do grupo (unha soa nota non di moito); se non hai ningún, vale 1. Cada xogo leva quen
 * o valorou e quen do grupo o ten («Teño»). Sen notas non sae.
 */
export default function GroupTopRated({ memberIds, nameOf, ownersByGame, onOpenGame }) {
  const [rows, setRows] = useState(null)
  const [all, setAll] = useState(false)
  const key = [...memberIds].sort().join(',')

  useEffect(() => {
    let cancel = false
    if (!key) { setRows([]); return }
    supabase.from('game_ratings')
      .select('game_id, user_id, rating, games(id, name, images, min_players, max_players)')
      .in('user_id', key.split(','))
      .then(({ data, error }) => { if (!cancel) setRows(error ? [] : (data || []).filter(r => r.games)) })
    return () => { cancel = true }
  }, [key])

  const list = useMemo(() => {
    if (!rows?.length) return []
    const map = {}
    for (const r of rows) {
      const it = (map[r.game_id] ||= { game: r.games, ratings: [] })
      it.ratings.push({ user_id: r.user_id, rating: Number(r.rating) })
    }
    let items = Object.values(map).map(it => ({
      ...it,
      avg: it.ratings.reduce((a, r) => a + r.rating, 0) / it.ratings.length,
    }))
    const minVotes = memberIds.length >= 3 && items.some(it => it.ratings.length >= 2) ? 2 : 1
    items = items.filter(it => it.ratings.length >= minVotes)
    items.sort((a, b) => b.avg - a.avg || b.ratings.length - a.ratings.length
      || a.game.name.localeCompare(b.game.name, locale))
    return items.slice(0, MAX)
  }, [rows, memberIds.length])

  if (!list.length) return null
  const shown = all ? list : list.slice(0, SHOWN + (list.length === SHOWN + 1 ? 1 : 0))
  const multi = list.some(it => it.ratings.length >= 2)

  return (
    <section className="space-y-2" aria-labelledby="group-top-rated">
      <h2 id="group-top-rated" className="font-display text-lg text-xogun-accent flex items-center gap-2">
        <Star size={16} aria-hidden="true" /> {tx("Os favoritos do grupo")}
      </h2>
      <p className="text-xs text-xogun-muted">
        {multi && memberIds.length >= 3
          ? tx("Os xogos con mellor nota media entre vós (polo menos 2 notas).")
          : tx("Os xogos con mellor nota media entre vós.")}
      </p>
      <ol className="card p-2 divide-y divide-xogun-border">
        {shown.map((it, i) => {
          const owners = (ownersByGame[it.game.id] || []).map(nameOf)
          const raters = [...it.ratings].sort((a, b) => b.rating - a.rating)
          return (
            <li key={it.game.id}>
              <button onClick={() => onOpenGame?.(it.game)}
                className="w-full flex items-center gap-3 text-left p-2 rounded-lg hover:bg-xogun-surface">
                <span className={`w-5 text-center font-display text-sm ${i < 3 ? 'text-xogun-accent' : 'text-xogun-muted'}`} aria-hidden="true">{i + 1}</span>
                <span className="w-10 h-10 rounded-md overflow-hidden bg-xogun-surface border border-xogun-border flex-shrink-0 flex items-center justify-center">
                  {it.game.images?.[0]
                    ? <img src={it.game.images[0]} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
                    : <span aria-hidden="true">🎲</span>}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm truncate">{it.game.name}</span>
                  <span className="block text-[11px] text-xogun-muted truncate">
                    {raters.slice(0, 3).map(r => `${nameOf(r.user_id)} ${r.rating}`).join(' · ')}
                    {raters.length > 3 && ` · +${raters.length - 3}`}
                  </span>
                  <span className={`block text-[11px] truncate ${owners.length ? 'text-xogun-text' : 'text-xogun-muted'}`}>
                    {owners.length === 1 ? tx("✓ Teno: {0}", owners[0]) : owners.length ? tx("✓ Téñeno: {0}", owners.join(', ')) : tx("Ninguén do grupo o ten")}
                  </span>
                </span>
                <span className="text-right flex-shrink-0">
                  <span className="block font-display text-lg text-xogun-accent leading-tight">★ {fmt(it.avg)}</span>
                  <span className="block text-[10px] text-xogun-muted">
                    {it.ratings.length === 1 ? tx("1 nota") : tx("{0} notas", it.ratings.length)}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      {list.length > SHOWN + 1 && (
        <button onClick={() => setAll(v => !v)} className="btn-ghost text-xs">
          {all ? tx("Ver menos") : tx("Ver máis ({0})", list.length - SHOWN)}
        </button>
      )}
    </section>
  )
}
