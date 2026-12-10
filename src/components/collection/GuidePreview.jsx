import { Play } from 'lucide-react'
import { GUIDE_SECTIONS, parseGuide, slideSeconds, fmtDuration } from './explainer'
import ExplainerArt, { Highlight } from './ExplainerArt'
import { tx } from '../../i18n'

// Plan 2.3: vista previa en directo dunha pantalla da explicación «como se xoga» mentres se edita.
// Usa os mesmos compoñentes que ExplainerPlayer (ilustración + frases resaltadas) nun tamaño pequeno.
// onPlay(startAt) abre o reprodutor completo desde esta pantalla.
export default function GuidePreview({ game, field, onPlay }) {
  const filled = GUIDE_SECTIONS.filter(s => game?.[s.field]?.trim())
  const section = GUIDE_SECTIONS.find(s => s.field === field) || GUIDE_SECTIONS[0]
  const items = parseGuide(game?.[section.field])
  const pos = filled.findIndex(s => s.field === section.field)
  const Icon = section.icon
  const cover = game?.images?.[0]

  return (
    <div className="relative rounded-2xl overflow-hidden bg-black text-white border border-xogun-border" aria-live="polite"
      aria-label={tx("Vista previa: {0}", section.label)}>
      {cover && <div className="absolute inset-0 bg-cover bg-center opacity-25 blur-xl scale-110" style={{ backgroundImage: `url(${cover})` }} />}
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/60 to-black/90" />
      <div className="relative p-3 space-y-2">
        <div className="flex gap-1" aria-hidden="true">
          {filled.map((s, i) => (
            <div key={s.field} className={`h-0.5 flex-1 rounded-full ${i <= pos ? 'bg-xogun-accent' : 'bg-white/25'}`} />
          ))}
        </div>
        <p className="text-[10px] uppercase tracking-widest text-white/60">{tx("Vista previa")}</p>
        {items.length === 0 ? (
          <div className="py-8 text-center text-xs text-white/60">
            <Icon size={28} className="mx-auto mb-2 text-xogun-accent/70" />
            {tx("Escribe neste paso para ver como queda a pantalla.")}
          </div>
        ) : (
          <>
            <div className={`${field === 'guide_setup' ? 'h-40' : 'h-28'} flex items-center justify-center pointer-events-none`}>
              <ExplainerArt field={section.field} game={game} items={items} />
            </div>
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-xogun-accent text-xogun-bg flex items-center justify-center flex-shrink-0"><Icon size={16} strokeWidth={2.2} /></span>
              <div className="min-w-0">
                <p className="text-[10px] text-white/60">{tx("{0} de {1}", pos + 1, filled.length)} · ≈ {fmtDuration(slideSeconds({ items }))}</p>
                <p className="font-display text-base leading-tight truncate">{section.label}</p>
              </div>
            </div>
            {section.field === 'guide_theme' ? (
              <p className="text-sm leading-snug text-white/95"><Highlight text={items.join(' ')} /></p>
            ) : (
              <ol className="space-y-1">
                {items.map((it, i) => (
                  <li key={i} className="flex gap-2 items-start text-sm leading-snug">
                    <span className="mt-0.5 w-4 h-4 rounded-full bg-xogun-accent text-xogun-bg text-[10px] flex items-center justify-center flex-shrink-0 font-bold">{i + 1}</span>
                    <span className="min-w-0 break-words"><Highlight text={it} /></span>
                  </li>
                ))}
              </ol>
            )}
            {onPlay && (
              <button type="button" onClick={() => onPlay(Math.max(0, pos))}
                className="w-full mt-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs py-2 min-h-[36px] flex items-center justify-center gap-1.5">
                <Play size={13} /> {tx("Ver desde aquí")}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
