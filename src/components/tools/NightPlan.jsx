import { useState } from 'react'
import { Moon, Play, Check, ChevronUp, ChevronDown, X, ArrowUp } from 'lucide-react'
import ImagePreview from '../shared/ImagePreview'
import { useGameSession } from '../../contexts/GameSessionContext'
import { useToast } from '../../contexts/ToastContext'
import { confirmDialog } from '../shared/ConfirmHost'
import { useNight, nextNightGame, setNightDone, removeNightGame, moveNightGameUp, clearNight } from '../../lib/nightPlan'
import { tx } from '../../i18n'
import NightSummary from './NightSummary'

// Plan 34.2 «Orde da noite» (Ferramentas): os xogos escollidos en «Que xogamos?»
// en orde; marcar os xogados (o Marcador márcaos ao gardar a partida) e cun
// toque empezar o seguinte cos mesmos xogadores, directamente no Marcador.
export default function NightPlan({ onStart, defaultOpen = false }) {
  const night = useNight()
  const session = useGameSession()
  const toast = useToast()
  const [open, setOpen] = useState(defaultOpen)
  if (!night) return null

  const done = new Set(night.done)
  const next = nextNightGame(night)
  const current = session?.game?.id
  const nDone = night.games.filter(g => done.has(g.id)).length

  async function play(g) {
    const names = session?.players?.length ? session.players.map(p => p.name) : night.players
    if (session?.hasActiveSession) {
      const msg = session.game?.name
        ? tx("Pecharase a sesión de «{0}». Empezar «{1}» cos mesmos xogadores?", session.game.name, g.name)
        : tx("Empezar «{0}» cos mesmos xogadores?", g.name)
      if (!(await confirmDialog(msg, { confirmLabel: tx("Empezar"), cancelLabel: tx("Cancelar") }))) return
    }
    const sid = session.startSession({ id: g.id, name: g.name, images: g.images || [] }, names.length ? names : [tx("Xogador 1")])
    onStart?.(sid)
    if (names.length < 2) toast.info(tx("Engade os xogadores que faltan"))
  }

  async function clearAll() {
    if (await confirmDialog(tx("Borrar a orde da noite?"), { danger: true, confirmLabel: tx("Borrar"), cancelLabel: tx("Cancelar") })) clearNight()
  }

  const nextIsCurrent = next && next.id === current

  return (
    <div className="card mb-4 border-xogun-accent/40 p-3">
      <div className="flex items-center gap-2">
        <Moon size={16} className="text-xogun-accent flex-shrink-0" aria-hidden="true" />
        <button onClick={() => setOpen(o => !o)} aria-expanded={open} className="flex-1 min-w-0 text-left">
          <span className="block font-display text-sm text-xogun-accent">{tx("Orde da noite")}</span>
          <span className="block text-[11px] text-xogun-muted truncate">
            {next ? tx("{0} de {1} xogados", nDone, night.games.length) : tx("Noite completa: {0} xogos 🎉", night.games.length)}
            {next && !open && ` · ${nextIsCurrent ? tx("Agora: {0}", next.name) : tx("Seguinte: {0}", next.name)}`}
          </span>
        </button>
        {next && !nextIsCurrent && (
          <button onClick={() => play(next)} className="btn-primary text-xs flex items-center gap-1 px-3 py-2 flex-shrink-0"
            aria-label={tx("Xogar a {0}", next.name)}>
            <Play size={13} /> {tx("Xogar")}
          </button>
        )}
        <button onClick={() => setOpen(o => !o)} className="p-2 -m-1 text-xogun-muted flex-shrink-0"
          aria-label={open ? tx("Agochar a lista") : tx("Ver a lista")}>
          {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {!next && !open && <NightSummary night={night} complete />}

      {open && (
        <>
          <ol className="mt-3 space-y-1.5">
            {night.games.map((g, i) => {
              const isDone = done.has(g.id)
              const isNow = g.id === current && !isDone
              return (
                <li key={g.id} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${isNow ? 'bg-xogun-accent/10 border border-xogun-accent/40' : ''}`}>
                  <button onClick={() => setNightDone(g.id, !isDone)} aria-pressed={isDone}
                    aria-label={isDone ? tx("Desmarcar «{0}» como xogado", g.name) : tx("Marcar «{0}» como xogado", g.name)}
                    className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs flex-shrink-0 ${isDone ? 'bg-xogun-accent border-xogun-accent text-xogun-bg' : 'border-xogun-border text-xogun-muted'}`}>
                    {isDone ? <Check size={14} /> : i + 1}
                  </button>
                  <ImagePreview src={g.images?.[0]} alt="" size={32} className="rounded flex-shrink-0" fallbackIcon="🎲" />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm truncate ${isDone ? 'line-through text-xogun-muted' : ''}`}>{g.name}</p>
                    {(isNow || g.mins) && (
                      <p className="text-[11px] text-xogun-muted">
                        {isNow && <span className="text-xogun-accent">{tx("Agora")}</span>}
                        {isNow && g.mins ? ' · ' : ''}{g.mins ? `~${g.mins} min` : ''}
                      </p>
                    )}
                  </div>
                  {!isDone && i > 0 && (
                    <button onClick={() => moveNightGameUp(g.id)} className="p-1.5 text-xogun-muted hover:text-xogun-text flex-shrink-0"
                      aria-label={tx("Subir «{0}»", g.name)}><ArrowUp size={14} /></button>
                  )}
                  {!isDone && !isNow && (
                    <button onClick={() => play(g)} className="p-1.5 text-xogun-accent flex-shrink-0"
                      aria-label={tx("Xogar a {0}", g.name)}><Play size={15} /></button>
                  )}
                  <button onClick={() => removeNightGame(g.id)} className="p-1.5 text-xogun-muted hover:text-xogun-red flex-shrink-0"
                    aria-label={tx("Quitar «{0}» da orde", g.name)}><X size={14} /></button>
                </li>
              )
            })}
          </ol>
          <NightSummary night={night} complete={!next} />
          <div className="flex items-center justify-between gap-2 mt-2">
            <p className="text-[11px] text-xogun-muted">{tx("Ao gardar a partida no Marcador márcase como xogado.")}</p>
            <button onClick={clearAll} className="text-xs text-xogun-muted hover:text-xogun-red flex-shrink-0">{tx("Borrar a orde")}</button>
          </div>
        </>
      )}
    </div>
  )
}
