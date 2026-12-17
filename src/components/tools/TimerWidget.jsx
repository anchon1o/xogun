import { useState, useEffect, useRef } from 'react'
import { Play, Pause, RefreshCw, Plus, Bell, BellOff } from 'lucide-react'
import { useToolState } from '../../hooks/useToolState'
import { tx } from '../../i18n'
import { playTimerAlarm, unlockAudio } from '../../lib/soundEffects'

const PRESETS = [
  { label: '30s', secs: 30 },
  { label: '1m', secs: 60 },
  { label: '2m', secs: 120 },
  { label: '5m', secs: 300 },
  { label: '10m', secs: 600 },
  { label: '20m', secs: 1200 },
  { label: '30m', secs: 1800 },
]

export default function TimerWidget() {
  // Gárdase: modo, duración, tempo acumulado e cando se puxo en marcha (para seguir contando tras recargar)
  const [saved, setSaved] = useToolState('timer', { mode: 'countdown', presetSecs: 300, base: 0, startedAt: null, sound: true })
  const restoredMs = saved.startedAt ? saved.base + (Date.now() - saved.startedAt) : saved.base
  const restoredDone = saved.mode === 'countdown' && restoredMs >= saved.presetSecs * 1000

  const [mode, setMode]           = useState(saved.mode)
  const [running, setRunning]     = useState(!!saved.startedAt && !restoredDone)
  const [elapsedMs, setElapsedMs] = useState(restoredDone ? saved.presetSecs * 1000 : restoredMs)     // tempo transcorrido dende o inicio (cronómetro) ou consumido (conta atrás)
  const [presetSecs, setPresetSecs] = useState(saved.presetSecs)
  const [showCustom, setShowCustom] = useState(false)
  const [customMin, setCustomMin] = useState('')
  const [customSec, setCustomSec] = useState('')
  const [sound, setSound] = useState(saved.sound !== false)
  const soundRef = useRef(sound)
  soundRef.current = sound

  const rafRef = useRef(null)
  const startTsRef = useRef(null)      // timestamp (performance.now) de inicio do tramo actual
  const baseElapsedRef = useRef(restoredDone ? saved.presetSecs * 1000 : restoredMs)     // ms acumulados antes do tramo actual (para pausas)

  // Garda o estado cando cambia (non en cada fotograma)
  useEffect(() => {
    setSaved({
      mode, presetSecs, sound,
      base: running ? baseElapsedRef.current : elapsedMs,
      startedAt: running ? Date.now() : null,
    })
  }, [running, mode, presetSecs, sound]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!running) { cancelAnimationFrame(rafRef.current); return }
    startTsRef.current = performance.now()
    function tick() {
      const now = performance.now()
      const currentElapsed = baseElapsedRef.current + (now - startTsRef.current)
      if (mode === 'countdown') {
        const remaining = presetSecs * 1000 - currentElapsed
        if (remaining <= 0) {
          setElapsedMs(presetSecs * 1000)
          setRunning(false)
          playTimerAlarm(soundRef.current)
          return
        }
      }
      setElapsedMs(currentElapsed)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [running, mode, presetSecs])

  function start() {
    unlockAudio()
    if (mode === 'countdown' && elapsedMs >= presetSecs * 1000) { baseElapsedRef.current = 0; setElapsedMs(0) }
    else baseElapsedRef.current = elapsedMs
    setRunning(true)
  }
  function pause() { setRunning(false); baseElapsedRef.current = elapsedMs }
  function reset() {
    setRunning(false); baseElapsedRef.current = 0; setElapsedMs(0)
    setSaved({ mode, presetSecs, sound, base: 0, startedAt: null })
  }
  function switchMode(m) { setRunning(false); baseElapsedRef.current = 0; setMode(m); setElapsedMs(0) }
  function selectPreset(s) { setPresetSecs(s); setRunning(false); baseElapsedRef.current = 0; setElapsedMs(0); setShowCustom(false) }

  function applyCustom() {
    const m = parseInt(customMin) || 0
    const s = parseInt(customSec) || 0
    const total = m * 60 + s
    if (total <= 0) return
    selectPreset(total)
    setCustomMin(''); setCustomSec('')
  }

  // Tempo a amosar: conta atrás = restante, cronómetro = transcorrido
  const displayMs = mode === 'countdown' ? Math.max(0, presetSecs * 1000 - elapsedMs) : elapsedMs
  const totalSecs = Math.floor(displayMs / 1000)
  const mins = Math.floor(totalSecs / 60).toString().padStart(2, '0')
  const secs = (totalSecs % 60).toString().padStart(2, '0')
  const centis = Math.floor((displayMs % 1000) / 10).toString().padStart(2, '0')

  const danger = mode === 'countdown' && totalSecs <= 30 && displayMs > 0
  const done   = mode === 'countdown' && displayMs === 0 && !running && elapsedMs > 0
  const progress = mode === 'countdown' && presetSecs > 0 ? elapsedMs / (presetSecs * 1000) : 0

  return (
    <div className="space-y-5">
      {/* Mode */}
      <div className="flex rounded-lg overflow-hidden border border-xogun-border w-fit mx-auto">
        {[['countdown', tx("Conta atrás")], ['stopwatch', tx("Cronómetro")]].map(([m, label]) => (
          <button key={m} onClick={() => switchMode(m)}
            className={`px-4 py-2 text-sm font-medium transition-colors ${mode === m ? 'bg-xogun-accent text-xogun-bg' : 'text-xogun-muted hover:text-xogun-text bg-xogun-surface'}`}>
            {label}
          </button>
        ))}
      </div>

      {/* Presets + custom */}
      {mode === 'countdown' && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5 justify-center">
            {PRESETS.map(p => (
              <button key={p.secs} onClick={() => selectPreset(p.secs)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${presetSecs === p.secs && !showCustom ? 'bg-xogun-accent text-xogun-bg' : 'bg-xogun-surface text-xogun-muted border border-xogun-border hover:border-xogun-accent'}`}>
                {p.label}
              </button>
            ))}
            <button onClick={() => setShowCustom(s => !s)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors flex items-center gap-1 ${showCustom ? 'bg-xogun-accent text-xogun-bg' : 'bg-xogun-surface text-xogun-muted border border-xogun-border hover:border-xogun-accent'}`}>
              <Plus size={11} /> {tx("Personalizado")}
            </button>
          </div>
          {showCustom && (
            <div className="flex items-center gap-2 justify-center animate-fade-in">
              <input type="number" inputMode="numeric" min={0} max={99} placeholder="min" aria-label={tx("Minutos")} value={customMin}
                onChange={e => setCustomMin(e.target.value)}
                className="input w-16 text-center" />
              <span className="text-xogun-muted text-sm">:</span>
              <input type="number" inputMode="numeric" min={0} max={59} placeholder="seg" aria-label={tx("Segundos")} value={customSec}
                onChange={e => setCustomSec(e.target.value)}
                className="input w-16 text-center" />
              <button onClick={applyCustom} className="btn-secondary text-xs px-3">{tx("Usar")}</button>
            </div>
          )}
        </div>
      )}

      {/* Circular progress + time */}
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <svg width="160" height="160" className="-rotate-90">
            <circle cx="80" cy="80" r="68" fill="none" stroke="#2e2a45" strokeWidth="8" />
            {mode === 'countdown' && (
              <circle cx="80" cy="80" r="68" fill="none"
                stroke={done ? '#d4463a' : danger ? '#d4463a' : '#c8a96e'}
                strokeWidth="8" strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 68}`}
                strokeDashoffset={`${2 * Math.PI * 68 * (1 - progress)}`}
                style={{ transition: running ? 'none' : 'stroke-dashoffset 0.3s ease, stroke 0.3s ease' }} />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`font-display text-4xl font-bold transition-colors tabular-nums ${done ? 'text-xogun-red animate-pulse' : danger ? 'text-xogun-red' : 'text-xogun-accent'}`}>
              {mins}:{secs}
            </span>
            <span className="text-xogun-muted text-xs font-mono tabular-nums mt-0.5">.{centis}</span>
            {done && <span className="text-xogun-red text-xs mt-1 font-medium">{tx("⏰ Tempo!")}</span>}
          </div>
        </div>

        {/* Controls */}
        <div className="flex gap-3 items-center">
          <button onClick={reset} aria-label={tx("Reiniciar")} title={tx("Reiniciar")} className="w-11 h-11 rounded-full bg-xogun-surface border border-xogun-border flex items-center justify-center text-xogun-muted hover:text-xogun-text transition-colors">
            <RefreshCw size={16} />
          </button>
          <button onClick={running ? pause : start} aria-label={running ? tx("Pausa") : tx("Comezar")}
            className="w-16 h-16 rounded-full flex items-center justify-center transition-colors"
            style={{ background: 'linear-gradient(135deg,#e8c766,#8a742f)', color: '#1a1508' }}>
            {running ? <Pause size={24} /> : <Play size={24} />}
          </button>
          {mode === 'countdown' ? (
            <button onClick={() => { unlockAudio(); setSound(v => !v) }} aria-pressed={sound}
              aria-label={sound ? tx("Son ao rematar: activado") : tx("Son ao rematar: desactivado")}
              title={sound ? tx("Son ao rematar: activado") : tx("Son ao rematar: desactivado")}
              className={`w-11 h-11 rounded-full bg-xogun-surface border flex items-center justify-center transition-colors ${sound ? 'border-xogun-accent/50 text-xogun-accent' : 'border-xogun-border text-xogun-muted'}`}>
              {sound ? <Bell size={16} /> : <BellOff size={16} />}
            </button>
          ) : <div className="w-11" />}
        </div>
      </div>
    </div>
  )
}
