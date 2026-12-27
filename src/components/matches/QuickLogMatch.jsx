import { useState, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { PenLine, X, Plus, Trophy, Check } from 'lucide-react'
import { useToast } from '../../contexts/ToastContext'
import useEscapeKey from '../../hooks/useEscapeKey'
import { tx } from '../../i18n'
import { saveFinishedMatch, bumpTimesPlayed, queueMatch, isNetworkError, newMatchId } from '../../lib/pendingMatches'
import { useFrequentPlayers, announceMatchSaved } from '../../lib/frequentPlayers'
import { RateAfterMatch } from '../collection/RatePlayed'

// Plan 52.1 · «Apuntar unha partida» na ficha (pestana Xogar): gardar unha partida xa
// rematada en poucos toques, sen pasar polo Marcador. Xogadores (ti xa marcado e as
// persoas coas que máis xogas, primeiro as que xogaron este xogo), quen gañou, día,
// duración e notas. Gárdase igual ca o Marcador (matches finished + match_players por nome;
// ti tamén coa túa conta), +1 a «veces xogado» se o tes, e sen rede vai á cola (17.1).

const COLORS = ['#c8a96e', '#6e8dc8', '#6ec87e', '#c86e6e', '#c86ec8', '#6ec8c8', '#c8b46e', '#8e6ec8']

function localDay(d = new Date()) {
  const z = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
}

function defaultMinutes(game, avg) {
  if (avg) return String(avg)
  const a = Number(game?.min_duration) || 0, b = Number(game?.max_duration) || 0
  const m = a && b ? Math.round((a + b) / 2) : (a || b)
  return m ? String(m) : ''
}

function QuickLogModal({ game, userId, myName, avgDuration, onClose, onSaved }) {
  const toast = useToast()
  const me = (myName || '').trim() || tx("Eu")
  const [players, setPlayers] = useState([me])
  const [winners, setWinners] = useState(() => new Set())
  const [day, setDay] = useState(() => localDay())
  const [minutes, setMinutes] = useState(() => defaultMinutes(game, avgDuration))
  const [notes, setNotes] = useState('')
  const [newName, setNewName] = useState('')
  const [saving, setSaving] = useState(false)
  const inputRef = useRef(null)
  const frequent = useFrequentPlayers(userId, myName, game.id, 12)
  useEscapeKey(() => { if (!saving) onClose() })

  const has = name => players.some(p => p.toLowerCase() === name.trim().toLowerCase())
  const suggestions = useMemo(() => frequent.filter(f => !has(f.name)).slice(0, 8), [frequent, players])
  const today = localDay()
  const yesterday = localDay(new Date(Date.now() - 86400000))
  const dirty = players.length > 1 || winners.size > 0 || notes.trim()

  function addPlayer(name) {
    const n = name.trim().slice(0, 40)
    if (!n || has(n)) return
    setPlayers(list => [...list, n])
  }
  function removePlayer(name) {
    setPlayers(list => list.filter(p => p !== name))
    setWinners(w => { const s = new Set(w); s.delete(name); return s })
  }
  function toggleWinner(name) {
    setWinners(w => { const s = new Set(w); s.has(name) ? s.delete(name) : s.add(name); return s })
  }
  function submitName(e) {
    e?.preventDefault()
    addPlayer(newName)
    setNewName('')
    inputRef.current?.focus()
  }

  async function save() {
    if (saving) return
    const pending = newName.trim()
    const list = pending && !has(pending) ? [...players, pending.slice(0, 40)] : players
    if (list.length === 0) return toast.error(tx("Engade polo menos un xogador"))
    setSaving(true)
    const mins = parseInt(minutes, 10)
    const duration = Number.isFinite(mins) && mins > 0 ? Math.min(mins, 1440) : null
    // Hoxe: agora; outro día: ás 21:00 dese día (hora local)
    const end = day === today || !day ? new Date() : new Date(`${day}T21:00:00`)
    const finished = isNaN(end) ? new Date() : end
    const text = notes.trim().slice(0, 500)
    const row = {
      id: newMatchId(),
      game_id: game.id,
      game_name: game.name,
      status: 'finished',
      started_at: duration ? new Date(finished.getTime() - duration * 60000).toISOString() : null,
      finished_at: finished.toISOString(),
      duration_mins: duration,
      ...(text ? { notes: text } : {}),
    }
    const matchPlayers = list.map((name, i) => ({
      guest_name: name,
      ...(i === 0 && name === me && userId ? { user_id: userId } : {}),
      player_color: COLORS[i % COLORS.length],
      score: {},
      winner: winners.has(name),
    }))
    const info = { gameId: game.id, winners: list.filter(n => winners.has(n)) }
    const queue = existingId => {
      queueMatch(userId, { row, players: matchPlayers, matchId: existingId || null, gameId: game.id })
      setSaving(false)
      toast.info(tx("Sen conexión: a partida queda gardada no móbil e subirase cando volva a rede"))
      onSaved({ ...info, id: existingId || row.id, queued: true })
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return queue()
    let res
    try { res = await saveFinishedMatch(userId, { row, players: matchPlayers }) }
    catch (e) { res = { error: e } }
    if (res.error) {
      if (isNetworkError(res.error)) return queue(res.playersPending ? res.id : null)
      setSaving(false)
      return toast.error(tx("Non se puido gardar a partida — téntao de novo"))
    }
    const bumped = await bumpTimesPlayed(userId, game.id).catch(() => false)
    setSaving(false)
    toast.success(bumped ? tx("Partida gardada · +1 xogada na túa colección") : tx("Partida gardada"))
    announceMatchSaved(game.id)
    onSaved({ ...info, id: res.id })
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="quicklog-title"
      onClick={() => { if (!saving && !dirty) onClose() }}>
      <div className="modal max-w-sm" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="min-w-0">
            <h3 id="quicklog-title" className="font-display text-sm text-xogun-accent">{tx("Apuntar unha partida")}</h3>
            <p className="text-xs text-xogun-muted truncate">{game.name}</p>
          </div>
          <button onClick={onClose} disabled={saving} aria-label={tx("Pechar")} className="p-2 -m-2"><X size={18} className="text-xogun-muted" /></button>
        </div>

        <div className="space-y-4 p-5">
          {/* Xogadores */}
          <div>
            <p className="label">{tx("Quen xogou")}</p>
            <div className="flex flex-wrap gap-1.5">
              {players.map(name => (
                <span key={name} className="flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full bg-xogun-accent/10 border border-xogun-accent/40 text-xs text-xogun-text">
                  {name}{name === me && <span className="text-xogun-muted"> ({tx("ti")})</span>}
                  <button onClick={() => removePlayer(name)} aria-label={tx("Quitar a {0}", name)}
                    className="p-1 text-xogun-muted hover:text-xogun-red"><X size={12} /></button>
                </span>
              ))}
            </div>
            {suggestions.length > 0 && (
              <div className="mt-2">
                <p className="text-[11px] text-xogun-muted mb-1">{tx("Cos de sempre:")}</p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map(s => (
                    <button key={s.key} onClick={() => addPlayer(s.name)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-xogun-border text-xs text-xogun-muted hover:border-xogun-accent hover:text-xogun-text">
                      <Plus size={11} aria-hidden="true" /> {s.name}
                      {s.withGame > 0 && <span className="text-[10px] text-xogun-accent" title={tx("Xogou este xogo")}>· {s.withGame}</span>}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <form onSubmit={submitName} className="flex gap-2 mt-2">
              <input ref={inputRef} className="input flex-1" value={newName} maxLength={40}
                onChange={e => setNewName(e.target.value)} placeholder={tx("Outro nome…")} aria-label={tx("Nome doutro xogador")}
                enterKeyHint="done" autoCapitalize="words" />
              <button type="submit" disabled={!newName.trim()} className="btn-secondary px-3" aria-label={tx("Engadir xogador")}><Plus size={16} /></button>
            </form>
          </div>

          {/* Gañadores */}
          {players.length > 0 && (
            <div>
              <p className="label">{tx("Quen gañou? (toca)")}</p>
              <div className="flex flex-wrap gap-1.5">
                {players.map(name => {
                  const on = winners.has(name)
                  return (
                    <button key={name} onClick={() => toggleWinner(name)} aria-pressed={on}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-xs ${on ? 'border-xogun-accent bg-xogun-accent/15 text-xogun-accent' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
                      {on && <Trophy size={11} aria-hidden="true" />} {name === me ? tx("ti") : name}
                    </button>
                  )
                })}
              </div>
              {winners.size === 0 && <p className="text-xogun-muted text-[11px] mt-1">{tx("Sen gañador (empate ou cooperativo perdido)")}</p>}
            </div>
          )}

          {/* Día e duración */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="quicklog-day">{tx("Día")}</label>
              <input id="quicklog-day" type="date" className="input w-full" value={day} max={today}
                onChange={e => setDay(e.target.value)} />
              <div className="flex gap-1 mt-1">
                {[[today, tx("Hoxe")], [yesterday, tx("Onte")]].map(([d, label]) => (
                  <button key={d} onClick={() => setDay(d)} aria-pressed={day === d}
                    className={`text-[11px] px-2 py-1 rounded-full border ${day === d ? 'border-xogun-accent text-xogun-accent' : 'border-xogun-border text-xogun-muted'}`}>{label}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="label" htmlFor="quicklog-mins">{tx("Duración (min)")}</label>
              <input id="quicklog-mins" className="input w-full" inputMode="numeric" value={minutes}
                onChange={e => setMinutes(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="45" />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="quicklog-notes">{tx("Notas (opcional)")}</label>
            <textarea id="quicklog-notes" className="input w-full" rows={2} maxLength={500} value={notes}
              onChange={e => setNotes(e.target.value)} placeholder={tx("Variante, regras da casa, como foi…")} />
          </div>
        </div>

        <div className="modal-footer">
          <button onClick={onClose} disabled={saving} className="btn-secondary flex-1">{tx("Cancelar")}</button>
          <button onClick={save} disabled={saving || (players.length === 0 && !newName.trim())} className="btn-primary flex-1">
            {saving ? tx("Gardando...") : tx("Gardar partida")}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function QuickLogMatch({ game, userId, myName, avgDuration, onClose: closeDetail }) {
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState(null)
  const [rated, setRated] = useState(null)
  if (!game?.id || !userId) return null

  return (
    <div className="mb-3">
      {saved ? (
        <div className="card p-3 border-xogun-accent/40">
          <p className="text-sm flex items-center gap-1.5 text-xogun-accent">
            <Check size={14} aria-hidden="true" />
            {saved.queued ? tx("Partida gardada no móbil · subirase cando volva a rede") : tx("Partida apuntada")}
          </p>
          {saved.winners?.length > 0 && <p className="text-xs text-xogun-muted mt-0.5 truncate">🏆 {saved.winners.join(', ')}</p>}
          <RateAfterMatch userId={userId} gameId={game.id} gameName={game.name} rated={rated} onDone={setRated} />
          <div className="flex gap-3 mt-2 text-xs">
            {!saved.queued && (
              <Link to={`/partidas?xogo=${game.id}&partida=${saved.id}`} onClick={closeDetail} className="text-xogun-accent hover:underline">
                {tx("Ver en Partidas")}
              </Link>
            )}
            <button onClick={() => { setSaved(null); setRated(null); setOpen(true) }} className="text-xogun-muted hover:text-xogun-text">
              {tx("Apuntar outra")}
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => setOpen(true)}
          className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-xogun-border text-sm text-xogun-muted hover:border-xogun-accent hover:text-xogun-text text-left">
          <PenLine size={15} className="text-xogun-accent flex-shrink-0" aria-hidden="true" />
          <span className="flex-1 min-w-0">
            <span className="text-xogun-text">{tx("Apuntar unha partida")}</span>
            <span className="block text-[11px]">{tx("Xa xogastes? Gárdaa en poucos toques, sen Marcador")}</span>
          </span>
        </button>
      )}
      {open && (
        <QuickLogModal game={game} userId={userId} myName={myName} avgDuration={avgDuration}
          onClose={() => setOpen(false)}
          onSaved={info => { setOpen(false); setSaved(info) }} />
      )}
    </div>
  )
}
