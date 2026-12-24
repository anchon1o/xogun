import { useEffect, useMemo, useState } from 'react'
import { Gift } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { GAME_LIST_COLUMNS } from '../../hooks/useGames'
import { useMyPlayWishes } from '../../hooks/usePlayWishes'
import { tx } from '../../i18n'

export const NEW_DAYS = 21 // «novo» = entrou na colección nas últimas 3 semanas
const MAX = 12

function agoDays(date) {
  const d = Math.floor((Date.now() - new Date(date).getTime()) / 86400000)
  if (d <= 0) return tx("hoxe")
  if (d === 1) return tx("onte")
  if (d < 14) return tx("hai {0} días", d)
  return tx("hai {0} semanas", Math.floor(d / 7))
}

/**
 * Plan 33.1 · «Novo entre os teus» (Inicio): xogos que as amizades aceptadas e os
 * compañeiros de grupo engadiron como «Teño»/favorito nas últimas 3 semanas
 * (`user_games.created_at`; un xogo que pasa de «Quero ter» a «Teño» conserva a data
 * de cando se engadiu, así que non conta como novo). A RLS de `user_games` xa só deixa
 * ver o que cada persoa comparte. Os que xa tes van marcados; os da túa lista
 * «Quero xogar», primeiro. Sen nada novo non sae.
 */
export default function NewInCircle({ userId, groups, collection, onOpen }) {
  const [rows, setRows] = useState(null)
  const [friendIds, setFriendIds] = useState(null)
  const { wishedIds } = useMyPlayWishes(userId)

  // Amizades aceptadas
  useEffect(() => {
    let cancel = false
    supabase.from('friendships').select('requester, addressee, status')
      .or(`requester.eq.${userId},addressee.eq.${userId}`)
      .then(({ data, error }) => {
        if (cancel) return
        setFriendIds(error ? [] : (data || []).filter(f => f.status === 'accepted')
          .map(f => (f.requester === userId ? f.addressee : f.requester)))
      })
    return () => { cancel = true }
  }, [userId])

  const key = useMemo(() => {
    if (!friendIds) return null
    const ids = new Set(friendIds)
    for (const g of groups || []) for (const m of g.members || []) ids.add(m.id)
    ids.delete(userId)
    return [...ids].sort().join(',')
  }, [friendIds, groups, userId])

  useEffect(() => {
    if (key === null) return
    if (!key) { setRows([]); return }
    let cancel = false
    const since = new Date(Date.now() - NEW_DAYS * 86400000).toISOString()
    supabase.from('user_games')
      .select(`user_id, created_at, games(${GAME_LIST_COLUMNS}), profiles(id, display_name)`)
      .in('user_id', key.split(','))
      .in('status', ['owned', 'favorite'])
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(150)
      .then(({ data, error }) => { if (!cancel) setRows(error ? [] : (data || []).filter(r => r.games && r.games.approved !== false)) })
    return () => { cancel = true }
  }, [key])

  const mine = useMemo(() => new Set((collection || [])
    .filter(x => ['owned', 'favorite'].includes(x.status)).map(x => x.game_id)), [collection])

  const list = useMemo(() => {
    if (!rows?.length) return []
    const map = new Map()
    for (const r of rows) {
      const it = map.get(r.games.id) || { game: r.games, people: [], last: r.created_at }
      const name = r.profiles?.display_name || tx("Alguén")
      if (!it.people.includes(name)) it.people.push(name)
      if (r.created_at > it.last) it.last = r.created_at
      map.set(r.games.id, it)
    }
    return [...map.values()]
      .sort((a, b) => (wishedIds.has(b.game.id) ? 1 : 0) - (wishedIds.has(a.game.id) ? 1 : 0)
        || b.last.localeCompare(a.last))
      .slice(0, MAX)
  }, [rows, wishedIds])

  if (!list.length) return null

  return (
    <section aria-labelledby="new-in-circle">
      <h2 id="new-in-circle" className="text-sm font-medium mb-1 flex items-center gap-2">
        <Gift size={14} className="text-xogun-accent" aria-hidden="true" /> {tx("Novo entre os teus")}
      </h2>
      <p className="text-[11px] text-xogun-muted mb-2">{tx("Xogos que entraron nas coleccións das túas amizades e grupos nas últimas 3 semanas.")}</p>
      <ul className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 snap-x">
        {list.map(it => {
          const have = mine.has(it.game.id)
          const wished = wishedIds.has(it.game.id)
          return (
            <li key={it.game.id} className="flex-shrink-0 w-[118px] snap-start">
              <button type="button" onClick={() => onOpen?.(it.game)}
                className="card w-full p-2 text-left hover:border-xogun-accent transition-colors">
                <span className="block aspect-square rounded-md overflow-hidden bg-xogun-surface border border-xogun-border mb-1.5 relative">
                  {it.game.images?.[0]
                    ? <img src={it.game.images[0]} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
                    : <span className="w-full h-full flex items-center justify-center text-2xl" aria-hidden="true">🎲</span>}
                  {wished && <span className="absolute top-1 left-1 text-xs bg-xogun-bg/80 rounded px-1" title={tx("Está na túa lista «Quero xogar»")}>🎯</span>}
                </span>
                <span className="block text-xs font-medium truncate">{it.game.name}</span>
                <span className="block text-[10px] text-xogun-muted truncate">
                  {it.people.length > 2 ? tx("{0} e {1} máis", it.people[0], it.people.length - 1) : it.people.join(', ')}
                </span>
                <span className="block text-[10px] text-xogun-muted truncate">
                  {have ? <span className="text-xogun-accent">{tx("✓ Ti tamén o tes")}</span> : agoDays(it.last)}
                </span>
                {wished && <span className="sr-only">{tx("Está na túa lista «Quero xogar»")}</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
