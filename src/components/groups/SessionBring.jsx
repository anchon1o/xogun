import { useState, useEffect, useCallback } from 'react'
import { Package, Check, AlertTriangle, BookOpen, Loader2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../contexts/ToastContext'
import { tx } from '../../i18n'
import { fetchPlayedBy } from '../../lib/explainers'
import { fetchGuideIds } from '../../lib/missingGuides'
import { useExplainerLauncher } from '../collection/useExplainerLauncher'

// Quen leva cada xogo á quedada (Plan 17.2, táboa `session_bring`, sql/cousas-19).
// Autónomo: só precisa o id da sesión planificada (matches). Le a sesión, os convidados,
// as marcas «Eu levo este» e quen ten cada xogo na colección (só «Teño», respectando a
// visibilidade). Se a táboa non existe ou a sesión non ten xogos do catálogo, non se amosa.
// `games` (opcional): [{ id, name }] cando o pai xa os sabe (proposta pechada do grupo).
export default function SessionBring({ matchId, userId, games: givenGames = null }) {
  const toast = useToast()
  const [state, setState] = useState(null) // { games, people: {id: name}, canMark, going: Set }
  const [rows, setRows] = useState([])      // [{ game_id, user_id }]
  const [owners, setOwners] = useState({})  // { game_id: [user_id] }
  const [played, setPlayed] = useState(null)  // Plan 38.1: { game_id: [user_id] } quen dos que van xa o xogou
  const [busy, setBusy] = useState(null)
  const [guideIds, setGuideIds] = useState(() => new Set()) // Plan 41.2: xogos con explicación «Como se xoga»
  const { open: openGuide, opening, player } = useExplainerLauncher({
    onFallback: () => toast.info(tx("Este xogo aínda non ten explicación")),
  })
  const givenKey = givenGames ? givenGames.map(g => g.id).join(',') : ''

  const loadRows = useCallback(async () => {
    const { data, error } = await supabase.from('session_bring').select('game_id, user_id').eq('match_id', matchId)
    if (error) return false
    setRows(data || [])
    return true
  }, [matchId])

  useEffect(() => {
    if (!matchId || !userId) return
    let alive = true
    ;(async () => {
      try {
        if (!(await loadRows())) { if (alive) setState(null); return }
        const [{ data: match }, { data: invites }] = await Promise.all([
          supabase.from('matches').select('id, created_by, game_id, game_name, games(id, name)').eq('id', matchId).maybeSingle(),
          supabase.from('session_invites').select('user_id, rsvp, profiles(display_name)').eq('match_id', matchId),
        ])
        if (!match) { if (alive) setState(null); return }

        let games = givenGames
        if (!games) {
          if (match.game_id) games = [{ id: match.game_id, name: match.games?.name || match.game_name || '' }]
          else if (match.game_name) {
            // Quedada con varios xogos («A · B»): búscanse no catálogo polo nome exacto
            const parts = match.game_name.split(' · ').map(x => x.trim()).filter(Boolean)
            const { data } = await supabase.from('games').select('id, name').in('name', parts)
            games = parts.map(n => (data || []).find(g => g.name === n)).filter(Boolean)
          } else games = []
        }
        if (!games.length) { if (alive) setState(null); return }

        const { data: creator } = await supabase.from('profiles').select('id, display_name').eq('id', match.created_by).maybeSingle()
        const people = { [match.created_by]: creator?.display_name || tx("Alguén") }
        const going = new Set([match.created_by])
        for (const i of invites || []) {
          people[i.user_id] = i.profiles?.display_name || tx("Usuario")
          if (i.rsvp !== 'not_going') going.add(i.user_id)
        }
        const myInvite = (invites || []).find(i => i.user_id === userId)
        const canMark = match.created_by === userId || (!!myInvite && myInvite.rsvp !== 'not_going')

        // Quen o ten (só as persoas da quedada que non dixeron «Non vou»)
        const ids = [...going]
        const { data: owned } = await supabase.from('user_games').select('user_id, game_id')
          .eq('status', 'owned').in('user_id', ids).in('game_id', games.map(g => g.id))
        const byGame = {}
        for (const r of owned || []) (byGame[r.game_id] ||= []).push(r.user_id)

        if (alive) { setOwners(byGame); setState({ games, people, canMark }) }
        fetchGuideIds(games.map(g => g.id)).then(set => { if (alive && set) setGuideIds(set) }, () => {})
        const playedBy = await fetchPlayedBy(games.map(g => g.id), ids.map(id => ({ id, name: people[id] })))
        if (alive) setPlayed(playedBy)
      } catch {
        if (alive) setState(null)
      }
    })()
    return () => { alive = false }
  }, [matchId, userId, givenKey, loadRows]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!state) return null
  const { games, people, canMark } = state
  const nameOf = id => id === userId ? tx("ti") : (people[id] || tx("Alguén"))

  async function toggle(gameId) {
    if (busy) return
    const mine = rows.some(r => r.game_id === gameId && r.user_id === userId)
    setBusy(gameId)
    // Cambio ao momento; se falla, vólvese atrás
    setRows(prev => mine ? prev.filter(r => !(r.game_id === gameId && r.user_id === userId)) : [...prev, { game_id: gameId, user_id: userId }])
    const { error } = mine
      ? await supabase.from('session_bring').delete().eq('match_id', matchId).eq('game_id', gameId).eq('user_id', userId)
      : await supabase.from('session_bring').insert({ match_id: matchId, game_id: gameId, user_id: userId })
    if (error && error.code !== '23505') {
      toast.error(tx("Non se puido gardar — téntao de novo"))
      await loadRows()
    }
    setBusy(null)
  }

  const nobody = games.filter(g => !rows.some(r => r.game_id === g.id))

  return (
    <div className="rounded-lg border border-xogun-border bg-xogun-surface/40 px-3 py-2 space-y-1.5">
      <p className="text-xs font-medium flex items-center gap-1.5">
        <Package size={13} className="text-xogun-accent" aria-hidden="true" /> {tx("Quen leva os xogos")}
      </p>
      <ul className="space-y-1">
        {games.map(g => {
          const bringers = rows.filter(r => r.game_id === g.id).map(r => r.user_id)
          const mine = bringers.includes(userId)
          const ownerNames = (owners[g.id] || []).filter(id => !bringers.includes(id)).map(nameOf)
          return (
            <li key={g.id} className="flex items-center gap-2 min-w-0">
              <span className="flex-1 min-w-0">
                <span className="text-sm flex items-center gap-1.5 min-w-0">
                  <span className="truncate">{g.name}</span>
                  {guideIds.has(g.id) && (
                    <button type="button" onClick={() => openGuide({ id: g.id, name: g.name })} disabled={!!opening}
                      aria-label={tx("Como se xoga {0}", g.name)}
                      className="flex items-center gap-0.5 text-[11px] text-xogun-accent px-1.5 -my-1 min-h-[28px] rounded hover:bg-xogun-accent/10 flex-shrink-0">
                      {opening === g.id ? <Loader2 size={11} className="animate-spin" aria-hidden="true" /> : <BookOpen size={11} aria-hidden="true" />}
                      {tx("Como se xoga")}
                    </button>
                  )}
                </span>
                <span className="text-[11px] block">
                  {bringers.length > 0
                    ? <span className={bringers.length > 1 ? 'text-xogun-red' : 'text-xogun-accent'}>
                        {bringers.length > 1 && <AlertTriangle size={10} className="inline mr-0.5 -mt-0.5" aria-hidden="true" />}
                        {bringers.length > 1 ? tx("Lévano varios: {0}", bringers.map(nameOf).join(', ')) : tx("Lévao: {0}", bringers.map(nameOf).join(', '))}
                      </span>
                    : <span className="text-xogun-muted">{tx("Ninguén o leva aínda")}</span>}
                  {ownerNames.length > 0 && <span className="text-xogun-muted"> · {tx("Téñeno: {0}", ownerNames.join(', '))}</span>}
                </span>
                {played && <span className="text-[11px] block">
                  {(played[g.id] || []).length > 0
                    ? <span className="text-xogun-text/80">🗣️ {tx("Pode explicalo: {0}", played[g.id].map(nameOf).join(', '))}</span>
                    : <span className="text-xogun-muted">🗣️ {guideIds.has(g.id) ? tx("Ninguén o xogou aínda: lede «Como se xoga» antes") : tx("Ninguén o xogou aínda")}</span>}
                </span>}
              </span>
              {canMark && (
                <button type="button" onClick={() => toggle(g.id)} disabled={busy === g.id} aria-pressed={mine}
                  aria-label={mine ? tx("Xa non levo {0}", g.name) : tx("Eu levo {0}", g.name)}
                  className={`flex items-center gap-1 text-xs px-2.5 min-h-[36px] rounded-lg border flex-shrink-0 transition-colors ${mine ? 'border-xogun-accent bg-xogun-accent/20 text-xogun-text' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent/50'}`}>
                  {mine ? <><Check size={12} className="text-xogun-accent" aria-hidden="true" /> {tx("Lévoo eu")}</> : tx("Eu levo este")}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {games.length > 1 && (
        <p className="text-[11px] text-xogun-muted" role="status">
          {nobody.length === 0 ? tx("Todos os xogos teñen quen os leve")
            : nobody.length === 1 ? tx("Falta quen leve 1 xogo") : tx("Falta quen leve {0} xogos", nobody.length)}
        </p>
      )}
      {player}
    </div>
  )
}
