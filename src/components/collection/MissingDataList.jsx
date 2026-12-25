import { ChevronRight } from 'lucide-react'
import { tx } from '../../i18n'
import { missingOf } from '../../lib/missingData'

const LABELS = {
  cover: () => tx("Sen portada"),
  players: () => tx("Sen xogadores"),
  duration: () => tx("Sen duración"),
  guide: () => tx("Sen explicación nin vídeo"),
}

/**
 * Plan 43.1 · Lista de «Faltan datos» en «A miña colección»: cada xogo co que lle falta
 * e «Completar», que abre o formulario da ficha (na sección «Como se xoga» se só falta iso
 * ou se o filtro é o das explicacións). Tocar o nome abre a ficha.
 */
export default function MissingDataList({ games, guideIds, filter, isAdmin, onOpen, onComplete }) {
  return (
    <>
      <p className="text-[11px] text-xogun-muted mb-3">
        {isAdmin
          ? tx("Toca «Completar» para encher o que falta na ficha.")
          : tx("Toca «Completar» para encher o que falta; un admin revisa os cambios antes de publicalos.")}
      </p>
      <ul className="space-y-2">
        {games.map(game => {
          const kinds = missingOf(game, guideIds)
          const toGuide = filter === 'guide' || (kinds.length === 1 && kinds[0] === 'guide')
          return (
            <li key={game.id} className="card flex items-center gap-3 py-2.5">
              {game.images?.[0]
                ? <img src={game.images[0]} alt="" loading="lazy" decoding="async" className="w-11 h-11 rounded-lg object-cover flex-shrink-0" />
                : <span className="w-11 h-11 rounded-lg bg-xogun-surface flex items-center justify-center flex-shrink-0 text-xl" aria-hidden="true">🎲</span>}
              <div className="flex-1 min-w-0">
                <button type="button" onClick={() => onOpen(game)} className="block max-w-full text-sm font-medium truncate text-left hover:text-xogun-accent">
                  {game.name}
                </button>
                <span className="flex flex-wrap gap-1 mt-1">
                  {kinds.map(k => (
                    <span key={k} className={`text-[10px] px-1.5 py-0.5 rounded border ${k === 'guide' ? 'border-xogun-accent/40 text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted'}`}>
                      {LABELS[k]()}
                    </span>
                  ))}
                </span>
              </div>
              <button type="button" onClick={() => onComplete(game, toGuide)}
                aria-label={tx("Completar {0}", game.name)}
                className="flex items-center gap-0.5 text-xs text-xogun-accent flex-shrink-0 py-2 pl-2 hover:underline">
                {tx("Completar")} <ChevronRight size={14} aria-hidden="true" />
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
