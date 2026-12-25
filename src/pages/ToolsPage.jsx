import { useState, useRef, useEffect, Suspense } from 'react'
import { useAppConfig } from '../contexts/AppConfigContext'
import { useAuth } from '../contexts/AuthContext'
import { useGameSession } from '../contexts/GameSessionContext'
import { useToolPresets } from '../hooks/useToolPresets'
import SessionSetup from '../components/tools/SessionSetup'
import NightPlan from '../components/tools/NightPlan'
import FirstTimeBanner from '../components/tools/FirstTimeBanner'
import FullscreenButton from '../components/shared/FullscreenButton'
import WidgetErrorBoundary from '../components/shared/WidgetErrorBoundary'
import { Gamepad2, X, ChevronDown, Users, Save, Bookmark, BookOpen } from 'lucide-react'
import { useWakeLock } from '../hooks/useWakeLock'
import { supabase } from '../lib/supabase'
import QuickGuide from '../components/collection/QuickGuide'
import { HouseRulesView } from '../components/collection/HouseRules'
import { tx } from '../i18n'
import useEscapeKey from '../hooks/useEscapeKey'
import lazyPage from '../lib/lazyPage'

// Cada ferramenta descárgase ao abrila (e, despois de amosar a páxina, as demais en segundo plano
// para que queden na caché e funcionen sen rede na mesa)
const toolLoaders = []
function lazyTool(load) { toolLoaders.push(load); return lazyPage(load) }
const DiceWidget = lazyTool(() => import('../components/tools/DiceWidget'))
const ScoreWidget = lazyTool(() => import('../components/tools/ScoreWidget'))
const TimerWidget = lazyTool(() => import('../components/tools/TimerWidget'))
const TurnWidget = lazyTool(() => import('../components/tools/TurnWidget'))
const MusicWidget = lazyTool(() => import('../components/tools/MusicWidget'))
const FirstPlayerWidget = lazyTool(() => import('../components/tools/FirstPlayerWidget'))
const ResourceBankWidget = lazyTool(() => import('../components/tools/ResourceBankWidget'))
const ObjectiveCounterWidget = lazyTool(() => import('../components/tools/ObjectiveCounterWidget'))
const MatchNotesWidget = lazyTool(() => import('../components/tools/MatchNotesWidget'))
const TeamGeneratorWidget = lazyTool(() => import('../components/tools/TeamGeneratorWidget'))
const RoleDealerWidget = lazyTool(() => import('../components/tools/RoleDealerWidget'))
const SoundboardWidget = lazyTool(() => import('../components/tools/SoundboardWidget'))
const CharacterSheetWidget = lazyTool(() => import('../components/tools/CharacterSheetWidget'))
const SocialGameLauncherWidget = lazyTool(() => import('../components/tools/SocialGameLauncherWidget'))
const WavelengthLauncherWidget = lazyTool(() => import('../components/tools/WavelengthLauncherWidget'))
const Top10LauncherWidget = lazyTool(() => import('../components/tools/Top10LauncherWidget'))
function preloadTools() { toolLoaders.forEach(load => { load().catch(() => {}) }) }

function ToolLoading() {
  return (
    <div className="flex items-center justify-center py-10" role="status" aria-live="polite">
      <span className="w-5 h-5 rounded-full border-2 border-xogun-border border-t-xogun-accent animate-spin" aria-hidden="true" />
      <span className="sr-only">{tx("Cargando…")}</span>
    </div>
  )
}

// Guía rápida do xogo da sesión, a man durante a partida
function GuideModal({ gameId, onClose }) {
  const { user } = useAuth()
  const [game, setGame] = useState(null)
  useEscapeKey(onClose)
  useEffect(() => {
    supabase.from('games')
      .select('*')
      .eq('id', gameId).single()
      .then(({ data }) => setGame(data))
  }, [gameId])
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal max-w-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="font-display text-lg text-xogun-accent flex items-center gap-2"><BookOpen size={16} /> {game?.name || tx("Guía")}</h2>
          <button onClick={onClose} aria-label={tx("Pechar")}><X size={18} className="text-xogun-muted" /></button>
        </div>
        <div className="p-4 max-h-[70vh] overflow-y-auto">
          {user && <HouseRulesView gameId={gameId} userId={user.id} />}
          {game ? <QuickGuide game={game} compact /> : <p className="text-xogun-muted text-sm">{tx("Cargando…")}</p>}
        </div>
      </div>
    </div>
  )
}

// Ferramentas abertas, lembradas por sesión de partida
function loadActiveTools(sessionId) {
  try {
    const saved = JSON.parse(localStorage.getItem('xogun.tools.active') || 'null')
    if (!saved || saved.sid !== (sessionId || 'libre') || !saved.ids?.length) return null
    return new Set(saved.ids)
  } catch { return null }
}

const ALL_WIDGETS = [
  { id: 'dice',       label: tx("Dados"),        emoji: '🎲', component: DiceWidget },
  { id: 'scoreboard', label: tx("Marcador"),     emoji: '🏆', component: ScoreWidget },
  { id: 'timer',      label: tx("Temporizador"), emoji: '⏱️', component: TimerWidget },
  { id: 'turns',      label: tx("Turnos"),       emoji: '🔄', component: TurnWidget },
  { id: 'music',      label: tx("Música"),       emoji: '🎵', component: MusicWidget },
  { id: 'soundboard', label: tx("Sons"),         emoji: '🔊', component: SoundboardWidget },
  { id: 'resource_bank',      label: tx("Banco de recursos"), emoji: '🏦', component: ResourceBankWidget },
  { id: 'objective_counter',  label: tx("Obxectivos"),        emoji: '✅', component: ObjectiveCounterWidget },
  { id: 'match_notes',        label: tx("Notas"),             emoji: '📝', component: MatchNotesWidget },
  { id: 'team_generator',     label: tx("Equipos"),           emoji: '👥', component: TeamGeneratorWidget },
  { id: 'role_dealer',        label: tx("Roles"),             emoji: '🎴', component: RoleDealerWidget },
  { id: 'character_sheet',    label: tx("Personaxes"),        emoji: '📜', component: CharacterSheetWidget },
  { id: 'social_game_launcher', label: tx("Xogo social"),     emoji: '🐺', component: SocialGameLauncherWidget },
  { id: 'wavelength_launcher',  label: tx("Escala"),          emoji: '🎯', component: WavelengthLauncherWidget },
  { id: 'top10_launcher',       label: tx("Top 10"),          emoji: '🔟', component: Top10LauncherWidget },
  { id: 'first_player', label: tx("Xogador inicial"), emoji: '🎯', component: FirstPlayerWidget },
]

// Breakpoints: móbil (<768), táboa/iPad vertical (768–1100 en columna única), escritorio (>1100 en grid)
function useLayoutMode() {
  const [mode, setMode] = useState(getMode())
  function getMode() {
    const w = window.innerWidth
    if (w < 768) return 'mobile'
    if (w < 1100) return 'stacked'
    return 'desktop'
  }
  useEffect(() => {
    const h = () => setMode(getMode())
    window.addEventListener('resize', h)
    return () => window.removeEventListener('resize', h)
  }, [])
  return mode
}

function SavePresetModal({ onSave, onClose }) {
  const [name, setName] = useState('')
  useEscapeKey(onClose)
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal max-w-xs" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="font-display text-sm text-xogun-accent">{tx("Gardar preset")}</h3>
          <button onClick={onClose} aria-label={tx("Pechar")}><X size={18} className="text-xogun-muted" /></button>
        </div>
        <div className="p-4 space-y-3">
          <p className="text-xogun-muted text-xs">{tx("Gardarase a configuración actual de ferramentas para este xogo.")}</p>
          <input className="input" placeholder={tx("Nome do preset (ex: Catán rápido)")} value={name} onChange={e => setName(e.target.value)} autoFocus />
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="btn-secondary">{tx("Cancelar")}</button>
          <button onClick={() => name.trim() && onSave(name.trim())} disabled={!name.trim()} className="btn-primary disabled:opacity-50">{tx("Gardar")}</button>
        </div>
      </div>
    </div>
  )
}

function TabbedView({ widgets, allWidgets, activeIds, onToggle, tall, initialId }) {
  const [active, setActive] = useState(() => Math.max(0, widgets.findIndex(w => w.id === initialId)))
  const [showConfig, setShowConfig] = useState(false)
  useEscapeKey(() => setShowConfig(false), showConfig)
  const startX = useRef(null)
  const containerRef = useRef(null)

  useEffect(() => { if (active >= widgets.length) setActive(Math.max(0, widgets.length - 1)) }, [widgets.length])

  function onTouchStart(e) { startX.current = e.touches[0].clientX }
  function onTouchEnd(e) {
    if (startX.current === null) return
    const dx = e.changedTouches[0].clientX - startX.current
    if (Math.abs(dx) < 40) return
    if (dx < 0) setActive(a => Math.min(a + 1, widgets.length - 1))
    else setActive(a => Math.max(a - 1, 0))
    startX.current = null
  }

  const ActiveComponent = widgets[active]?.component

  return (
    <div ref={containerRef} className={`flex flex-col bg-xogun-bg ${tall ? '' : 'rounded-2xl border border-xogun-border overflow-hidden'}`}
      style={tall ? { height: 'calc(100vh - 3.5rem)' } : {}}>
      <div className="flex items-center bg-xogun-surface border-b border-xogun-border">
        <div className="flex flex-1 overflow-x-auto">
          {widgets.map((w, i) => (
            <button key={w.id} onClick={() => setActive(i)}
              className={`flex-1 min-w-[64px] py-2.5 text-xs font-medium transition-colors flex flex-col items-center gap-0.5
                ${active === i ? 'text-xogun-accent border-b-2 border-xogun-accent' : 'text-xogun-muted'}`}>
              <span className="text-lg leading-none">{w.emoji}</span>
              <span className="text-[10px]">{w.label}</span>
            </button>
          ))}
        </div>
        <FullscreenButton containerRef={containerRef} className="px-2 py-2.5 flex-shrink-0" />
        <button onClick={() => setShowConfig(true)} className="px-3 py-2.5 text-xogun-muted flex-shrink-0" aria-label={tx("Escoller ferramentas")}>
          <ChevronDown size={16} />
        </button>
      </div>

      {showConfig && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setShowConfig(false)}>
          <div className="modal max-w-xs" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="font-display text-sm text-xogun-accent">{tx("Ferramentas activas")}</h3>
              <button onClick={() => setShowConfig(false)} aria-label={tx("Pechar")}><X size={18} className="text-xogun-muted" /></button>
            </div>
            <div className="p-4 flex flex-col gap-2">
              {allWidgets.map(w => (
                <label key={w.id} className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeIds.has(w.id)} onChange={() => onToggle(w.id)} className="accent-xogun-accent" />
                  <span className="text-sm">{w.emoji} {w.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className={`flex-1 overflow-y-auto overflow-x-hidden p-4 ${tall ? '' : 'min-h-[420px]'}`} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {ActiveComponent ? (
          <WidgetErrorBoundary key={widgets[active]?.id} label={widgets[active]?.label}>
            <Suspense fallback={<ToolLoading />}><ActiveComponent /></Suspense>
          </WidgetErrorBoundary>
        ) : <p className="text-xogun-muted text-center py-10 text-sm">{tx("Ningunha ferramenta activada. Toca a frecha arriba para elixir.")}</p>}
      </div>
      {widgets.length > 0 && (
        <div className="flex justify-center gap-2 py-2 bg-xogun-surface border-t border-xogun-border">
          {widgets.map((w, i) => (
            <button key={w.id} onClick={() => setActive(i)} aria-label={w.label} aria-current={i === active ? 'true' : undefined}
              className={`rounded-full transition-all duration-200 ${i === active ? 'w-5 h-2 bg-xogun-accent' : 'w-2 h-2 bg-xogun-border'}`} />
          ))}
        </div>
      )}
    </div>
  )
}

function WidgetCard({ w, onToggle }) {
  const containerRef = useRef(null)
  const Component = w.component
  return (
    <div ref={containerRef} className="bg-xogun-card border border-xogun-border rounded-2xl overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-xogun-border bg-xogun-card">
        <span className="font-display text-sm text-xogun-accent">{w.emoji} {w.label}</span>
        <div className="flex items-center gap-2">
          <FullscreenButton containerRef={containerRef} />
          <button onClick={() => onToggle(w.id)} aria-label={tx("Pechar {0}", w.label)} className="text-xogun-muted hover:text-xogun-red transition-colors text-lg leading-none px-1">×</button>
        </div>
      </div>
      <div className="p-4 flex-1 overflow-auto bg-xogun-card">
        <WidgetErrorBoundary label={w.label}>
          <Suspense fallback={<ToolLoading />}><Component /></Suspense>
        </WidgetErrorBoundary>
      </div>
    </div>
  )
}

function GridView({ widgets, allWidgets, activeIds, onToggle }) {
  return (
    <div>
      <div className="flex gap-1.5 flex-wrap mb-5">
        {allWidgets.map(w => (
          <button key={w.id} onClick={() => onToggle(w.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${!activeIds.has(w.id) ? 'border-xogun-border text-xogun-muted opacity-50' : 'border-xogun-border text-xogun-text hover:border-xogun-accent'}`}>
            {w.emoji} {w.label}
          </button>
        ))}
      </div>
      {widgets.length === 0 ? (
        <p className="text-xogun-muted text-sm text-center py-10">{tx("Selecciona polo menos unha ferramenta arriba.")}</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {widgets.map(w => <WidgetCard key={w.id} w={w} onToggle={onToggle} />)}
        </div>
      )}
    </div>
  )
}

export default function ToolsPage() {
  const { isToolEnabled } = useAppConfig()
  const { user, profile } = useAuth()
  const session = useGameSession()
  const layoutMode = useLayoutMode()
  const [showSetup, setShowSetup] = useState(!session?.hasActiveSession)
  const [activeIds, setActiveIds] = useState(() => loadActiveTools(session?.sessionId) || new Set(['dice', 'scoreboard']))
  const [showGuide, setShowGuide] = useState(false)
  const [focusTool, setFocusTool] = useState(null)

  // Pantalla sempre acesa mentres estás nas ferramentas
  useWakeLock(true)
  // Descarga o resto das ferramentas cando o navegador estea libre
  useEffect(() => {
    const idle = window.requestIdleCallback || (cb => setTimeout(cb, 1500))
    const cancel = window.cancelIdleCallback || clearTimeout
    const id = idle(preloadTools)
    return () => cancel(id)
  }, [])
  useEffect(() => {
    try { localStorage.setItem('xogun.tools.active', JSON.stringify({ sid: session?.sessionId || 'libre', ids: [...activeIds] })) } catch { /* sen almacenamento */ }
  }, [activeIds, session?.sessionId])
  // Se xa había ferramentas gardadas para esta sesión, non se pisan co preset
  const [presetsLoaded, setPresetsLoaded] = useState(() => !!loadActiveTools(session?.sessionId))
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')

  const { presets, createPreset } = useToolPresets(session?.game?.id, user?.id)

  useEffect(() => {
    if (!presetsLoaded && presets.length > 0 && presets[0].config?.tools) {
      setActiveIds(new Set(presets[0].config.tools))
      setPresetsLoaded(true)
    }
  }, [presets, presetsLoaded])

  const allWidgets = ALL_WIDGETS.filter(w => isToolEnabled(w.id))
  const widgets = allWidgets.filter(w => activeIds.has(w.id))

  function toggle(id) {
    setActiveIds(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  function endSession() {
    session?.clearSession()
    setPresetsLoaded(false)
    setShowSetup(true)
  }

  async function savePreset(name) {
    const { error } = await createPreset(user.id, name, { tools: [...activeIds] })
    setShowSaveModal(false)
    if (!error) {
      setSaveMsg(profile?.is_admin ? tx("Preset gardado") : tx("Preset enviado para aprobación"))
      setTimeout(() => setSaveMsg(''), 3000)
    } else {
      setSaveMsg(tx("Erro ao gardar o preset"))
      setTimeout(() => setSaveMsg(''), 3000)
    }
  }

  // Plan 34.2: empezar un xogo da «Orde da noite» abre o Marcador
  function startFromNight() {
    setActiveIds(prev => new Set([...prev, 'scoreboard']))
    setPresetsLoaded(true)
    setFocusTool('scoreboard')
    setShowSetup(false)
  }

  if (showSetup) {
    return (
      <>
        <NightPlan onStart={startFromNight} defaultOpen />
        <SessionSetup
          onDone={() => setShowSetup(false)}
          onSkip={() => setShowSetup(false)}
        />
      </>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <h1 className="section-title">{tx("Ferramentas de partida")}</h1>
          <p className="section-subtitle flex items-center gap-2 flex-wrap">
            {session?.game && <span>🎲 {session.game.name}</span>}
            {session?.players?.length > 0 && (
              <span className="flex items-center gap-1"><Users size={11} /> {session.players.map(p => p.name).join(', ')}</span>
            )}
            {!session?.game && !session?.players?.length && tx("Utilidades para as túas sesións de xogo")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {saveMsg && <span className="text-xogun-accent text-xs">{saveMsg}</span>}
          {session?.game?.id && (
            <button onClick={() => setShowGuide(true)} className="btn-secondary flex items-center gap-1.5 text-xs">
              <BookOpen size={13} /> {tx("Guía")}
            </button>
          )}
          {user && session?.game && (
            <button onClick={() => setShowSaveModal(true)} className="btn-ghost flex items-center gap-1.5 text-xs">
              <Save size={13} /> {tx("Gardar preset")}
            </button>
          )}
          {presets.length > 0 && (
            <span className="btn-ghost flex items-center gap-1.5 text-xs cursor-default">
              <Bookmark size={13} /> {presets.length} preset{presets.length > 1 ? 's' : ''}
            </span>
          )}
          <button onClick={endSession} className="btn-ghost flex items-center gap-1.5 text-xs">
            <Gamepad2 size={13} /> {tx("Nova sesión")}
          </button>
        </div>
      </div>

      <NightPlan onStart={startFromNight} />
      {user && session?.game?.id && <FirstTimeBanner onGuide={() => setShowGuide(true)} />}

      {layoutMode === 'desktop' ? (
        <GridView widgets={widgets} allWidgets={allWidgets} activeIds={activeIds} onToggle={toggle} />
      ) : (
        <TabbedView key={session?.sessionId || 'libre'} widgets={widgets} allWidgets={allWidgets} activeIds={activeIds} onToggle={toggle} tall={layoutMode === 'mobile'} initialId={focusTool} />
      )}

      {showGuide && session?.game?.id && <GuideModal gameId={session.game.id} onClose={() => setShowGuide(false)} />}
      {showSaveModal && <SavePresetModal onSave={savePreset} onClose={() => setShowSaveModal(false)} />}
    </div>
  )
}
