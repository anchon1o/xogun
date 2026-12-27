import { useState, useEffect, useRef, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useMatches } from '../hooks/useMatches'
import { exportMatchesToCSV, csvFilename } from '../lib/exportMatches'
import { scrollBehavior } from '../lib/motion'
import { Plus, Calendar, Clock, Trophy, Users, Download, Pencil, StickyNote, X, Dices, LineChart, RotateCcw, UserX } from 'lucide-react'
import ScoreChart from '../components/matches/ScoreChart'
import { roundsFromMatchPlayers, hasRoundHistory } from '../lib/scoreRounds'
import EditMatchModal from '../components/matches/EditMatchModal'
import { MatchPhotoThumb } from '../components/matches/MatchPhoto'
import ShareMatchButton from '../components/matches/ShareMatchButton'
import { MatchExpansionsLine, useGameNames } from '../components/matches/MatchExpansions'
import PendingMatches from '../components/matches/PendingMatches'
import Leaderboard from '../components/matches/Leaderboard'
import Tournaments from '../components/matches/Tournaments'
import { useGroups } from '../hooks/useGroups'
import GameDetail from '../components/collection/GameDetail'
import { supabase } from '../lib/supabase'
import SearchInput from '../components/shared/SearchInput'
import { normalizeText } from '../hooks/useGames'
import { inPeriod, periodOptions, periodLabel, periodFileLabel } from '../lib/matchPeriod'
import { useGameSession } from '../contexts/GameSessionContext'
import { confirmDialog } from '../components/shared/ConfirmHost'
import { useToast } from '../contexts/ToastContext'
import { tx, locale } from '../i18n'
import { unlinkMeFromMatch, matchLink } from '../lib/matchNotify'
import { notifyUser } from '../hooks/useNotifications'

// Claves para os filtros: o xogo polo seu id (ou o nome se non está no catálogo)
// e a persoa polo nome amosado (igual ca nas estatísticas da ficha).
const gameKey = m => m.game_id || (m.game_name ? `n:${m.game_name}` : '')
const gameLabel = m => m.game_name || m.games?.name || tx("Sen xogo")
const playerName = p => p.profiles?.display_name || p.guest_name || tx("Convidado")
const personKey = p => playerName(p).trim().toLowerCase()

export default function MatchesPage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const { matches, loading, refetch } = useMatches(user?.id)
  const [activeTab, setActiveTab] = useState('finished')
  const [editing, setEditing] = useState(null)
  // ?partida=<id> (desde «Ver en Partidas» do Marcador): resalta e leva a esa partida
  const [params] = useSearchParams()
  const highlightId = params.get('partida')
  const scrolledRef = useRef(null)
  // ?xogo=<id> (desde a ficha): abre xa filtrado por ese xogo
  const [gameFilter, setGameFilter] = useState(() => params.get('xogo') || '')
  const [personFilter, setPersonFilter] = useState('')
  // Plan 31.1: período ('' | d30 | d90 | yAAAA | mAAAA-MM) e busca de texto
  const [periodFilter, setPeriodFilter] = useState('')
  const [search, setSearch] = useState('')
  const gameSession = useGameSession()
  const toast = useToast()
  const [detail, setDetail] = useState(null)
  // Partida coa gráfica de roldas aberta (15.1)
  const [chartId, setChartId] = useState(null)
  const { groups } = useGroups(user?.id)
  const [groupFilter, setGroupFilter] = useState('')
  const group = groups.find(g => g.id === groupFilter) || null
  const isRanking = activeTab === 'ranking'
  const isTournaments = activeTab === 'tournaments'
  // ?torneo=<id> (desde o Marcador): abre ese torneo
  const tournamentId = params.get('torneo')
  useEffect(() => { if (tournamentId) setActiveTab('tournaments') }, [tournamentId])
  useEffect(() => {
    const g = params.get('xogo')
    if (g) { setGameFilter(g); setActiveTab('finished') }
  }, [params])
  useEffect(() => {
    if (!highlightId || scrolledRef.current === highlightId || loading) return
    const target = matches.find(m => m.id === highlightId)
    if (!target) return
    if (target.status !== 'finished') setActiveTab('all')
    if (!params.get('xogo')) { setGameFilter(''); setPersonFilter('') }
    setPeriodFilter(''); setSearch('')
    scrolledRef.current = highlightId
    requestAnimationFrame(() => {
      document.getElementById(`partida-${highlightId}`)?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' })
    })
  }, [highlightId, matches, loading])

  const byTab = matches.filter(m => {
    if (activeTab === 'planned')  return m.status === 'planned'
    if (activeTab === 'finished' || activeTab === 'ranking') return m.status === 'finished'
    return true
  })

  // Opcións dos filtros (de todas as partidas visibles), ordenadas por uso
  const { gameOptions, personOptions } = useMemo(() => {
    const games = new Map(), people = new Map()
    for (const m of matches) {
      const gk = gameKey(m)
      if (gk) games.set(gk, { key: gk, label: gameLabel(m), n: (games.get(gk)?.n || 0) + 1 })
      for (const p of m.match_players || []) {
        const pk = personKey(p)
        if (pk) people.set(pk, { key: pk, label: playerName(p), n: (people.get(pk)?.n || 0) + 1 })
      }
    }
    const sort = a => [...a.values()].sort((x, y) => y.n - x.n || x.label.localeCompare(y.label, locale))
    return { gameOptions: sort(games), personOptions: sort(people) }
  }, [matches])
  const periods = useMemo(() => periodOptions(byTab), [matches, activeTab])

  const q = normalizeText(search)
  const matchesSearch = m => !q || normalizeText([
    gameLabel(m), m.notes, ...(m.match_players || []).map(playerName),
  ].filter(Boolean).join(' ')).includes(q)
  const filtered = byTab.filter(m =>
    (!gameFilter || gameKey(m) === gameFilter) &&
    (!personFilter || (m.match_players || []).some(p => personKey(p) === personFilter)) &&
    inPeriod(m, periodFilter) && matchesSearch(m))
  const hasFilters = !!(gameFilter || personFilter || periodFilter || q)
  const clearFilters = () => { setGameFilter(''); setPersonFilter(''); setPeriodFilter(''); setSearch('') }
  // Na clasificación non se filtra por persoa (filtrase por grupo) nin por texto
  const rankingMatches = byTab.filter(m => (!gameFilter || gameKey(m) === gameFilter) && inPeriod(m, periodFilter))

  // Plan 31.2: «Xogar outra vez» = sesión nova en Ferramentas co mesmo xogo e
  // os mesmos xogadores; o Marcador pon só a folla de puntos lembrada para ese xogo
  async function playAgain(m) {
    const names = [...new Set((m.match_players || []).map(p => playerName(p).trim()).filter(Boolean))]
    if (gameSession?.hasActiveSession && !(await confirmDialog(tx("Hai unha sesión aberta en Ferramentas. Empezar esta no seu lugar?"), { confirmLabel: tx("Empezar"), cancelLabel: tx("Cancelar") }))) return
    const game = m.game_id ? { id: m.game_id, name: m.games?.name || m.game_name || '', images: m.games?.images || [] } : null
    const sid = gameSession.startSession(game, names.length ? names : [tx("Xogador 1")])
    // Abrir directamente co Marcador (igual ca as partidas de torneo)
    try { localStorage.setItem('xogun.tools.active', JSON.stringify({ sid, ids: ['scoreboard'] })) } catch { /* sen almacenamento */ }
    if (names.length < 2) toast.info(tx("Engade en Ferramentas os xogadores que faltan"))
    navigate('/ferramentas')
  }

  // Resumo das partidas rematadas que se ven: total, tempo, xogo máis xogado e vitorias
  // Nomes das expansións usadas nas partidas (28.1)
  const getExpName = useGameNames(matches.flatMap(m => m.expansion_ids || []))
  const summary = useMemo(() => {
    const done = filtered.filter(m => m.status === 'finished')
    if (!done.length) return null
    const games = new Map(), people = new Map()
    let minutes = 0
    for (const m of done) {
      minutes += m.duration_mins || 0
      const gk = gameKey(m)
      if (gk) games.set(gk, { label: gameLabel(m), n: (games.get(gk)?.n || 0) + 1 })
      for (const p of m.match_players || []) {
        const k = personKey(p)
        const r = people.get(k) || { name: playerName(p), played: 0, wins: 0 }
        r.played++
        if (p.winner) r.wins++
        people.set(k, r)
      }
    }
    const top = [...games.values()].sort((a, b) => b.n - a.n)[0]
    const ranking = [...people.values()].filter(r => r.wins > 0)
      .sort((a, b) => b.wins - a.wins || a.played - b.played)
    return { total: done.length, minutes, top, ranking }
  }, [filtered])

  // 54.2: «Non era eu» — desligarme dunha partida que gardou outra persoa
  const [unlinking, setUnlinking] = useState(null)
  async function notMe(m) {
    const ok = await confirmDialog(
      tx("Quitarte da partida de {0}? O teu nome queda como convidado e a partida xa non contará nas túas partidas nin estatísticas.", gameLabel(m)),
      { confirmLabel: tx("Non era eu"), cancelLabel: tx("Cancelar") })
    if (!ok) return
    setUnlinking(m.id)
    const res = await unlinkMeFromMatch(m.id)
    setUnlinking(null)
    if (!res.ok) {
      toast.error(res.missing ? tx("Isto aínda non está dispoñible") : tx("Non se puido quitar — téntao de novo"))
      return
    }
    toast.success(tx("Xa non estás nesta partida"))
    const myName = profile?.display_name || user?.email?.replace('@xogun.app', '') || tx("Alguén")
    notifyUser(m.created_by, {
      type: 'match_unlinked',
      title: tx("{0} di que non estaba na partida de {1}", myName, gameLabel(m)),
      body: tx("Quedou como convidado. Se te equivocaches de persoa, lígaa noutra conta en Editar partida."),
      link: matchLink(m.id),
    }).catch(() => {})
    refetch()
  }

  async function openGame(m) {
    if (!m.game_id) return
    const { data } = await supabase.from('games').select('*').eq('id', m.game_id).maybeSingle()
    if (data) setDetail(data)
  }

  function handleExport() {
    const tabName = { finished: tx("xogadas"), planned: tx("planificadas"), all: tx("todas") }[activeTab]
    const gameName = gameFilter ? gameOptions.find(o => o.key === gameFilter)?.label : ''
    exportMatchesToCSV(filtered, csvFilename(tx("partidas"), tabName, gameName, periodFileLabel(periodFilter)))
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
        <div>
          <h1 className="section-title">{tx("Historial de partidas")}</h1>
          <p className="section-subtitle">{matches.length === 1 ? tx("1 partida rexistrada") : tx("{0} partidas rexistradas", matches.length)}</p>
        </div>
        <div className="flex gap-2">
          {!isRanking && !isTournaments && filtered.length > 0 && (
            <button onClick={handleExport} className="btn-secondary flex items-center gap-1.5 text-xs">
              <Download size={13} /> {tx("Exportar CSV")}
            </button>
          )}
          <button onClick={() => navigate('/ferramentas')} className="btn-primary flex items-center gap-1.5 text-xs">
            <Plus size={13} /> {tx("Nova partida")}
          </button>
        </div>
      </div>

      <PendingMatches userId={user?.id} onSynced={refetch} />

      {/* Tabs */}
      <div className="flex gap-3 mb-5 border-b border-xogun-border overflow-x-auto">
        {[['finished',tx("Xogadas")],['ranking',tx("Clasificación")],['tournaments',tx("Torneos")],['planned',tx("Planificadas")],['all',tx("Todas")]].map(([id, label]) => (
          <button key={id} onClick={() => setActiveTab(id)}
            className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${activeTab === id ? 'border-xogun-accent text-xogun-accent' : 'border-transparent text-xogun-muted hover:text-xogun-text'}`}>
            {label}
          </button>
        ))}
      </div>

      {/* Filtros por xogo e por persoa */}
      {!loading && !isTournaments && matches.length > 0 && (
        <div className="grid grid-cols-2 gap-2 mb-3">
          <select aria-label={tx("Filtrar por xogo")} value={gameFilter} onChange={e => setGameFilter(e.target.value)}
            className={`input py-2 text-sm ${gameFilter ? 'border-xogun-accent/60 text-xogun-accent' : ''}`}>
            <option value="">{tx("Todos os xogos")}</option>
            {gameOptions.map(o => <option key={o.key} value={o.key}>{o.label} ({o.n})</option>)}
            {gameFilter && !gameOptions.some(o => o.key === gameFilter) && <option value={gameFilter}>{tx("Este xogo")} (0)</option>}
          </select>
          {isRanking ? (
            <select aria-label={tx("Filtrar por grupo")} value={groupFilter} onChange={e => setGroupFilter(e.target.value)}
              className={`input py-2 text-sm ${groupFilter ? 'border-xogun-accent/60 text-xogun-accent' : ''}`}>
              <option value="">{tx("Todas as persoas")}</option>
              {groups.map(g => <option key={g.id} value={g.id}>{g.emoji ? `${g.emoji} ` : ''}{g.name}</option>)}
            </select>
          ) : (
          <select aria-label={tx("Filtrar por persoa")} value={personFilter} onChange={e => setPersonFilter(e.target.value)}
            className={`input py-2 text-sm ${personFilter ? 'border-xogun-accent/60 text-xogun-accent' : ''}`}>
            <option value="">{tx("Todas as persoas")}</option>
            {personOptions.map(o => <option key={o.key} value={o.key}>{o.label} ({o.n})</option>)}
          </select>
          )}
          <select aria-label={tx("Filtrar por data")} value={periodFilter} onChange={e => setPeriodFilter(e.target.value)}
            className={`input py-2 text-sm ${isRanking ? 'col-span-2' : ''} ${periodFilter ? 'border-xogun-accent/60 text-xogun-accent' : ''}`}>
            <option value="">{tx("Calquera data")}</option>
            <option value="d30">{tx("Últimos 30 días")}</option>
            <option value="d90">{tx("Últimos 3 meses")}</option>
            {periods.months.length > 0 && (
              <optgroup label={tx("Por meses")}>
                {periods.months.map(o => <option key={o.key} value={o.key}>{o.label} ({o.n})</option>)}
              </optgroup>
            )}
            {periods.years.length > 1 && (
              <optgroup label={tx("Por anos")}>
                {periods.years.map(o => <option key={o.key} value={o.key}>{o.label} ({o.n})</option>)}
              </optgroup>
            )}
            {periodFilter && periodFilter[0] !== 'd' && ![...periods.months, ...periods.years].some(o => o.key === periodFilter) &&
              <option value={periodFilter}>{periodLabel(periodFilter)} (0)</option>}
          </select>
          {!isRanking && (
            <SearchInput value={search} onChange={setSearch} placeholder={tx("Buscar…")}
              label={tx("Buscar nas partidas (xogo, persoa ou notas)")} className="[&_input]:py-2 [&_input]:text-sm" />
          )}
        </div>
      )}

      {/* Resumo */}
      {!loading && !isRanking && !isTournaments && summary && (
        <div className="card mb-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(90px,1fr))] gap-3 flex-1">
              <div>
                <p className="font-display text-xl text-xogun-accent leading-none">{summary.total}</p>
                <p className="text-[11px] text-xogun-muted mt-1">{summary.total === 1 ? tx("partida") : tx("partidas")}</p>
              </div>
              {summary.minutes > 0 && (
                <div>
                  <p className="font-display text-xl leading-none">{summary.minutes >= 120 ? `${(Math.round(summary.minutes / 6) / 10).toLocaleString(locale)} h` : `${summary.minutes}′`}</p>
                  <p className="text-[11px] text-xogun-muted mt-1">{tx("xogando")}</p>
                </div>
              )}
              {!gameFilter && summary.top && (
                <div className="min-w-0 col-span-2 sm:col-span-1">
                  <p className="text-sm font-medium truncate flex items-center gap-1"><Dices size={13} className="text-xogun-accent flex-shrink-0" />{summary.top.label}</p>
                  <p className="text-[11px] text-xogun-muted mt-1">{tx("o máis xogado · {0}", summary.top.n)}</p>
                </div>
              )}
            </div>
            {hasFilters && (
              <button onClick={clearFilters}
                className="btn-ghost text-xs flex items-center gap-1 -mr-2 -mt-1 flex-shrink-0 min-h-[36px]">
                <X size={13} /> {tx("Quitar filtros")}
              </button>
            )}
          </div>
          {summary.ranking.length > 0 && (
            <div>
              <p className="text-[11px] text-xogun-muted mb-1.5">{tx("Vitorias")}</p>
              <div className="flex gap-1.5 flex-wrap">
                {summary.ranking.slice(0, 8).map((r, i) => (
                  <span key={r.name} className={`text-xs px-2 py-1 rounded-full border flex items-center gap-1 ${i === 0 ? 'border-xogun-accent/40 bg-xogun-accent/10 text-xogun-accent' : 'border-xogun-border text-xogun-text'}`}>
                    {i === 0 && <Trophy size={11} />}{r.name}
                    <span className="font-display font-bold">{r.wins}</span>
                    <span className="text-xogun-muted">/{r.played}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {!loading && !isRanking && !isTournaments && !summary && hasFilters && (
        <div className="flex justify-end mb-3">
          <button onClick={clearFilters} className="btn-ghost text-xs flex items-center gap-1 min-h-[36px]">
            <X size={13} /> {tx("Quitar filtros")}
          </button>
        </div>
      )}

      {isTournaments ? (
        <Tournaments userId={user?.id} groups={groups} initialId={tournamentId}
          suggestions={personOptions.map(o => o.label)} />
      ) : loading ? (
        <div className="text-center text-xogun-muted py-20">{tx("Cargando partidas...")}</div>
      ) : isRanking ? (
        <>
          {(gameFilter || groupFilter || periodFilter) && (
            <div className="flex justify-end -mt-1 mb-2">
              <button onClick={() => { setGameFilter(''); setGroupFilter(''); setPeriodFilter('') }} className="btn-ghost text-xs flex items-center gap-1 min-h-[36px]">
                <X size={13} /> {tx("Quitar filtros")}
              </button>
            </div>
          )}
          <Leaderboard matches={rankingMatches} group={group} gameFiltered={!!gameFilter}
            gameName={gameOptions.find(o => o.key === gameFilter)?.label}
            onPickGame={k => { setGameFilter(k); window.scrollTo({ top: 0, behavior: scrollBehavior() }) }}
            gameKey={gameKey} gameLabel={gameLabel} />
        </>
      ) : filtered.length === 0 && hasFilters ? (
        <div className="text-center py-12 text-xogun-muted text-sm">{tx("Ningunha partida con estes filtros.")}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-xogun-muted mb-3">{tx("Non hai partidas rexistradas aínda.")}</p>
          <button onClick={() => navigate('/ferramentas')} className="btn-primary">{tx("Ir ao Marcador")}</button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(match => (
            <div key={match.id} id={`partida-${match.id}`}
              className={`card transition-colors ${match.id === highlightId ? 'border-xogun-accent/60 bg-xogun-accent/5 ring-1 ring-xogun-accent/30' : 'hover:border-xogun-accent/30'}`}>
              <div className="flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  {match.game_id ? (
                    <button onClick={() => openGame(match)} className="font-medium text-sm text-left hover:text-xogun-accent underline-offset-2 hover:underline">
                      {gameLabel(match)}
                    </button>
                  ) : (
                    <h3 className="font-medium text-sm">{gameLabel(match)}</h3>
                  )}
                  <div className="flex gap-3 text-xogun-muted text-xs mt-1 flex-wrap">
                    {match.planned_at && (
                      <span className="flex items-center gap-1"><Calendar size={10} />{new Date(match.planned_at).toLocaleDateString(locale)}</span>
                    )}
                    {match.finished_at && !match.planned_at && (
                      <span className="flex items-center gap-1"><Calendar size={10} />{new Date(match.finished_at).toLocaleDateString(locale)}</span>
                    )}
                    {match.duration_mins && (
                      <span className="flex items-center gap-1"><Clock size={10} />{match.duration_mins} min</span>
                    )}
                    {match.match_players?.length > 0 && (
                      <span className="flex items-center gap-1"><Users size={10} />{match.match_players.length === 1 ? tx("1 xogador") : tx("{0} xogadores", match.match_players.length)}</span>
                    )}
                  </div>
                  {match.match_players?.length > 0 && (
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {[...match.match_players]
                        .sort((a, b) => (b.score?.total || 0) - (a.score?.total || 0))
                        .map(p => (
                        <span key={p.id} className="text-xs px-2 py-0.5 rounded-full border flex items-center gap-1"
                          style={{ borderColor: p.player_color + '66', color: p.player_color }}>
                          {p.profiles?.display_name || p.guest_name || tx("Convidado")}
                          {typeof p.score?.total === 'number' && <span className="font-display font-bold">{p.score.total}</span>}
                          {p.winner && '🏆'}
                        </span>
                      ))}
                    </div>
                  )}
                  {(() => {
                    const rp = roundsFromMatchPlayers(match.match_players || [], playerName)
                    if (!hasRoundHistory(rp)) return null
                    const open = chartId === match.id
                    return (
                      <div className="mt-2">
                        <button onClick={() => setChartId(open ? null : match.id)} aria-expanded={open}
                          className="text-xs text-xogun-accent hover:underline flex items-center gap-1 min-h-[28px]">
                          <LineChart size={12} /> {open ? tx("Agochar a evolución") : tx("Ver a evolución ({0} roldas)", Math.max(...rp.map(p => p.rounds.length)))}
                        </button>
                        {open && <ScoreChart players={rp} className="mt-1 max-w-md" />}
                      </div>
                    )
                  })()}
                  <MatchExpansionsLine ids={match.expansion_ids} baseName={match.games?.name || match.game_name}
                    getName={getExpName} className="mt-2" />
                  {match.photo_url && (
                    <MatchPhotoThumb url={match.photo_url} className="mt-2 w-28 h-20"
                      alt={tx("Foto da mesa: {0}", gameLabel(match))} />
                  )}
                  {match.notes && (
                    <p className="text-xogun-muted text-xs mt-2 flex items-start gap-1 whitespace-pre-line">
                      <StickyNote size={11} className="mt-0.5 flex-shrink-0" />{match.notes}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                <span className={`badge flex-shrink-0 ${match.status === 'finished' ? 'border-green-500/30 text-green-400' : match.status === 'planned' ? 'border-xogun-accent/30 text-xogun-accent' : 'border-xogun-border text-xogun-muted'}`}>
                  {match.status === 'finished' ? tx("Rematada") : match.status === 'planned' ? tx("Planificada") : tx("En curso")}
                </span>
                {match.status === 'finished' && (
                  <ShareMatchButton iconOnly className="-mr-2" data={{
                    gameName: gameLabel(match),
                    date: match.finished_at || match.started_at || match.created_at,
                    durationMins: match.duration_mins,
                    photoUrl: match.photo_url,
                    players: (match.match_players || []).map(p => ({
                      name: playerName(p),
                      total: typeof p.score?.total === 'number' ? p.score.total : null,
                      winner: !!p.winner,
                    })),
                  }} />
                )}
                {match.status === 'finished' && (match.game_id || match.match_players?.length > 0) && (
                  <button onClick={() => playAgain(match)} aria-label={tx("Xogar outra vez: {0}", gameLabel(match))}
                    title={tx("Xogar outra vez")}
                    className="w-9 h-9 -mr-2 flex items-center justify-center rounded-lg text-xogun-muted hover:text-xogun-accent">
                    <RotateCcw size={14} />
                  </button>
                )}
                {match.status === 'finished' && match.created_by !== user?.id
                  && (match.match_players || []).some(p => p.user_id === user?.id) && (
                  <button onClick={() => notMe(match)} disabled={unlinking === match.id}
                    aria-label={tx("Non era eu: quitarme da partida")} title={tx("Non era eu")}
                    className="w-9 h-9 -mr-2 flex items-center justify-center rounded-lg text-xogun-muted hover:text-xogun-red disabled:opacity-40">
                    <UserX size={14} />
                  </button>
                )}
                {match.created_by === user?.id && (
                  <button onClick={() => setEditing(match)} aria-label={tx("Editar partida")}
                    className="w-9 h-9 -mr-2 flex items-center justify-center rounded-lg text-xogun-muted hover:text-xogun-accent">
                    <Pencil size={14} />
                  </button>
                )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <EditMatchModal match={editing} onClose={() => setEditing(null)}
          onSaved={refetch} onDeleted={refetch} />
      )}
      {detail && <GameDetail game={detail} onClose={() => setDetail(null)} canEdit={false} />}
    </div>
  )
}
