import { useState, useEffect } from 'react'
import { setNightDone } from '../../lib/nightPlan'
import { Link } from 'react-router-dom'
import { Plus, Trash2, RotateCcw, Trophy, X, LayoutList, Bookmark, Flag, CheckCircle2, ChevronRight, Swords, LineChart } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useGameSession } from '../../contexts/GameSessionContext'
import { useToolState, mergePlayers } from '../../hooks/useToolState'
import { useAuth } from '../../contexts/AuthContext'
import { useMatches } from '../../hooks/useMatches'
import { calculateSectionTotal } from '../../lib/scoreTemplates'
import { loadFeltPreference, getFelt } from '../../lib/feltPreference'
import { useToast } from '../../contexts/ToastContext'
import ScoreTemplateCreator from './ScoreTemplateCreator'
import { confirmDialog } from '../shared/ConfirmHost'
import { tx } from '../../i18n'
import { saveTournamentResult } from '../../hooks/useTournaments'
import { placesFromResult } from '../../lib/tournament'
import useEscapeKey from '../../hooks/useEscapeKey'
import ScoreChart from '../matches/ScoreChart'
import { MatchPhotoPicker } from '../matches/MatchPhoto'
import { ExpansionPicker } from '../matches/MatchExpansions'
import ShareMatchButton from '../matches/ShareMatchButton'
import { RateAfterMatch } from '../collection/RatePlayed'
import FirstTimeFeedback from './FirstTimeFeedback'
import { readFirstTimers, markFirstTimeDone } from '../../lib/firstTime'
import { HouseRulesBanner, MatchHouseRulesPicker, composeMatchNotes } from '../collection/HouseRules'
import { hasRoundHistory, roundLeaders } from '../../lib/scoreRounds'
import { useToolPresets } from '../../hooks/useToolPresets'
import { scoreTemplatesOf, pickTemplate, rememberTemplate } from '../../lib/scoreTemplatePick'
import { announceMatchSaved } from '../../lib/frequentPlayers'
import { saveFinishedMatch, bumpTimesPlayed, queueMatch, isNetworkError, newMatchId, getPendingMatches, PENDING_EVENT } from '../../lib/pendingMatches'

const COLORS = ['#c8a96e','#6e8dc8','#6ec87e','#c86e6e','#c86ec8','#6ec8c8','#c8b46e','#8e6ec8']

function playersFromSession(sessionPlayers) {
  return sessionPlayers.map(p => ({ id: p.id, name: p.name, scores: [], sections: {}, color: p.color }))
}

// Minutos desde o inicio; baleiro se non se sabe ou é absurdo (máis de 12 h)
function minutesSince(startMs) {
  if (!startMs) return ''
  const mins = Math.round((Date.now() - startMs) / 60000)
  return mins >= 1 && mins <= 720 ? String(mins) : ''
}

function FinishMatchModal({ totals, sorted, gameId, gameName, matchId, startedAt, roundPlayers, initialVariant, onClose, onSaved }) {
  const { user } = useAuth()
  const toast = useToast()
  const [winnerIds, setWinnerIds] = useState(() => {
    const top = sorted[0]?.total
    return new Set(sorted.filter(p => p.total === top && top > 0).map(p => p.id))
  })
  const [minutes, setMinutes] = useState(() => minutesSince(startedAt))
  const [saving, setSaving] = useState(false)
  // Foto da mesa (15.2): xa subida ao escollela; gárdase a URL coa partida
  const [photo, setPhoto] = useState(null)
  const [uploading, setUploading] = useState(false)
  // Expansións coas que se xogou (28.1)
  const [expansions, setExpansions] = useState([])
  // Regras da casa e variante (37.1): vanse ás notas da partida; lémbranse para «Outra partida»
  const [ruleGroups, setRuleGroups] = useState(() => initialVariant?.groups ?? null)
  const [variant, setVariant] = useState(() => initialVariant?.text || '')
  useEscapeKey(() => { if (!saving && !uploading) onClose() })

  function toggleWinner(id) {
    setWinnerIds(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  async function handleSave() {
    setSaving(true)
    const now = new Date()
    const mins = parseInt(minutes, 10)
    const duration = Number.isFinite(mins) && mins > 0 ? Math.min(mins, 1440) : null
    const scores = Object.fromEntries(totals.map(p => [p.name, p.total]))
    const notes = composeMatchNotes(ruleGroups, variant)
    const matchPlayers = totals.map(p => ({
      guest_name: p.name,
      player_color: p.color,
      score: { total: p.total, rounds: p.scores, sections: p.sections },
      winner: winnerIds.has(p.id),
    }))
    const row = {
      ...(matchId ? {} : { id: newMatchId(), game_id: gameId || null, game_name: gameName || null }),
      status: 'finished',
      started_at: duration ? new Date(now.getTime() - duration * 60000).toISOString() : null,
      finished_at: now.toISOString(),
      duration_mins: duration,
      scores,
      ...(photo ? { photo_url: photo } : {}),
      ...(expansions.length ? { expansion_ids: expansions } : {}),
      ...(notes ? { notes } : {}),
    }
    const winnersList = totals.filter(p => winnerIds.has(p.id)).map(p => p.name)
    const info = { gameId: gameId || null, gameName: gameName || null, winners: winnersList, scores, date: now.toISOString(), durationMins: duration,
      notes: notes || null, variant: { gameId: gameId || null, groups: ruleGroups || [], text: variant.trim() } }
    // Sen rede (17.1): gárdase no móbil e súbese só ao volver a conexión
    const queue = (existingId) => {
      const entry = queueMatch(user.id, { row, players: matchPlayers, matchId: existingId || matchId || null, gameId: gameId || null })
      setSaving(false)
      toast.info(tx("Sen conexión: a partida queda gardada no móbil e subirase cando volva a rede"))
      onSaved?.({ ...info, id: existingId || matchId || row.id, queued: true, localId: entry.localId, photoUrl: photo })
      onClose()
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return queue()
    let res
    try { res = await saveFinishedMatch(user?.id, { row, players: matchPlayers, matchId }) }
    catch (e) { res = { error: e } }
    if (res.error) {
      if (isNetworkError(res.error)) return queue(res.playersPending ? res.id : null)
      setSaving(false)
      toast.error(tx("Non se puido gardar a partida — téntao de novo"))
      return
    }
    const bumped = await bumpTimesPlayed(user?.id, gameId)
    announceMatchSaved(gameId || null)
    setSaving(false)
    toast.success(bumped ? tx("Partida gardada · +1 xogada na túa colección") : tx("Partida gardada"))
    if (res.photoLost) toast.error(tx("A foto non se puido gardar coa partida"))
    if (res.expansionsLost) toast.error(tx("As expansións non se puideron gardar coa partida"))
    onSaved?.({ ...info, id: res.id, photoUrl: res.photoLost ? null : photo })
    onClose()
  }

  const winners = sorted.filter(p => winnerIds.has(p.id))

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => { if (!saving && !uploading && !photo) onClose() }}>
      <div className="modal max-w-sm" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="font-display text-sm text-xogun-accent">{tx("Rematar partida")}</h3>
          <button onClick={onClose} aria-label={tx("Pechar")}><X size={18} className="text-xogun-muted" /></button>
        </div>
        <div className="p-4 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="label mb-0.5">{tx("Xogo")}</p>
              <p className="text-sm truncate">{gameName || <span className="text-xogun-muted">{tx("Sen xogo escollido")}</span>}</p>
            </div>
            <label className="w-24 flex-shrink-0">
              <span className="label mb-0.5 block">{tx("Duración")}</span>
              <span className="flex items-center gap-1">
                <input type="number" inputMode="numeric" min="1" max="1440" className="input py-1 text-sm text-center"
                  value={minutes} onChange={e => setMinutes(e.target.value)} placeholder="—" />
                <span className="text-xogun-muted text-xs">min</span>
              </span>
            </label>
          </div>

          <div>
            <p className="label mb-1">{tx("Quen gañou?")} <span className="text-xogun-muted font-normal">· {tx("toca para cambiar")}</span></p>
            <div className="space-y-1">
              {sorted.map((p, i) => (
                <label key={p.id} className={`flex items-center gap-3 px-2 py-2 rounded-lg cursor-pointer border ${winnerIds.has(p.id) ? 'border-xogun-accent/50 bg-xogun-accent/10' : 'border-transparent hover:bg-xogun-surface'}`}>
                  <input type="checkbox" checked={winnerIds.has(p.id)} onChange={() => toggleWinner(p.id)} className="accent-xogun-accent w-4 h-4" />
                  <span className="text-xogun-muted text-xs w-3 text-right">{i + 1}</span>
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
                  <span className="flex-1 text-sm truncate">{p.name}</span>
                  {winnerIds.has(p.id) && <Trophy size={13} className="text-xogun-accent flex-shrink-0" />}
                  <span className="text-sm font-display font-bold w-10 text-right" style={{ color: p.color }}>{p.total}</span>
                </label>
              ))}
            </div>
            {winners.length === 0 && <p className="text-xogun-muted text-xs mt-1">{tx("Sen gañador (empate ou cooperativo perdido)")}</p>}
          </div>

          {roundPlayers && hasRoundHistory(roundPlayers) && (
            <div>
              <p className="label mb-1">{tx("Evolución da partida")}</p>
              <ScoreChart players={roundPlayers} />
            </div>
          )}

          {gameId && <ExpansionPicker gameId={gameId} gameName={gameName} value={expansions} onChange={setExpansions} />}

          {gameId && user && <MatchHouseRulesPicker gameId={gameId} userId={user.id} value={ruleGroups} onChange={setRuleGroups} />}

          <label className="block">
            <span className="label mb-1 block">{tx("Variante ou notas")} <span className="text-xogun-muted font-normal">· {tx("opcional")}</span></span>
            <textarea className="input text-sm w-full resize-y" rows={2} maxLength={500} value={variant} onChange={e => setVariant(e.target.value)}
              placeholder={tx("P. ex.: «Modo experto», «sen a expansión de barcos», «empezou Ana»")} />
          </label>

          <div>
            <p className="label mb-1">{tx("Foto da mesa")} <span className="text-xogun-muted font-normal">· {tx("opcional")}</span></p>
            <MatchPhotoPicker value={photo} onChange={setPhoto} onBusy={setUploading} />
          </div>

          {gameId && <p className="text-xogun-muted text-xs">{tx("Se tes o xogo na colección, súmase unha partida ás túas veces xogado.")}</p>}
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="btn-secondary">{tx("Seguir xogando")}</button>
          <button onClick={handleSave} disabled={saving || uploading} className="btn-primary disabled:opacity-50 flex items-center gap-1.5">
            <Flag size={14} /> {saving ? tx("Gardando...") : tx("Gardar partida")}
          </button>
        </div>
      </div>
    </div>
  )
}

function SaveInProgressButton({ players, totals, gameId, gameName, matchId, onSaved }) {
  const { user } = useAuth()
  const toast = useToast()
  const { createMatch, updateMatch } = useMatches(user?.id)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  async function handleSave() {
    setSaving(true)
    const matchPlayers = totals.map(p => ({
      guest_name: p.name,
      player_color: p.color,
      score: { total: p.total, rounds: p.scores, sections: p.sections },
      winner: false,
    }))
    let hadError = false
    if (matchId) {
      const { error } = await updateMatch(matchId, {
        scores: Object.fromEntries(totals.map(p => [p.name, p.total])),
      })
      hadError = !!error
      // Nota: os xogadores individuais non se actualizan aquí para simplificar —
      // a partida activa gárdase principalmente para retomar as puntuacións totais.
    } else {
      const { data, error } = await createMatch({
        game_id: gameId || null,
        game_name: gameName || null,
        status: 'active',
        started_at: new Date().toISOString(),
        scores: Object.fromEntries(totals.map(p => [p.name, p.total])),
      }, matchPlayers)
      hadError = !!error
      if (data) onSaved?.(data.id)
    }
    setSaving(false)
    if (hadError) {
      toast.error(tx("Non se puido gardar o progreso — téntao de novo"))
    } else {
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    }
  }

  return (
    <button onClick={handleSave} disabled={saving} className="btn-secondary flex items-center gap-1.5 text-xs py-1.5 disabled:opacity-50">
      <Bookmark size={12} /> {saving ? tx("Gardando...") : saved ? tx("✓ Gardada") : tx("Gardar e continuar despois")}
    </button>
  )
}

export default function ScoreWidget() {
  const { user } = useAuth()
  const toast = useToast()
  const session = useGameSession()
  const hasSession = session?.hasActiveSession
  const template = session?.scoreTemplate
  const sections = template?.config?.scoreSections || []
  const felt = getFelt(loadFeltPreference())
  const hasSections = sections.length > 0

  const [players, setPlayers] = useToolState('score.players', () =>
    hasSession
      ? playersFromSession(session.players)
      : [
          { id: 'p1', name: tx("Xogador 1"), scores: [], sections: {}, color: COLORS[0] },
          { id: 'p2', name: tx("Xogador 2"), scores: [], sections: {}, color: COLORS[1] },
        ]
  )
  const [inputs, setInputs] = useState({})
  // Cela da táboa de roldas que se está corrixindo: { id, i, value }
  const [editCell, setEditCell] = useState(null)
  const [showChart, setShowChart] = useState(false)
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [showTemplateCreator, setShowTemplateCreator] = useState(false)
  const [templateMsg, setTemplateMsg] = useState('')
  const [activeMatchId, setActiveMatchId] = useToolState('score.matchId', null)
  const [resumableMatch, setResumableMatch] = useState(null)
  // Última partida gardada desde o marcador (para o aviso «Ver en Partidas» / «Outra partida»)
  const [lastSaved, setLastSaved] = useToolState('score.lastSaved', null)
  // Inicio da partida actual; tras «Outra partida» xa non vale o inicio da sesión
  const [roundStartedAt, setRoundStartedAt] = useToolState('score.startedAt', null)
  // Regras da casa e variante da última partida gardada (37.1), para non escribilas outra vez
  const [lastVariant, setLastVariant] = useToolState('score.variant', null)
  const { matches } = useMatches(user?.id)

  // Plantillas do xogo da sesión (25.1): a lembrada ponse soa; se non, suxírese
  const gameId = session?.game?.id
  const { presets, refetch: refetchPresets } = useToolPresets(hasSession ? gameId : null, user?.id)
  const gameTemplates = scoreTemplatesOf(presets)
  const [tplHintHidden, setTplHintHidden] = useToolState('score.tplHintHidden', false)
  const [tplAutoDone, setTplAutoDone] = useToolState('score.tplAuto', false)
  const blankScores = players.every(p => p.scores.length === 0 && !Object.values(p.sections || {}).some(v => v !== '' && v != null))
  const tplPick = pickTemplate(gameTemplates, gameId)
  useEffect(() => {
    if (tplAutoDone || !gameId || template || !blankScores || !gameTemplates.length) return
    if (tplPick.reason === 'remembered') {
      session.setScoreTemplate(tplPick.template)
      toast.info(tx("Folla de puntos «{0}», como a última vez", tplPick.template.name))
    }
    setTplAutoDone(true)
  }, [gameId, gameTemplates.length, tplAutoDone]) // eslint-disable-line react-hooks/exhaustive-deps

  function applyTemplate(t) {
    if (!session) return
    session.setScoreTemplate(t)
    rememberTemplate(gameId, t?.id || null)
    if (!t) setTplHintHidden(true)
  }
  const showTplHint = hasSession && gameId && !template && blankScores && !tplHintHidden
    && gameTemplates.length > 0 && tplPick.reason !== 'none' && !lastSaved

  // Partida gardada sen rede (17.1): cando se sube, o aviso pasa a «Partida gardada»
  useEffect(() => {
    if (!lastSaved?.queued || !user) return
    const check = () => {
      if (!getPendingMatches(user.id).some(e => e.localId === lastSaved.localId)) {
        setLastSaved(prev => prev?.queued ? { ...prev, queued: false } : prev)
      }
    }
    check()
    window.addEventListener(PENDING_EVENT, check)
    return () => window.removeEventListener(PENDING_EVENT, check)
  }, [lastSaved?.queued, lastSaved?.localId, user?.id])

  // Detecta se hai unha partida "active" (gardada para continuar) para este xogo
  useEffect(() => {
    if (!user || !session?.game?.id || activeMatchId) return
    const found = matches.find(m => m.status === 'active' && m.game_id === session.game.id)
    if (found) setResumableMatch(found)
  }, [matches, session?.game?.id, user, activeMatchId])

  function resumeMatch() {
    if (!resumableMatch) return
    const restored = (resumableMatch.match_players || []).map((mp, i) => ({
      id: crypto.randomUUID(),
      name: mp.guest_name || tx("Xogador {0}", i + 1),
      color: mp.player_color || COLORS[i % COLORS.length],
      scores: mp.score?.rounds || [],
      sections: mp.score?.sections || {},
    }))
    if (restored.length) setPlayers(restored)
    setActiveMatchId(resumableMatch.id)
    setResumableMatch(null)
  }

  function dismissResumable() { setResumableMatch(null) }

  // Se cambian os xogadores da sesión, conserva os puntos dos que seguen
  useEffect(() => {
    if (hasSession) setPlayers(prev => mergePlayers(prev, session.players,
      sp => ({ id: sp.id, name: sp.name, scores: [], sections: {}, color: sp.color })))
  }, [session?.players])

  function addPlayer() {
    const id = crypto.randomUUID()
    setPlayers(p => [...p, { id, name: tx("Xogador {0}", p.length + 1), scores: [], sections: {}, color: COLORS[p.length % COLORS.length] }])
  }
  // Na mesa é doado tocar a papeleira sen querer: se ten puntos, pregunta antes
  async function removePlayer(id) {
    const pl = players.find(x => x.id === id)
    const hasPoints = pl && (pl.scores.length > 0 || Object.values(pl.sections || {}).some(v => v !== '' && v != null))
    if (hasPoints && !(await confirmDialog(tx("Quitar a {0} e os seus puntos?", pl.name || tx("este xogador")), { confirmLabel: tx("Quitar"), danger: true }))) return
    setPlayers(p => p.filter(x => x.id !== id))
  }
  function updateName(id, name) { setPlayers(p => p.map(x => x.id === id ? { ...x, name } : x)) }

  // Modo xenérico (rondas)
  function addScore(id) {
    const val = parseInt(inputs[id] || '0')
    if (isNaN(val)) return
    setPlayers(p => p.map(x => x.id === id ? { ...x, scores: [...x.scores, val] } : x))
    setInputs(i => ({ ...i, [id]: '' }))
  }
  function undoScore(id) { setPlayers(p => p.map(x => x.id === id ? { ...x, scores: x.scores.slice(0, -1) } : x)) }

  // Anotar a rolda enteira dunha vez: cada un co que escribiu (baleiro = 0).
  // Quen ía atrasado complétase con 0 para que as roldas queden aliñadas na táboa.
  const roundCount = Math.max(0, ...players.map(p => p.scores.length))
  const pendingInputs = players.some(p => (inputs[p.id] ?? '') !== '' && !isNaN(parseInt(inputs[p.id])))
  function addRound() {
    setPlayers(p => p.map(x => {
      const v = parseInt(inputs[x.id] || '0')
      const padded = [...x.scores, ...Array(Math.max(0, roundCount - x.scores.length)).fill(0)]
      return { ...x, scores: [...padded, isNaN(v) ? 0 : v] }
    }))
    setInputs({})
  }

  // Corrixir unha rolda xa anotada (tocando a cela da táboa)
  function commitEdit() {
    if (!editCell) return
    const v = parseInt(editCell.value)
    if (!isNaN(v)) {
      setPlayers(p => p.map(x => {
        if (x.id !== editCell.id) return x
        const scores = [...x.scores]
        while (scores.length < editCell.i) scores.push(0)
        scores[editCell.i] = v
        return { ...x, scores }
      }))
    }
    setEditCell(null)
  }

  // Modo plantilla (seccións)
  function updateSection(playerId, sectionId, value) {
    const val = value === '' ? '' : Number(value)
    setPlayers(p => p.map(x => x.id === playerId ? { ...x, sections: { ...x.sections, [sectionId]: val } } : x))
  }

  // Outra partida cos mesmos xogadores: marcador a cero e reloxo desde agora
  function anotherMatch() {
    setPlayers(p => p.map(x => ({ ...x, scores: [], sections: {} })))
    setInputs({})
    setActiveMatchId(null)
    setRoundStartedAt(Date.now())
    setLastSaved(null)
  }

  // Partida dun torneo: ao gardala anótase o resultado (gañador por nome; os dous ou ningún = empate)
  async function handleSaved(info) {
    setActiveMatchId(null)
    // Plan 42.2: primeira partida para alguén (aviso da 42.1) → «Que tal se entendeu?»
    const firstTime = readFirstTimers(session?.sessionId, info?.gameId || session?.game?.id)
    if (info && firstTime) { info = { ...info, firstTime }; markFirstTimeDone(session?.sessionId) }
    // Plan 34.2: o xogo queda marcado como xogado na «Orde da noite»
    setNightDone(info?.gameId || session?.game?.id, true, { winners: info?.winners, mins: info?.durationMins, matchId: info?.id })
    const link = session?.tournament
    if (!link) { setLastSaved(info); return }
    // Gardada sen rede: o torneo anótase a man cando a partida estea subida
    if (info.queued) {
      setLastSaved({ ...info, tournament: { id: link.id, name: link.name, pending: true } })
      return
    }
    const norm = s => (s || '').trim().toLowerCase()
    const won = new Set((info.winners || []).map(norm))
    const aWon = won.has(norm(link.a)), bWon = won.has(norm(link.b))
    const names = new Set(players.map(p => norm(p.name)))
    const needed = link.players || [link.a, link.b]
    if (needed.some(n => !names.has(norm(n)))) {
      toast.info(tx("Os nomes cambiaron: anota o resultado a man en Partidas → Torneos"))
      setLastSaved({ ...info, tournament: { id: link.id, name: link.name, pending: true } })
      return
    }
    // Mesa (7.3): postos polos gañadores e a puntuación; 1 contra 1: quen gañou
    const result = link.players
      ? placesFromResult(link.players, info.winners || [], info.scores || {})
      : aWon && !bWon ? 'a' : bWon && !aWon ? 'b' : 'draw'
    const { data, error, pending } = await saveTournamentResult(link.id, link.pairingId, result, info.id)
    if (!error && pending) {
      toast.info(tx("Na eliminatoria non hai empates: escolle quen pasa en Partidas → Torneos"))
      setLastSaved({ ...info, tournament: { id: link.id, name: link.name, pending: true } })
      return
    }
    if (error) {
      toast.error(tx("Non se puido anotar no torneo — faino a man en Partidas → Torneos"))
      setLastSaved({ ...info, tournament: { id: link.id, name: link.name, pending: true } })
      return
    }
    session.setTournament(null)
    setLastSaved({ ...info, tournament: { id: link.id, name: link.name, champion: data?.status === 'finished' ? data.champion : null } })
  }

  async function reset() {
    if (!(await confirmDialog(tx("Reiniciar todas as puntuacións?"), { confirmLabel: tx("Reiniciar"), danger: true }))) return
    setPlayers(p => p.map(x => ({ ...x, scores: [], sections: {} })))
    setActiveMatchId(null)
    setLastSaved(null)
  }

  const totals = players.map(p => ({
    ...p,
    total: hasSections ? calculateSectionTotal(p.sections) : p.scores.reduce((a, b) => a + b, 0),
  }))
  const maxScore = Math.max(...totals.map(p => p.total), 1)
  const sorted = [...totals].sort((a, b) => b.total - a.total)
  const hasScores = hasSections
    ? totals.some(p => Object.keys(p.sections).length > 0)
    : totals.some(p => p.scores.length > 0)

  return (
    <div className="space-y-4">
      <div className="h-1 rounded-full -mt-2 mb-1" style={{ backgroundColor: felt.border }} />

      {resumableMatch && (
        <div className="bg-xogun-accent/10 border border-xogun-accent/30 rounded-lg px-3 py-2 flex items-center gap-2 animate-fade-in">
          <Bookmark size={14} className="text-xogun-accent flex-shrink-0" />
          <p className="text-xs flex-1">{tx("Hai unha partida deste xogo gardada para continuar.")}</p>
          <button onClick={resumeMatch} className="text-xogun-accent text-xs font-medium hover:underline flex-shrink-0">{tx("Retomar")}</button>
          <button onClick={dismissResumable} className="text-xogun-muted hover:text-xogun-text flex-shrink-0 p-1 -m-1" aria-label={tx("Pechar")}><X size={13} /></button>
        </div>
      )}

      {lastSaved && (
        <div className="bg-xogun-accent/10 border border-xogun-accent/30 rounded-xl p-3 animate-fade-in" role="status">
          <div className="flex items-start gap-2">
            <CheckCircle2 size={16} className="text-xogun-accent flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{lastSaved.queued ? tx("Partida gardada no móbil") : tx("Partida gardada")}{lastSaved.gameName ? ` · ${lastSaved.gameName}` : ''}</p>
              {lastSaved.queued && (
                <p className="text-xogun-muted text-xs">{tx("Sen conexión: subirase a Partidas cando volva a rede")}</p>
              )}
              {lastSaved.winners?.length > 0 && (
                <p className="text-xogun-muted text-xs truncate">🏆 {lastSaved.winners.join(', ')}</p>
              )}
              {lastSaved.tournament && (
                <p className="text-xs mt-1 flex items-center gap-1 text-xogun-accent">
                  <Swords size={11} className="flex-shrink-0" />
                  <span className="truncate">
                    {lastSaved.tournament.pending ? tx("Falta anotalo no torneo «{0}»", lastSaved.tournament.name)
                      : lastSaved.tournament.champion ? tx("Torneo «{0}» rematado · campión: {1}", lastSaved.tournament.name, lastSaved.tournament.champion)
                      : tx("Anotado no torneo «{0}»", lastSaved.tournament.name)}
                  </span>
                </p>
              )}
            </div>
            <button onClick={() => setLastSaved(null)} aria-label={tx("Pechar")}
              className="text-xogun-muted hover:text-xogun-text flex-shrink-0 -m-1 p-1"><X size={14} /></button>
          </div>
          <div className="flex gap-2 mt-2.5">
            <button onClick={anotherMatch} className="btn-primary flex-1 flex items-center justify-center gap-1.5 text-xs py-2">
              <RotateCcw size={12} /> {tx("Outra partida")}
            </button>
            {lastSaved.tournament ? (
              <Link to={`/partidas?torneo=${lastSaved.tournament.id}`}
                className="btn-secondary flex-1 flex items-center justify-center gap-1 text-xs py-2">
                {tx("Ver o torneo")} <ChevronRight size={12} />
              </Link>
            ) : (
            <Link to={lastSaved.id ? `/partidas?partida=${lastSaved.id}` : '/partidas'}
              className="btn-secondary flex-1 flex items-center justify-center gap-1 text-xs py-2">
              {tx("Ver en Partidas")} <ChevronRight size={12} />
            </Link>
            )}
          </div>
          {lastSaved.scores && (
            <ShareMatchButton className="mt-2 text-xs text-xogun-accent hover:underline flex items-center gap-1.5 min-h-[32px]" data={{
              gameName: lastSaved.gameName,
              date: lastSaved.date,
              durationMins: lastSaved.durationMins,
              photoUrl: lastSaved.photoUrl,
              players: Object.entries(lastSaved.scores).map(([name, total]) => ({
                name, total, winner: (lastSaved.winners || []).includes(name),
              })),
            }} />
          )}
          <p className="text-xogun-muted text-[11px] mt-2">{tx("«Outra partida» mantén os xogadores e pon o marcador a cero.")}</p>
          {lastSaved.gameId && user && lastSaved.rated !== 'skip' && (
            <RateAfterMatch userId={user.id} gameId={lastSaved.gameId} gameName={lastSaved.gameName}
              rated={typeof lastSaved.rated === 'number' ? lastSaved.rated : null}
              onDone={v => setLastSaved(prev => prev ? { ...prev, rated: v } : prev)} />
          )}
          {lastSaved.gameId && user && lastSaved.firstTime?.length > 0 && (
            <FirstTimeFeedback userId={user.id} gameId={lastSaved.gameId} gameName={lastSaved.gameName}
              names={lastSaved.firstTime} value={lastSaved.understood || null}
              onDone={v => setLastSaved(prev => prev ? { ...prev, understood: v } : prev)} />
          )}
        </div>
      )}

      {session?.tournament && !lastSaved && (
        <div className="bg-xogun-accent/10 border border-xogun-accent/30 rounded-lg px-3 py-2 flex items-center gap-2 text-xs">
          <Swords size={14} className="text-xogun-accent flex-shrink-0" />
          <p className="flex-1 min-w-0">
            <span className="block truncate font-medium">{tx("Torneo «{0}»", session.tournament.name)}</span>
            <span className="block truncate text-xogun-muted">{session.tournament.players
              ? tx("Mesa: {0} · ao «Rematar partida» anótanse os postos", session.tournament.players.join(', '))
              : tx("{0} contra {1} · ao «Rematar partida» anótase o resultado", session.tournament.a, session.tournament.b)}</span>
          </p>
          <button onClick={() => session.setTournament(null)} aria-label={tx("Non anotar no torneo")}
            className="text-xogun-muted hover:text-xogun-text flex-shrink-0 -m-1 p-1"><X size={13} /></button>
        </div>
      )}

      {user && gameId && blankScores && !lastSaved && (
        <HouseRulesBanner gameId={gameId} userId={user.id} gameName={session?.game?.name} />
      )}

      {showTplHint && (
        <div className="bg-xogun-accent/10 border border-xogun-accent/30 rounded-lg px-3 py-2 animate-fade-in">
          <div className="flex items-start gap-2">
            <LayoutList size={14} className="text-xogun-accent flex-shrink-0 mt-0.5" />
            <p className="text-xs flex-1">{gameTemplates.length === 1
              ? tx("{0} ten folla de puntos: «{1}»", session.game.name, gameTemplates[0].name)
              : tx("{0} ten {1} follas de puntos", session.game.name, gameTemplates.length)}</p>
            <button onClick={() => { setTplHintHidden(true); rememberTemplate(gameId, null) }} aria-label={tx("Non, rondas simples")}
              className="text-xogun-muted hover:text-xogun-text flex-shrink-0 p-1 -m-1"><X size={13} /></button>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {gameTemplates.slice(0, 3).map(t => (
              <button key={t.id} onClick={() => applyTemplate(t)}
                className="btn-primary text-xs py-1.5 px-3 max-w-full truncate">
                {gameTemplates.length === 1 ? tx("Usala") : t.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {hasSession && (
        <p className="text-xogun-muted text-xs -mt-1 flex items-center gap-1.5 flex-wrap">
          {tx("Usando xogadores da sesión activa")} {session.game ? `· ${session.game.name}` : ''}
          {hasSections && <span className="flex items-center gap-1 text-xogun-accent"><LayoutList size={10} /> {template.name}</span>}
          {hasSections && !hasScores && (
            <button onClick={() => applyTemplate(null)} className="text-xogun-muted underline hover:text-xogun-text min-h-[28px]">
              {tx("Usar rondas simples")}
            </button>
          )}
        </p>
      )}

      {/* Ranking bars */}
      {totals.some(p => p.total !== 0) && (
        <div className="space-y-2">
          {sorted.map((p, i) => (
            <div key={p.id} className="flex items-center gap-2">
              <span className="text-xogun-muted text-xs w-4 text-right">{i + 1}</span>
              <div className="flex-1 h-8 bg-xogun-surface rounded-lg overflow-hidden relative">
                <div className="h-full rounded-lg transition-all duration-500"
                  style={{ width: `${(p.total / maxScore) * 100}%`, backgroundColor: p.color + '33', borderLeft: `3px solid ${p.color}` }} />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium truncate max-w-[60%]">{p.name}</span>
                <span className="absolute right-3 top-1/2 -translate-y-1/2 font-display text-base font-bold" style={{ color: p.color }}>{p.total}</span>
              </div>
              {i === 0 && totals.length > 1 && <Trophy size={14} className="text-xogun-accent flex-shrink-0" />}
            </div>
          ))}
        </div>
      )}

      {hasSections ? (
        /* Modo plantilla: unha tarxeta por xogador con todas as seccións */
        <div className="space-y-3">
          {players.map(p => {
            const total = totals.find(x => x.id === p.id)?.total || 0
            return (
              <div key={p.id} className="card">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
                  <input className="bg-transparent text-sm font-medium flex-1 min-w-0 outline-none border-b border-transparent focus:border-xogun-accent text-xogun-text"
                    value={p.name} onChange={e => updateName(p.id, e.target.value)} aria-label={tx("Nome do xogador")} />
                  <span className="font-display text-lg font-bold flex-shrink-0" style={{ color: p.color }}>{total}</span>
                  <button onClick={() => removePlayer(p.id)} aria-label={tx("Quitar a {0}", p.name)}
                    className="text-xogun-muted hover:text-xogun-red transition-colors flex-shrink-0 p-2 -m-1"><Trash2 size={13} /></button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {sections.map(sec => (
                    <div key={sec.id}>
                      <label htmlFor={`sc-${p.id}-${sec.id}`} className="text-xogun-muted text-[10px] block mb-0.5">{sec.label}</label>
                      <input id={`sc-${p.id}-${sec.id}`} type="number" className="input py-1 text-sm"
                        value={p.sections[sec.id] ?? ''}
                        onChange={e => updateSection(p.id, sec.id, e.target.value)}
                        placeholder="0" />
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* Modo xenérico: rondas */
        <div className="space-y-2">
          {players.map(p => {
            const total = totals.find(x => x.id === p.id)?.total || 0
            return (
              <div key={p.id} className="flex items-center gap-2 p-2 rounded-xl border border-xogun-border bg-xogun-surface">
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
                <input className="bg-transparent text-sm font-medium flex-1 min-w-0 outline-none border-b border-transparent focus:border-xogun-accent text-xogun-text"
                  value={p.name} onChange={e => updateName(p.id, e.target.value)} aria-label={tx("Nome do xogador")} />
                <span className="font-display text-lg font-bold flex-shrink-0" style={{ color: p.color }}>{total}</span>
                <input type="number" placeholder="+/-" aria-label={tx("Puntos de {0}", p.name)}
                  className="w-16 text-center text-sm bg-xogun-card border border-xogun-border rounded-lg px-2 py-1 text-xogun-text outline-none focus:border-xogun-accent"
                  value={inputs[p.id] || ''}
                  onChange={e => setInputs(i => ({ ...i, [p.id]: e.target.value }))}
                  onKeyDown={e => e.key === 'Enter' && addScore(p.id)} />
                <button onClick={() => addScore(p.id)} aria-label={tx("Sumar a {0}", p.name)} className="w-9 h-9 rounded-lg flex items-center justify-center text-xogun-bg text-sm font-bold flex-shrink-0"
                  style={{ background: `linear-gradient(135deg, ${p.color}, ${p.color}99)` }}>+</button>
                <button onClick={() => undoScore(p.id)} disabled={p.scores.length === 0}
                  aria-label={tx("Desfacer a última de {0}", p.name)} title={tx("Desfacer")}
                  className="text-xogun-muted hover:text-xogun-text transition-colors text-sm w-7 h-9 flex items-center justify-center flex-shrink-0 disabled:opacity-30">↩</button>
                <button onClick={() => removePlayer(p.id)} aria-label={tx("Quitar a {0}", p.name)}
                  className="text-xogun-muted hover:text-xogun-red transition-colors w-7 h-9 flex items-center justify-center flex-shrink-0"><Trash2 size={13} /></button>
              </div>
            )
          })}
        </div>
      )}

      {!hasSections && players.length >= 2 && !hasScores && (
        <p className="text-xogun-muted text-[11px] -mt-2">{tx("Escribe os puntos de todos e toca «Anotar rolda», ou suma a cada un co +.")}</p>
      )}

      {/* Rondas (só modo xenérico): táboa rolda × xogador; tocar unha cela corríxea */}
      {!hasSections && hasScores && (() => {
        const rp = players.map(p => ({ rounds: p.scores }))
        // Cabeceira co primeiro nome; se dous coinciden («Xogador 1», «Xogador 2»), o nome enteiro
        const firsts = players.map(p => (p.name || '').split(' ')[0])
        const head = (p, i) => firsts.filter(f => f === firsts[i]).length > 1 ? p.name : firsts[i]
        return (
        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full text-xs tabular-nums">
            <caption className="sr-only">{tx("Puntos por rolda")}</caption>
            <thead>
              <tr className="border-b border-xogun-border">
                <th scope="col" className="text-left py-1 pr-2 text-xogun-muted font-medium">{tx("Rolda")}</th>
                {players.map((p, i) => <th key={p.id} scope="col" className="text-center px-1 font-medium" style={{ color: p.color }}><span className="block truncate max-w-[5.5rem] mx-auto">{head(p, i)}</span></th>)}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: roundCount }, (_, i) => {
                const leaders = roundLeaders(rp, i)
                return (
                <tr key={i} className="border-b border-xogun-border/30">
                  <th scope="row" className="py-0.5 pr-2 text-xogun-muted font-normal text-left">{tx("R")}{i + 1}</th>
                  {players.map((p, pi) => {
                    const editing = editCell && editCell.id === p.id && editCell.i === i
                    const val = p.scores[i]
                    return (
                      <td key={p.id} className="text-center px-0.5">
                        {editing ? (
                          <input type="number" autoFocus value={editCell.value}
                            aria-label={tx("Puntos de {0} na rolda {1}", p.name, i + 1)}
                            onChange={e => setEditCell(c => ({ ...c, value: e.target.value }))}
                            onBlur={commitEdit}
                            onKeyDown={e => { if (e.key === 'Enter') commitEdit(); if (e.key === 'Escape') { e.stopPropagation(); setEditCell(null) } }}
                            className="w-14 text-center bg-xogun-card border border-xogun-accent rounded px-1 py-0.5 text-xogun-text outline-none" />
                        ) : (
                          <button type="button" onClick={() => setEditCell({ id: p.id, i, value: val ?? '' })}
                            aria-label={tx("Corrixir os puntos de {0} na rolda {1}", p.name, i + 1)}
                            className={`w-full min-h-[28px] rounded hover:bg-xogun-surface ${leaders.includes(pi) ? 'font-bold' : 'text-xogun-text'}`}
                            style={leaders.includes(pi) ? { color: p.color } : undefined}>
                            {val ?? '—'}
                          </button>
                        )}
                      </td>
                    )
                  })}
                </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-xogun-border">
                <th scope="row" className="py-1 pr-2 text-xogun-muted font-medium text-left">{tx("Total")}</th>
                {totals.map(p => <td key={p.id} className="text-center px-1 font-display font-bold text-sm" style={{ color: p.color }}>{p.total}</td>)}
              </tr>
            </tfoot>
          </table>
          <div className="flex items-center justify-between gap-2 mt-1">
            <p className="text-xogun-muted text-[10px]">{tx("Toca un número para corrixilo.")}</p>
            {hasRoundHistory(rp) && (
              <button onClick={() => setShowChart(v => !v)} aria-expanded={showChart}
                className="text-xs text-xogun-accent hover:underline flex items-center gap-1 min-h-[28px] flex-shrink-0">
                <LineChart size={12} /> {showChart ? tx("Agochar a evolución") : tx("Ver a evolución")}
              </button>
            )}
          </div>
          {showChart && hasRoundHistory(rp) && (
            <ScoreChart className="mt-2" players={players.map(p => ({ name: p.name, color: p.color, rounds: p.scores }))} />
          )}
        </div>
        )
      })()}

      {/* Actions */}
      <div className="flex gap-2 pt-1 flex-wrap items-center">
        {!hasSections && players.length >= 2 && pendingInputs && (
          <button onClick={addRound} className="btn-primary flex items-center gap-1.5 text-xs py-1.5">
            <Plus size={12} /> {tx("Anotar rolda {0}", roundCount + 1)}
          </button>
        )}
        {!hasSections && <button onClick={addPlayer} className="btn-secondary flex items-center gap-1.5 text-xs py-1.5"><Plus size={12} /> {tx("Xogador")}</button>}
        {user && !hasSections && session?.game && (
          <button onClick={() => setShowTemplateCreator(true)} className="btn-secondary flex items-center gap-1.5 text-xs py-1.5">
            <LayoutList size={12} /> {tx("Crear plantilla")}
          </button>
        )}
        {user && hasScores && !lastSaved && (
          <button onClick={() => setShowSaveModal(true)} className="btn-primary flex items-center gap-1.5 text-xs py-1.5">
            <Flag size={12} /> {tx("Rematar partida")}
          </button>
        )}
        {user && session?.game && hasScores && !lastSaved && (
          <SaveInProgressButton players={players} totals={totals} gameId={session?.game?.id} gameName={session?.game?.name}
            matchId={activeMatchId} onSaved={setActiveMatchId} />
        )}
        {templateMsg && <span className="text-xogun-accent text-xs">{templateMsg}</span>}
        <button onClick={reset} className="btn-secondary flex items-center gap-1.5 text-xs py-1.5 ml-auto"><RotateCcw size={12} /> {tx("Reiniciar")}</button>
      </div>

      {showSaveModal && (
        <FinishMatchModal
          totals={totals} sorted={sorted}
          gameId={session?.game?.id} gameName={session?.game?.name}
          matchId={activeMatchId} startedAt={roundStartedAt || session?.startedAt}
          initialVariant={lastVariant?.gameId && lastVariant.gameId === session?.game?.id ? lastVariant : null}
          roundPlayers={hasSections ? null : totals.map(p => ({ name: p.name, color: p.color, rounds: p.scores }))}
          onClose={() => setShowSaveModal(false)}
          onSaved={info => { if (info?.variant?.gameId) setLastVariant(info.variant); handleSaved(info) }}
        />
      )}

      {showTemplateCreator && (
        <ScoreTemplateCreator
          gameId={session?.game?.id} gameName={session?.game?.name}
          onClose={() => setShowTemplateCreator(false)}
          onCreated={(created) => {
            setShowTemplateCreator(false)
            refetchPresets?.()
            // Se aínda non hai puntos, a plantilla nova úsase xa
            if (created && !hasScores) {
              applyTemplate(created)
              setTemplateMsg(tx("✓ Plantilla gardada e en uso"))
            } else {
              setTemplateMsg(tx("✓ Plantilla gardada — selecciónaa na próxima configuración de sesión"))
            }
            setTimeout(() => setTemplateMsg(''), 5000)
          }}
        />
      )}
    </div>
  )
}
