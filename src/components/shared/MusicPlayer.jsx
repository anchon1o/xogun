import { useState, useEffect } from 'react'
import { Music, X, Square, Volume2 } from 'lucide-react'
import { ambient, MOODS } from '../../lib/ambient'
import { tx } from '../../i18n'

// Botón flotante de música de fondo. Segue soando aínda que cambies de páxina.
export default function MusicPlayer() {
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(null)
  const [volume, setVolume] = useState(() => {
    try { return parseFloat(localStorage.getItem('xogun.music.vol')) || 0.6 } catch { return 0.6 }
  })

  useEffect(() => { ambient.setVolume(volume); try { localStorage.setItem('xogun.music.vol', String(volume)) } catch {} }, [volume])
  useEffect(() => () => ambient.stop(), [])

  function toggle(id) {
    if (playing === id) { ambient.stop(); setPlaying(null); return }
    ambient.volume = volume
    ambient.play(id)
    setPlaying(id)
  }

  const current = MOODS.find(m => m.id === playing)

  return (
    <div className="fixed left-3 bottom-[76px] md:left-5 md:bottom-5 z-30 flex flex-col items-start gap-2">
      {open && (
        <div className="card p-3 w-64 shadow-2xl animate-fade-in">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium flex items-center gap-1.5"><Music size={14} className="text-xogun-accent" /> {tx("Música de fondo")}</p>
            <button onClick={() => setOpen(false)} className="btn-ghost p-1" aria-label={tx("Pechar")}><X size={14} /></button>
          </div>
          <div className="grid grid-cols-1 gap-1">
            {MOODS.map(m => (
              <button key={m.id} onClick={() => toggle(m.id)}
                className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-sm transition-colors ${playing === m.id ? 'bg-xogun-accent/20 text-xogun-accent' : 'hover:bg-xogun-surface'}`}>
                <span className="text-lg">{m.emoji}</span>
                <span className="flex-1">{m.label}<span className="block text-[10px] text-xogun-muted">{m.hint}</span></span>
                {playing === m.id && <Square size={12} />}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 mt-3 text-xs text-xogun-muted">
            <Volume2 size={14} />
            <input type="range" min="0" max="1" step="0.05" value={volume} onChange={e => setVolume(parseFloat(e.target.value))} className="flex-1 accent-[var(--xogun-accent)]" />
          </label>
          <p className="text-[10px] text-xogun-muted mt-2">{tx("Xérase no momento: nunca se repite igual.")}</p>
        </div>
      )}
      <button onClick={() => setOpen(o => !o)} aria-label={tx("Música de fondo")}
        className={`w-11 h-11 rounded-full shadow-xl flex items-center justify-center border transition-colors
          ${playing ? 'bg-xogun-accent text-xogun-bg border-xogun-accent' : 'bg-xogun-card text-xogun-muted border-xogun-border hover:text-xogun-accent'}`}>
        {current ? <span className="text-lg">{current.emoji}</span> : <Music size={18} />}
      </button>
    </div>
  )
}
