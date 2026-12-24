import { useEffect, useMemo, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { fetchPlayWishes } from '../../hooks/usePlayWishes'
import { tx, locale } from '../../i18n'

const SHOWN = 6

const personKey = p => (p.profiles?.display_name || p.guest_name || '').trim().toLowerCase()

/**
 * Plan 33.2 · «Aínda sen estrear entre nós» (páxina do grupo): xogos que algún membro ten
 * como «Teño» (non expansións) e dos que non hai ningunha partida rematada visible con
 * 2+ membros do grupo (mesma regra ca a Clasificación: conta no grupo ou nome igual ao
 * dun membro, porque o Marcador garda nomes). Só se ven as partidas que a RLS deixa ver
 * (as miñas e aquelas nas que xoguei). Primeiro os que máis membros queren xogar
 * («Quero xogar»), despois os que teñen máis donos e o nome. Sen ningún non sae.
 */
export default function GroupUnplayed({ members, entries, nameOf, onOpenGame }) {
  const [matches, setMatches] = useState(null)
  const [wishes, setWishes] = useState({})
  const [all, setAll] = useState(false)
  const memberKey = members.map(m => m.id).sort().join(',')

  useEffect(() => {
    let cancel = false
    supabase.from('matches')
      .select('game_id, match_players(user_id, guest_name, profiles(display_name))')
      .eq('status', 'finished')
      .not('game_id', 'is', null)
      .then(({ data, error }) => { if (!cancel) setMatches(error ? [] : data || []) })
    return () => { cancel = true }
  }, [])

  useEffect(() => {
    let cancel = false
    if (!memberKey) return
    fetchPlayWishes(memberKey.split(',')).then(w => { if (!cancel) setWishes(w) })
    return () => { cancel = true }
  }, [memberKey])

  const playedTogether = useMemo(() => {
    const ids = new Set(members.map(m => m.id))
    const names = new Set(members.map(m => (m.display_name || '').trim().toLowerCase()).filter(Boolean))
    const isMember = p => (p.user_id && ids.has(p.user_id)) || names.has(personKey(p))
    const set = new Set()
    for (const m of matches || []) if ((m.match_players || []).filter(isMember).length >= 2) set.add(m.game_id)
    return set
  }, [matches, members])

  const list = useMemo(() => {
    if (!matches) return []
    const map = {}
    for (const e of entries) {
      if (e.status !== 'owned' || e.games.base_game_id) continue
      if (playedTogether.has(e.games.id)) continue
      const it = (map[e.games.id] ||= { game: e.games, owners: [] })
      if (!it.owners.includes(e.user_id)) it.owners.push(e.user_id)
    }
    return Object.values(map)
      .map(it => ({ ...it, wanted: (wishes[it.game.id] || []).filter(id => members.some(m => m.id === id)) }))
      .sort((a, b) => b.wanted.length - a.wanted.length || b.owners.length - a.owners.length
        || a.game.name.localeCompare(b.game.name, locale))
  }, [entries, playedTogether, wishes, matches, members])

  if (!list.length) return null
  const shown = all ? list : list.slice(0, SHOWN + (list.length === SHOWN + 1 ? 1 : 0))

  return (
    <section className="space-y-2" aria-labelledby="group-unplayed">
      <h2 id="group-unplayed" className="font-display text-lg text-xogun-accent flex items-center gap-2">
        <Sparkles size={16} aria-hidden="true" /> {tx("Aínda sen estrear entre nós")}
        <span className="text-xs text-xogun-muted font-sans">({list.length})</span>
      </h2>
      <p className="text-xs text-xogun-muted">
        {tx("Xogos que ten alguén do grupo e que aínda non xogastes xuntos (segundo as partidas gardadas).")}
      </p>
      <ul className="card p-2 divide-y divide-xogun-border">
        {shown.map(it => {
          const owners = it.owners.map(nameOf)
          const players = it.game.min_players && it.game.max_players
            ? (it.game.min_players === it.game.max_players ? `${it.game.min_players}` : `${it.game.min_players}–${it.game.max_players}`)
            : null
          return (
            <li key={it.game.id}>
              <button onClick={() => onOpenGame?.(it.game)}
                className="w-full flex items-center gap-3 text-left p-2 rounded-lg hover:bg-xogun-surface">
                <span className="w-10 h-10 rounded-md overflow-hidden bg-xogun-surface border border-xogun-border flex-shrink-0 flex items-center justify-center">
                  {it.game.images?.[0]
                    ? <img src={it.game.images[0]} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
                    : <span aria-hidden="true">🎲</span>}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm truncate">{it.game.name}</span>
                  <span className="block text-[11px] text-xogun-muted truncate">
                    {owners.length === 1 ? tx("Téno: {0}", owners[0]) : tx("Téñeno: {0}", owners.join(', '))}
                    {players && ` · ${tx("{0} xog.", players)}`}
                  </span>
                  {it.wanted.length > 0 && (
                    <span className="block text-[11px] text-xogun-accent truncate">
                      🎯 {tx("Queren xogalo: {0}", it.wanted.map(nameOf).join(', '))}
                    </span>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {list.length > SHOWN + 1 && (
        <button onClick={() => setAll(v => !v)} className="btn-ghost text-xs">
          {all ? tx("Ver menos") : tx("Ver máis ({0})", list.length - SHOWN)}
        </button>
      )}
    </section>
  )
}
