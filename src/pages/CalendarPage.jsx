import { useState, useEffect, useMemo } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { Calendar, Plus, X, Check, Trash2, Users, CalendarPlus, Play } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useGameSession } from '../contexts/GameSessionContext'
import useEscapeKey from '../hooks/useEscapeKey'
import { confirmDialog } from '../components/shared/ConfirmHost'
import { useAuth } from '../contexts/AuthContext'
import { useSessionCalendar } from '../hooks/useSessionCalendar'
import { useFriendships } from '../hooks/useFriendships'
import { useGames, normalizeText } from '../hooks/useGames'
import SearchInput from '../components/shared/SearchInput'
import { UserAvatar } from '../hooks/useAvatars'
import { useToast } from '../contexts/ToastContext'
import { tx, locale } from '../i18n'
import { scrollBehavior } from '../lib/motion'
import SessionBring from '../components/groups/SessionBring'

const RSVP_LABELS = {
  pending: { label: tx("Por confirmar"), emoji: '❓' },
  going: { label: tx("Vou"), emoji: '✅' },
  not_going: { label: tx("Non vou"), emoji: '❌' },
}

function NewSessionForm({ friends, getFriendProfile, onCreate, onCancel, creating }) {
  const [gameSearch, setGameSearch] = useState('')
  const [selectedGame, setSelectedGame] = useState(null)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [notes, setNotes] = useState('')
  const [invited, setInvited] = useState(new Set())
  // O catálogo cárgase unha vez e fíltrase aquí, sen acentos (antes pedíase enteiro en cada letra)
  const { games, loading: gamesLoading } = useGames()
  const results = useMemo(() => {
    const q = normalizeText(gameSearch)
    if (!q) return []
    return games.filter(g => normalizeText(g.name).includes(q)).slice(0, 6)
  }, [games, gameSearch])

  function toggleInvite(id) {
    setInvited(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  function handleCreate() {
    if (!date || creating) return
    const plannedAt = new Date(`${date}T${time || '18:00'}:00`).toISOString()
    onCreate({
      gameId: selectedGame?.id,
      gameName: selectedGame?.name,
      plannedAt,
      notes: notes.trim(),
      inviteUserIds: [...invited].filter(Boolean),
    })
  }

  return (
    <div className="card space-y-3">
      <div>
        <p className="label">{tx("Xogo (opcional)")}</p>
        {selectedGame ? (
          <div className="flex items-center gap-2 bg-xogun-surface rounded-lg px-2 py-1.5">
            <span className="text-sm flex-1">{selectedGame.name}</span>
            <button onClick={() => setSelectedGame(null)} aria-label={tx("Quitar o xogo")} className="p-1 -m-1 text-xogun-muted hover:text-xogun-red"><X size={13} /></button>
          </div>
        ) : (
          <>
            <SearchInput value={gameSearch} onChange={setGameSearch} placeholder={tx("Buscar xogo...")} label={tx("Xogo (opcional)")} />
            {gameSearch.trim() && (
              <div className="mt-1 space-y-1 max-h-40 overflow-y-auto">
                {results.map(g => (
                  <button key={g.id} type="button" onClick={() => { setSelectedGame(g); setGameSearch('') }}
                    className="w-full text-left px-2 py-2 rounded hover:bg-xogun-surface text-sm">{g.name}</button>
                ))}
                {results.length === 0 && (
                  <p className="text-xogun-muted text-xs px-2 py-1.5">{gamesLoading ? tx("Cargando...") : tx("Sen resultados")}</p>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="ses-date">{tx("Data")}</label>
          <input id="ses-date" type="date" className="input" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="ses-time">{tx("Hora")}</label>
          <input id="ses-time" type="time" className="input" value={time} onChange={e => setTime(e.target.value)} />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="ses-notes">{tx("Notas (opcional)")}</label>
        <textarea id="ses-notes" className="input" rows={2} placeholder={tx("Onde quedamos, que levar...")} value={notes} onChange={e => setNotes(e.target.value)} />
      </div>

      {friends.length > 0 && (
        <div>
          <p className="label flex items-center gap-1.5"><Users size={11} aria-hidden="true" /> {tx("Convidar amigos")}</p>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {friends.map(f => {
              const p = getFriendProfile(f)
              return (
                <label key={f.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-xogun-surface cursor-pointer">
                  <input type="checkbox" checked={invited.has(p?.id)} onChange={() => toggleInvite(p?.id)} className="accent-xogun-accent" />
                  <UserAvatar profile={p} size={24} />
                  <span className="text-sm">{p?.display_name || tx("Usuario")}</span>
                </label>
              )
            })}
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <button onClick={onCancel} className="btn-secondary flex-1">{tx("Cancelar")}</button>
        <button onClick={handleCreate} disabled={!date || creating} className="btn-primary flex-1 disabled:opacity-50">
          {creating ? tx("Creando...") : tx("Crear sesión")}
        </button>
      </div>
    </div>
  )
}

// Ficheiro .ics dunha sesión para engadila ao calendario do móbil (P12)
function icsEscape(text) {
  return String(text || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

function icsDate(d) {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

function downloadIcs(session) {
  const start = new Date(session.planned_at)
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000)
  const title = session.game_name || session.games?.name || tx("Sesión de xogo")
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Xogun//Calendario//GL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${session.id}@xogun.app`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsEscape('Xōgun · ' + title)}`,
    session.notes ? `DESCRIPTION:${icsEscape(session.notes)}` : null,
    'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean)
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `xogun-${start.toISOString().slice(0, 10)}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// «Xogar agora» (Plan 13.1): sae o día da quedada (desde 12 h antes ata 12 h despois da hora)
const PLAY_WINDOW_MS = 12 * 60 * 60 * 1000
function isPlayDay(session) {
  const t = new Date(session.planned_at).getTime()
  const now = Date.now()
  const sameDay = new Date(t).toDateString() === new Date(now).toDateString()
  return sameDay || Math.abs(now - t) <= PLAY_WINDOW_MS
}

// Xanela para escoller entre os xogos dunha quedada con varios
function PickGameModal({ games, onPick, onClose }) {
  useEscapeKey(onClose)
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="pick-game-title" onClick={onClose}>
      <div className="modal max-w-sm" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 id="pick-game-title" className="font-display text-sm text-xogun-accent">{tx("A que xogades agora?")}</h3>
          <button onClick={onClose} aria-label={tx("Pechar")} className="p-1.5 -m-1.5"><X size={18} className="text-xogun-muted" /></button>
        </div>
        <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto">
          {games.map((g, i) => (
            <button key={g.id || g.name + i} onClick={() => onPick(g)}
              className="w-full text-left px-3 py-3 rounded-lg border border-xogun-border hover:border-xogun-accent/60 hover:bg-xogun-surface text-sm flex items-center gap-3">
              {g.images?.[0]
                ? <img src={g.images[0]} alt="" loading="lazy" className="w-9 h-9 rounded object-cover flex-shrink-0" />
                : <span className="w-9 h-9 rounded bg-xogun-surface flex items-center justify-center flex-shrink-0" aria-hidden="true">🎲</span>}
              <span className="flex-1 min-w-0 truncate">{g.name}</span>
            </button>
          ))}
          <button onClick={() => onPick(null)} className="btn-ghost w-full text-xs">{tx("Sen xogo (só xogadores)")}</button>
        </div>
      </div>
    </div>
  )
}

function SessionCard({ session, userId, onRsvp, onDelete, onPlay, playing, highlight, upcoming }) {
  const isCreator = session.created_by === userId
  const myInvite = session.session_invites?.find(i => i.user_id === userId)
  const date = new Date(session.planned_at)
  const goingCount = 1 + (session.session_invites || []).filter(i => i.rsvp === 'going').length

  return (
    <div id={`sesion-${session.id}`} className={`card ${highlight ? 'border-xogun-accent ring-1 ring-xogun-accent/40' : ''}`}>
      <div className="flex items-start gap-3">
        <div className="text-center flex-shrink-0 w-12">
          <p className="text-xogun-accent font-display text-xl leading-none">{date.getDate()}</p>
          <p className="text-xogun-muted text-[10px] uppercase">{date.toLocaleDateString(locale, { month: 'short' })}</p>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">{session.game_name || session.games?.name || tx("Sesión de xogo")}</p>
          <p className="text-xogun-muted text-xs mt-0.5 first-letter:uppercase">
            {date.toLocaleDateString(locale, { weekday: 'long' })} · {date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
          </p>
          {session.notes && <p className="text-xogun-muted text-xs mt-1 whitespace-pre-line">{session.notes}</p>}
          {session.session_invites?.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {session.session_invites.map(inv => (
                <span key={inv.id} className="text-[10px] px-1.5 py-0.5 rounded-full bg-xogun-surface text-xogun-muted flex items-center gap-1">
                  {RSVP_LABELS[inv.rsvp]?.emoji} {inv.profiles?.display_name || tx("Usuario")}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-col items-center gap-1 flex-shrink-0 -mr-1 -mt-1">
          <button onClick={() => downloadIcs(session)} aria-label={tx("Engadir ao meu calendario")} title={tx("Engadir ao meu calendario")}
            className="p-2 rounded-lg text-xogun-muted hover:text-xogun-accent hover:bg-xogun-surface">
            <CalendarPlus size={16} />
          </button>
          {isCreator && (
            <button onClick={() => onDelete(session)} aria-label={tx("Eliminar a sesión")} title={tx("Eliminar a sesión")}
              className="p-2 rounded-lg text-xogun-muted hover:text-xogun-red hover:bg-xogun-surface">
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Plan 17.2: quen leva cada xogo (só nas próximas e se teñen xogos) */}
      {upcoming && (session.game_id || session.game_name) && (
        <div className="mt-3"><SessionBring matchId={session.id} userId={userId} /></div>
      )}

      {isPlayDay(session) && (
        <button onClick={() => onPlay(session)} disabled={playing}
          className="btn-primary w-full mt-3 flex items-center justify-center gap-2 text-sm min-h-[44px] disabled:opacity-60">
          <Play size={15} aria-hidden="true" />
          {playing ? tx("Preparando...") : tx("Xogar agora")}
          {!playing && <span className="text-xs opacity-80">· {goingCount === 1 ? tx("1 xogador") : tx("{0} xogadores", goingCount)}</span>}
        </button>
      )}

      {!isCreator && myInvite && (
        <div className="flex gap-2 mt-3">
          <button onClick={() => onRsvp(session.id, 'going')} aria-pressed={myInvite.rsvp === 'going'}
            className={`flex items-center gap-1 text-xs px-3 py-2 rounded-lg border transition-colors ${myInvite.rsvp === 'going' ? 'border-xogun-accent bg-xogun-accent/15 text-xogun-accent' : 'border-xogun-accent/30 text-xogun-accent hover:bg-xogun-accent/10'}`}>
            <Check size={12} /> {tx("Vou")}
          </button>
          <button onClick={() => onRsvp(session.id, 'not_going')} aria-pressed={myInvite.rsvp === 'not_going'}
            className={`flex items-center gap-1 text-xs px-3 py-2 rounded-lg border transition-colors ${myInvite.rsvp === 'not_going' ? 'border-xogun-red/60 bg-xogun-red/10 text-xogun-red' : 'border-xogun-border text-xogun-muted hover:text-xogun-red'}`}>
            <X size={12} /> {tx("Non vou")}
          </button>
        </div>
      )}
    </div>
  )
}

export default function CalendarPage() {
  const { user } = useAuth()
  const toast = useToast()
  const { friends, getFriendProfile } = useFriendships(user?.id)
  const { sessions, loading, createSession, updateRsvp, deleteSession } = useSessionCalendar(user?.id)
  const [showNew, setShowNew] = useState(false)
  const [creating, setCreating] = useState(false)
  const [params] = useSearchParams()
  const highlightId = params.get('sesion')
  const navigate = useNavigate()
  const gameSession = useGameSession()
  const [playingId, setPlayingId] = useState(null)
  const [pick, setPick] = useState(null) // { games, names }

  // Plan 13.1: «Xogar agora» abre Ferramentas co xogo da quedada e os que van
  // (quen a creou + convidados con «Vou») como xogadores
  async function handlePlay(session) {
    if (playingId) return
    setPlayingId(session.id)
    try {
      const { data: creator } = await supabase.from('profiles').select('display_name').eq('id', session.created_by).maybeSingle()
      const names = [
        creator?.display_name,
        ...(session.session_invites || []).filter(i => i.rsvp === 'going' && i.user_id !== session.created_by).map(i => i.profiles?.display_name),
      ].map(n => (n || '').trim()).filter(Boolean)
      const uniqueNames = [...new Set(names)]

      let games = []
      if (session.game_id) {
        games = [{ id: session.game_id, name: session.games?.name || session.game_name || '', images: session.games?.images || [] }]
      } else if (session.game_name) {
        // Quedada con varios xogos: gárdase «A · B»; búscanse no catálogo polo nome
        const parts = session.game_name.split(' · ').map(x => x.trim()).filter(Boolean)
        const { data } = await supabase.from('games').select('id, name, images').in('name', parts)
        games = parts.map(n => (data || []).find(g => g.name === n)).filter(Boolean)
      }

      if (games.length > 1) { setPick({ games, names: uniqueNames }); return }
      await startPlaying(games[0] || null, uniqueNames)
    } catch {
      toast.error(tx("Non se puido preparar a partida — téntao de novo"))
    } finally {
      setPlayingId(null)
    }
  }

  async function startPlaying(game, names) {
    if (gameSession?.hasActiveSession && !(await confirmDialog(tx("Hai unha sesión aberta en Ferramentas. Empezar esta no seu lugar?"), { confirmLabel: tx("Empezar"), cancelLabel: tx("Cancelar") }))) return
    gameSession.startSession(game, names.length ? names : [tx("Xogador 1")])
    if (names.length < 2) toast.info(tx("Engade en Ferramentas os xogadores que faltan"))
    navigate('/ferramentas')
  }

  // Chegar desde un aviso ou desde unha proposta do grupo: baixar ata a sesión
  useEffect(() => {
    if (!highlightId || loading) return
    const t = setTimeout(() => document.getElementById(`sesion-${highlightId}`)?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' }), 150)
    return () => clearTimeout(t)
  }, [highlightId, loading])

  async function handleCreate(data) {
    if (creating) return
    setCreating(true)
    const { error } = await createSession(data)
    setCreating(false)
    if (error) { toast.error(tx("Non se puido crear a sesión — téntao de novo")); return }
    toast.success(tx("Sesión creada"))
    setShowNew(false)
  }

  async function handleDelete(session) {
    const title = session.game_name || session.games?.name || tx("Sesión de xogo")
    if (!(await confirmDialog(tx("Eliminar a sesión «{0}» para todos os convidados?", title), { confirmLabel: tx("Eliminar"), cancelLabel: tx("Cancelar"), danger: true }))) return
    const { error } = await deleteSession(session.id)
    if (error) toast.error(tx("Non se puido eliminar a sesión"))
    else toast.success(tx("Sesión eliminada"))
  }

  async function handleRsvp(matchId, rsvp) {
    const { error } = await updateRsvp(matchId, rsvp)
    if (error) toast.error(tx("Non se puido gardar a resposta"))
  }

  const upcoming = sessions.filter(s => new Date(s.planned_at) >= new Date(new Date().toDateString()))
  // As pasadas, da máis recente á máis antiga
  const past = sessions.filter(s => new Date(s.planned_at) < new Date(new Date().toDateString())).reverse()

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="section-title flex items-center gap-2"><Calendar size={20} /> {tx("Calendario de sesións")}</h1>
          <p className="section-subtitle">{tx("Planifica quedadas e convida amigos")}</p>
        </div>
        <button onClick={() => setShowNew(s => !s)} aria-expanded={showNew} className="btn-primary flex items-center gap-1.5 text-xs">
          <Plus size={13} aria-hidden="true" /> {tx("Nova sesión")}
        </button>
      </div>

      {showNew && (
        <NewSessionForm friends={friends} getFriendProfile={getFriendProfile} onCreate={handleCreate} onCancel={() => setShowNew(false)} creating={creating} />
      )}

      {loading ? (
        <p className="text-xogun-muted text-sm">{tx("Cargando...")}</p>
      ) : (
        <>
          <div>
            <h2 className="font-medium text-sm text-xogun-muted uppercase tracking-wider mb-2">{tx("Próximas")}</h2>
            {upcoming.length === 0 ? (
              <p className="text-xogun-muted text-sm text-center py-8">{tx("Non hai sesións planificadas. Crea a primeira arriba.")}</p>
            ) : (
              <div className="space-y-2">
                {upcoming.map(s => (
                  <SessionCard key={s.id} session={s} userId={user.id} onRsvp={handleRsvp} onDelete={handleDelete}
                    onPlay={handlePlay} playing={playingId === s.id} highlight={s.id === highlightId} upcoming />
                ))}
              </div>
            )}
          </div>

          {past.length > 0 && (
            <div>
              <h2 className="font-medium text-sm text-xogun-muted uppercase tracking-wider mb-2">{tx("Pasadas")}</h2>
              <div className="space-y-2 opacity-60">
                {past.map(s => (
                  <SessionCard key={s.id} session={s} userId={user.id} onRsvp={handleRsvp} onDelete={handleDelete}
                    onPlay={handlePlay} playing={playingId === s.id} highlight={s.id === highlightId} />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {pick && (
        <PickGameModal games={pick.games} onClose={() => setPick(null)}
          onPick={g => { const names = pick.names; setPick(null); startPlaying(g, names) }} />
      )}
    </div>
  )
}
