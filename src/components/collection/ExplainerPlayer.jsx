import { useState, useEffect, useRef, useCallback } from 'react'
import { X, Pause, Play, Volume2, VolumeX, ChevronLeft, ChevronRight, FileText, Youtube, RotateCcw } from 'lucide-react'
import { GUIDE_SECTIONS, parseGuide, slideSeconds } from './explainer'
import ExplainerArt, { Highlight } from './ExplainerArt'
import { hasLayout } from './TableLayout'
import useEscapeKey from '../../hooks/useEscapeKey'
import { tx } from '../../i18n'

// Explicación «como se xoga» en formato historias: pantallas curtas que avanzan soas,
// con iconas grandes e frases breves. Pódese escoitar (voz do navegador).
export default function ExplainerPlayer({ game, startAt = 0, onClose, onVideo }) {
  const slides = GUIDE_SECTIONS
    .filter(s => game?.[s.field]?.trim())
    .map(s => ({ ...s, items: parseGuide(game[s.field]) }))
  const total = slides.length + 1 // + pantalla final
  const [index, setIndex] = useState(Math.min(startAt, slides.length))
  const [paused, setPaused] = useState(false)
  const [voice, setVoice] = useState(() => { try { return localStorage.getItem('xogun.voice') === '1' } catch { return false } })
  const [progress, setProgress] = useState(0)
  const holdRef = useRef(false)
  const startRef = useRef(performance.now())
  const elapsedRef = useRef(0)

  const isEnd = index >= slides.length
  const slide = slides[index]
  const duration = slide ? slideSeconds(slide) * 1000 : 0

  const go = useCallback(i => {
    window.speechSynthesis?.cancel()
    setIndex(Math.max(0, Math.min(i, slides.length)))
    setProgress(0); elapsedRef.current = 0; startRef.current = performance.now()
  }, [slides.length])

  // Avance automático (só sen voz; con voz avanza cando remata de falar)
  useEffect(() => {
    if (isEnd || paused || voice) return
    let raf
    startRef.current = performance.now() - elapsedRef.current
    const tick = now => {
      const el = now - startRef.current
      elapsedRef.current = el
      setProgress(Math.min(1, el / duration))
      if (el >= duration) { go(index + 1); return }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [index, paused, voice, isEnd, duration, go])

  // Narración
  useEffect(() => {
    const synth = window.speechSynthesis
    if (!voice || !synth || isEnd || paused) { synth?.cancel(); return }
    const text = `${slide.label}. ${slide.items.join('. ')}`
    const u = new SpeechSynthesisUtterance(text)
    const voices = synth.getVoices()
    const pref = game?.guide_lang === 'es' ? ['es', 'gl'] : ['gl', 'es']
    const v = voices.find(x => x.lang?.toLowerCase().startsWith(pref[0])) || voices.find(x => x.lang?.toLowerCase().startsWith(pref[1]))
    if (v) u.voice = v
    u.lang = v?.lang || (game?.guide_lang === 'es' ? 'es-ES' : 'gl-ES')
    u.rate = 1.02
    const started = performance.now()
    const est = Math.max(3000, text.split(/\s+/).length * 380)
    let raf
    const tick = () => { setProgress(Math.min(0.98, (performance.now() - started) / est)); raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    u.onend = () => { cancelAnimationFrame(raf); setTimeout(() => go(index + 1), 600) }
    synth.cancel(); synth.speak(u)
    return () => { cancelAnimationFrame(raf); u.onend = null; synth.cancel() }
  }, [voice, index, paused, isEnd]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => window.speechSynthesis?.cancel(), [])

  useEscapeKey(onClose)
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'ArrowRight') go(index + 1)
      else if (e.key === 'ArrowLeft') go(index - 1)
      else if (e.key === ' ') { e.preventDefault(); setPaused(p => !p) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, go])

  function toggleVoice() {
    const v = !voice
    setVoice(v)
    try { localStorage.setItem('xogun.voice', v ? '1' : '0') } catch { /* nada */ }
  }

  // Tocar á esquerda = atrás, á dereita = adiante; manter premido = pausa
  function onPointerDown() { holdRef.current = false; window.__xogunHold = setTimeout(() => { holdRef.current = true; setPaused(true) }, 350) }
  function onPointerUp(e) {
    clearTimeout(window.__xogunHold)
    if (holdRef.current) { setPaused(false); return }
    const x = e.clientX / window.innerWidth
    go(x < 0.33 ? index - 1 : index + 1)
  }

  const cover = game?.images?.[0]
  const Icon = slide?.icon

  return (
    <div className="fixed inset-0 z-[80] bg-black text-white flex flex-col select-none" role="dialog" aria-modal="true" aria-label={tx("Como se xoga {0}", game?.name)}>
      {cover && <div className="absolute inset-0 bg-cover bg-center opacity-25 blur-2xl scale-110" style={{ backgroundImage: `url(${cover})` }} />}
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/60 to-black/90" />

      {/* Barras de progreso */}
      <div className="relative z-10 flex gap-1 px-3 pt-[max(12px,env(safe-area-inset-top))]">
        {Array.from({ length: total }, (_, i) => (
          <div key={i} className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden">
            <div className="h-full bg-xogun-accent" style={{ width: i < index ? '100%' : i === index ? `${(isEnd ? 1 : progress) * 100}%` : '0%' }} />
          </div>
        ))}
      </div>

      {/* Cabeceira */}
      <div className="relative z-10 flex items-center gap-3 px-4 py-3">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] uppercase tracking-widest text-white/60">{tx("Como se xoga")}</p>
          <p className="font-display text-lg truncate">{game?.name}</p>
        </div>
        <button onClick={toggleVoice} className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center" aria-label={voice ? tx("Silenciar voz") : tx("Escoitar")}>
          {voice ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <button onClick={() => setPaused(p => !p)} className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center" aria-label={paused ? tx("Continuar") : tx("Pausa")}>
          {paused ? <Play size={18} /> : <Pause size={18} />}
        </button>
        <button onClick={onClose} className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center" aria-label={tx("Pechar")}><X size={20} /></button>
      </div>

      {/* Contido */}
      <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-5 pb-8 md:px-20"
        onPointerDown={isEnd ? undefined : onPointerDown} onPointerUp={isEnd ? undefined : onPointerUp}>
        {!isEnd ? (
          <div key={index} className="w-full max-w-5xl h-full flex flex-col justify-center md:grid md:grid-cols-2 md:items-center gap-4 md:gap-10 animate-fade-in">
            {/* Ilustración */}
            <div className={`${slide.field === 'guide_setup' && hasLayout(game) && !game?.guide_images?.guide_setup ? 'h-[46vh] md:h-[62vh]' : 'h-[32vh] md:h-[52vh]'} flex items-center justify-center flex-shrink-0`}>
              <ExplainerArt field={slide.field} game={game} items={slide.items} />
            </div>
            {/* Texto */}
            <div className="min-h-0 overflow-y-auto">
              <div className="flex items-center gap-3 mb-4">
                <span className="w-12 h-12 rounded-2xl bg-xogun-accent text-xogun-bg flex items-center justify-center flex-shrink-0 shadow-lg">
                  <Icon size={24} strokeWidth={2.2} />
                </span>
                <div>
                  <p className="text-xs text-white/60">{index + 1} de {slides.length}</p>
                  <h2 className="font-display text-2xl sm:text-4xl leading-tight">{slide.label}</h2>
                </div>
              </div>
              {slide.field === 'guide_theme' ? (
                <p className="text-xl sm:text-2xl leading-snug text-white/95"><Highlight text={slide.items.join(' ')} /></p>
              ) : (
                <ol className="space-y-2.5">
                  {slide.items.map((it, i) => (
                    <li key={i} className="flex gap-3 items-start text-lg sm:text-2xl leading-snug animate-fade-in" style={{ animationDelay: `${i * 0.35}s`, animationFillMode: 'both' }}>
                      <span className="mt-0.5 w-7 h-7 rounded-full bg-xogun-accent text-xogun-bg text-sm flex items-center justify-center flex-shrink-0 font-bold">{i + 1}</span>
                      <span><Highlight text={it} /></span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        ) : (
          <div className="w-full max-w-md text-center space-y-6 animate-fade-in">
            <p className="text-6xl" aria-hidden="true">🎲</p>
            <h2 className="font-display text-3xl">{tx("A xogar!")}</h2>
            <div className="flex flex-col gap-2">
              {game.rules_url && (
                <a href={game.rules_url} target="_blank" rel="noopener noreferrer" className="btn-secondary justify-center flex items-center gap-2 py-3"><FileText size={16} /> {tx("Ler o manual")}</a>
              )}
              {onVideo && (
                <button onClick={() => { onClose(); onVideo() }} className="btn-secondary justify-center flex items-center gap-2 py-3"><Youtube size={16} /> {tx("Ver un vídeo")}</button>
              )}
              <button onClick={() => go(0)} className="btn-ghost justify-center flex items-center gap-2"><RotateCcw size={14} /> {tx("Volver ver")}</button>
              <button onClick={onClose} className="btn-primary justify-center py-3">{tx("Pechar")}</button>
            </div>
          </div>
        )}
      </div>

      {/* Frechas para ordenador */}
      <button onClick={() => go(index - 1)} disabled={index === 0} aria-label={tx("Anterior")}
        className="hidden md:flex absolute left-4 top-1/2 z-10 w-12 h-12 rounded-full bg-white/10 items-center justify-center disabled:opacity-0"><ChevronLeft /></button>
      {!isEnd && (
        <button onClick={() => go(index + 1)} aria-label={tx("Seguinte")}
          className="hidden md:flex absolute right-4 top-1/2 z-10 w-12 h-12 rounded-full bg-white/10 items-center justify-center"><ChevronRight /></button>
      )}
      {paused && !isEnd && <p className="absolute bottom-6 inset-x-0 text-center text-xs text-white/60 z-10">{tx("En pausa · toca para seguir")}</p>}
    </div>
  )
}
