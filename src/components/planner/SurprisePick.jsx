import { useState, useEffect, useRef } from 'react'
import { Shuffle, Check, X, Users, Clock, Star } from 'lucide-react'
import ImagePreview from '../shared/ImagePreview'
import useEscapeKey from '../../hooks/useEscapeKey'
import { prefersReducedMotion } from '../../lib/motion'
import { tx } from '../../i18n'

// Plan 34.1 «Sorpréndeme»: escolle ao chou un xogo entre os que cumpren os
// filtros de «Que xogamos?», ponderado pola puntuación do plan (nota, «Quero
// xogar», levado á quedada), cunha animación curta de caixas que pasan.
// Non repite os últimos que saíron mentres sobren outros e prefire os que aínda
// non están escollidos.

/** Escolle un elemento con peso score² (igual ca o programa). */
export function pickWeighted(list, random = Math.random) {
  if (!list.length) return null
  const weights = list.map(it => Math.pow(Math.max(0.5, it.score || 1), 2))
  let r = random() * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < list.length; i++) { r -= weights[i]; if (r <= 0) return list[i] }
  return list[list.length - 1]
}

/** Candidatos para a seguinte tirada: sen os xa vistos e, se se pode, sen os escollidos. */
export function surprisePool(items, seen, selected) {
  const fresh = items.filter(it => !seen.has(it.game.id))
  const base = fresh.length ? fresh : items
  const notChosen = base.filter(it => !selected.has(it.game.id))
  return notChosen.length ? notChosen : base
}

const SPIN_MS = 1600

export default function SurprisePick({ items, selected, onChoose, onOpen, onClose, fmtMins, playersLabel }) {
  const [shown, setShown] = useState(null)      // o que se ve agora (durante a animación cambia)
  const [result, setResult] = useState(null)    // o escollido ao rematar
  const seen = useRef(new Set())
  const timer = useRef(null)
  useEscapeKey(onClose)

  function spin() {
    clearTimeout(timer.current)
    if (seen.current.size >= items.length) seen.current = new Set(result ? [result.game.id] : [])
    const pick = pickWeighted(surprisePool(items, seen.current, selected))
    if (!pick) return
    seen.current.add(pick.game.id)
    setResult(null)
    if (prefersReducedMotion() || items.length < 2) { setShown(pick); setResult(pick); return }
    // Pasan caixas cada vez máis amodo ata parar no escollido
    const start = Date.now()
    let last = null
    const step = () => {
      const t = Date.now() - start
      if (t >= SPIN_MS) {
        setShown(pick); setResult(pick)
        try { navigator.vibrate?.(30) } catch { /* sen vibración */ }
        return
      }
      let next = items[Math.floor(Math.random() * items.length)]
      if (next === last && items.length > 1) next = items[(items.indexOf(next) + 1) % items.length]
      last = next
      setShown(next)
      timer.current = setTimeout(step, 60 + 260 * Math.pow(t / SPIN_MS, 2))
    }
    step()
  }

  useEffect(() => { spin(); return () => clearTimeout(timer.current) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const g = shown?.game
  const spinning = !result
  const already = result && selected.has(result.game.id)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal max-w-sm w-full" role="dialog" aria-modal="true" aria-labelledby="surprise-title" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="surprise-title" className="font-display text-lg text-xogun-accent flex items-center gap-2"><Shuffle size={18} /> {tx("Sorpréndeme")}</h2>
          <button onClick={onClose} className="btn-ghost p-2 -m-1" aria-label={tx("Pechar")}><X size={18} /></button>
        </div>
        <div className="p-5 flex flex-col items-center text-center gap-3" aria-live="polite">
          {g && (
            <>
              <div className={`transition-transform ${spinning ? 'scale-95 opacity-80' : 'scale-100'}`}>
                <ImagePreview src={g.images?.[0]} alt={g.name} size={140} eager className="rounded-xl shadow-lg" fallbackIcon="🎲" />
              </div>
              <p className={`font-display text-xl leading-tight ${spinning ? 'text-xogun-muted' : 'text-xogun-text'}`}>{g.name}</p>
              {result && (
                <>
                  <p className="text-xogun-muted text-xs flex flex-wrap justify-center gap-x-3 gap-y-0.5">
                    <span className="flex items-center gap-1"><Users size={11} />{playersLabel(g)}</span>
                    <span className="flex items-center gap-1"><Clock size={11} />{fmtMins(result.mins)}</span>
                    {result.rating && <span className="flex items-center gap-1 text-xogun-accent"><Star size={11} />{result.rating.avg.toFixed(1)}</span>}
                    {result.fresh && <span className="text-emerald-400">✨ {tx("Sen estrear")}</span>}
                  </p>
                  {result.wishers?.length > 0 && <p className="text-[11px] text-xogun-accent">🎯 {tx("Queren xogalo:")} {result.wishers.join(', ')}</p>}
                  <p className="text-[11px] text-xogun-muted">{tx("Lévao:")} {result.owners.join(', ')}</p>
                  <button onClick={() => onOpen(g)} className="text-xs text-xogun-accent underline-offset-2 hover:underline">{tx("Ver a ficha")}</button>
                </>
              )}
              {spinning && <p className="sr-only">{tx("Escollendo…")}</p>}
            </>
          )}
        </div>
        <div className="modal-footer flex gap-2 justify-end">
          <button onClick={spin} disabled={spinning || items.length < 2} className="btn-secondary text-sm flex items-center gap-1.5 disabled:opacity-50">
            <Shuffle size={14} /> {tx("Outro")}
          </button>
          <button onClick={() => { if (result) { onChoose(result.game.id); onClose() } }} disabled={spinning}
            className="btn-primary text-sm flex items-center gap-1.5 disabled:opacity-50">
            <Check size={14} /> {already ? tx("Xa está escollido") : tx("Escoller este")}
          </button>
        </div>
      </div>
    </div>
  )
}
