import { useEffect, useMemo, useState } from 'react'
import { Star, X, Check } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { rateGame } from '../../hooks/useGameRating'
import { useToast } from '../../contexts/ToastContext'
import { tx } from '../../i18n'

export const RATE_DAYS = 45 // partidas dos últimos N días no Inicio
const SHOWN = 3
const SKIP_KEY = 'xogun.rateSkip'

function readSkip() {
  try { return JSON.parse(localStorage.getItem(SKIP_KEY) || '[]') } catch { return [] }
}
function addSkip(gameId) {
  try { localStorage.setItem(SKIP_KEY, JSON.stringify([gameId, ...readSkip().filter(x => x !== gameId)].slice(0, 300))) } catch {}
}

// Fila de 10 botóns (1–10), grandes de abondo para o dedo
export function NumberScale({ value, onPick, disabled, label }) {
  return (
    <div className="grid grid-cols-10 gap-1" role="group" aria-label={label}>
      {Array.from({ length: 10 }, (_, i) => i + 1).map(v => (
        <button key={v} type="button" disabled={disabled} onClick={() => onPick(v)}
          aria-label={tx("{0} de 10", v)} aria-pressed={value === v}
          className={`h-9 rounded-lg text-sm font-medium border transition-colors disabled:opacity-50 ${value === v
            ? 'bg-xogun-accent text-xogun-bg border-xogun-accent'
            : 'bg-xogun-surface border-xogun-border hover:border-xogun-accent'}`}>
          {v}
        </button>
      ))}
    </div>
  )
}

/**
 * Marcador (22.1): despois de gardar a partida, pide a nota do xogo se aínda non a deches.
 * `rated` (número) = xa se valorou desde aquí; `onDone(valor | 'skip')` gárdao no aviso.
 */
export function RateAfterMatch({ userId, gameId, gameName, rated, onDone }) {
  const toast = useToast()
  const [mine, setMine] = useState(undefined) // undefined = cargando; null = sen nota
  const [busy, setBusy] = useState(false)
  const online = typeof navigator === 'undefined' || navigator.onLine !== false

  useEffect(() => {
    if (!userId || !gameId || rated || !online) return
    let cancel = false
    supabase.from('game_ratings').select('rating').eq('user_id', userId).eq('game_id', gameId).maybeSingle()
      .then(({ data, error }) => { if (!cancel) setMine(error ? 'error' : (data?.rating ?? null)) })
    return () => { cancel = true }
  }, [userId, gameId, rated, online])

  if (!gameId || !userId) return null
  if (rated) {
    return (
      <p className="text-xs mt-2 flex items-center gap-1.5 text-xogun-accent">
        <Check size={12} aria-hidden="true" /> {tx("A túa nota para {0}: {1}/10", gameName || '', rated)}
      </p>
    )
  }
  if (!online || mine !== null) return null

  async function pick(v) {
    setBusy(true)
    const { error } = await rateGame(userId, gameId, v)
    setBusy(false)
    if (error) return toast.error(tx("Non se puido gardar a nota"))
    onDone?.(v)
  }

  return (
    <div className="mt-2.5 pt-2.5 border-t border-xogun-accent/20">
      <div className="flex items-center gap-2 mb-1.5">
        <Star size={13} className="text-xogun-accent flex-shrink-0" aria-hidden="true" />
        <p className="text-xs flex-1 min-w-0">{tx("Que nota lle das a {0}?", gameName || tx("este xogo"))}</p>
        <button type="button" onClick={() => onDone?.('skip')} className="text-[11px] text-xogun-muted hover:text-xogun-text py-1 -my-1">
          {tx("Agora non")}
        </button>
      </div>
      <NumberScale onPick={pick} disabled={busy} label={tx("Nota de {0}", gameName || '')} />
      <p className="text-xogun-muted text-[11px] mt-1">{tx("Suma á Media Xōgun. Podes cambiala na ficha.")}</p>
    </div>
  )
}

function daysAgo(date) {
  const d = Math.floor((Date.now() - new Date(date).getTime()) / 86400000)
  if (d <= 0) return tx("hoxe")
  if (d === 1) return tx("onte")
  return tx("hai {0} días", d)
}

/**
 * Inicio (22.2): «Valora o que xogaches»: xogos das túas partidas rematadas dos últimos
 * 45 días (creadas por ti ou nas que xogaches) aos que aínda non deches nota.
 * «Agora non» escóndeo neste móbil.
 */
export default function RatePlayedGames({ userId, onOpen }) {
  const toast = useToast()
  const [items, setItems] = useState(null)
  const [skip, setSkip] = useState(readSkip)
  const [busy, setBusy] = useState(null)
  const [done, setDone] = useState({}) // game_id → nota posta agora

  useEffect(() => {
    if (!userId) return
    let cancel = false
    ;(async () => {
      const since = new Date(Date.now() - RATE_DAYS * 86400000).toISOString()
      const { data: mp } = await supabase.from('match_players').select('match_id').eq('user_id', userId)
      const played = [...new Set((mp || []).map(r => r.match_id))].slice(0, 300)
      let q = supabase.from('matches')
        .select('game_id, finished_at, started_at, created_at, games(id, name, images)')
        .eq('status', 'finished').not('game_id', 'is', null).gte('created_at', since)
        .order('created_at', { ascending: false }).limit(200)
      q = played.length ? q.or(`created_by.eq.${userId},id.in.(${played.join(',')})`) : q.eq('created_by', userId)
      const { data: matches, error } = await q
      if (cancel || error) return
      const byGame = new Map()
      for (const m of matches || []) {
        if (!m.games) continue
        const d = m.finished_at || m.started_at || m.created_at
        const prev = byGame.get(m.game_id)
        if (!prev || d > prev.date) byGame.set(m.game_id, { game: m.games, date: d })
      }
      const ids = [...byGame.keys()]
      if (!ids.length) { setItems([]); return }
      const { data: rated, error: rErr } = await supabase.from('game_ratings').select('game_id').eq('user_id', userId).in('game_id', ids)
      if (cancel || rErr) return
      const has = new Set((rated || []).map(r => r.game_id))
      setItems(ids.filter(id => !has.has(id)).map(id => byGame.get(id)).sort((a, b) => b.date.localeCompare(a.date)))
    })()
    return () => { cancel = true }
  }, [userId])

  const list = useMemo(() => (items || []).filter(x => !skip.includes(x.game.id)), [items, skip])
  const pending = list.filter(x => !done[x.game.id])
  if (!pending.length) return null
  const firstPending = pending.slice(0, SHOWN)
  const shown = list.filter(x => done[x.game.id] || firstPending.includes(x))

  async function pick(game, v) {
    setBusy(game.id)
    const { error } = await rateGame(userId, game.id, v)
    setBusy(null)
    if (error) return toast.error(tx("Non se puido gardar a nota"))
    setDone(d => ({ ...d, [game.id]: v }))
  }
  function later(game) {
    addSkip(game.id)
    setSkip(readSkip())
  }

  return (
    <section className="card p-4">
      <h2 className="text-sm font-medium flex items-center gap-2 mb-1">
        <Star size={14} className="text-xogun-accent" aria-hidden="true" /> {tx("Valora o que xogaches")}
      </h2>
      <p className="text-xs text-xogun-muted mb-3">
        {pending.length === 1
          ? tx("1 xogo das túas últimas partidas aínda non ten a túa nota.")
          : tx("{0} xogos das túas últimas partidas aínda non teñen a túa nota.", pending.length)}
      </p>
      <ul className="space-y-3">
        {shown.map(({ game, date }) => (
          <li key={game.id}>
            <div className="flex items-center gap-2.5 mb-1.5">
              <button type="button" onClick={() => onOpen?.(game)} className="flex items-center gap-2.5 flex-1 min-w-0 text-left group">
                <span className="w-9 h-9 rounded-md overflow-hidden bg-xogun-surface border border-xogun-border flex-shrink-0 group-hover:border-xogun-accent">
                  {game.images?.[0]
                    ? <img src={game.images[0]} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
                    : <span className="w-full h-full flex items-center justify-center text-base" aria-hidden="true">🎲</span>}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm truncate">{game.name}</span>
                  <span className="block text-[11px] text-xogun-muted">{tx("Xogado {0}", daysAgo(date))}</span>
                </span>
              </button>
              {done[game.id] ? (
                <span className="text-xs text-xogun-accent flex items-center gap-1 flex-shrink-0"><Check size={12} aria-hidden="true" /> {done[game.id]}/10</span>
              ) : (
                <button type="button" onClick={() => later(game)} aria-label={tx("Agora non: {0}", game.name)}
                  className="text-xogun-muted hover:text-xogun-text p-1.5 -m-1 flex-shrink-0"><X size={14} /></button>
              )}
            </div>
            {!done[game.id] && (
              <NumberScale onPick={v => pick(game, v)} disabled={busy === game.id} label={tx("Nota de {0}", game.name)} />
            )}
          </li>
        ))}
      </ul>
      {pending.length > SHOWN && (
        <p className="text-[11px] text-xogun-muted mt-2">{tx("E {0} máis despois destes.", pending.length - SHOWN)}</p>
      )}
    </section>
  )
}
