import { useState, useMemo } from 'react'
import { BookOpen, FileText, Youtube, ExternalLink, Play, Search, Sparkles, Edit2 } from 'lucide-react'
import { GUIDE_SECTIONS, hasExplainer, explainerSeconds, fmtDuration, parseGuide, localizeGuide } from './explainer'
import TableLayout, { hasLayout } from './TableLayout'
import ExplainerPlayer from './ExplainerPlayer'
import { tx } from '../../i18n'

export { GUIDE_SECTIONS }

export function youtubeId(url) {
  const m = String(url || '').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/)
  return m ? m[1] : null
}

export function youtubeSearchUrl(name) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} ${tx("como se xoga")} reglas`)}`
}

// Vídeo dentro da app: primeiro só a miniatura; o reprodutor cárgase ao tocar
export function VideoEmbed({ video, autoPlay = false }) {
  const [playing, setPlaying] = useState(autoPlay)
  const id = youtubeId(video?.url)
  if (!id) {
    return (
      <a href={video.url} target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs flex items-center gap-1.5 w-fit">
        <Youtube size={13} /> {video.title || tx("Vídeo")} <ExternalLink size={11} />
      </a>
    )
  }
  return (
    <div className="rounded-xl overflow-hidden border border-xogun-border bg-black aspect-video relative">
      {playing ? (
        <iframe className="absolute inset-0 w-full h-full" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={video.title || tx("Vídeo")} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      ) : (
        <button onClick={() => setPlaying(true)} className="absolute inset-0 w-full h-full group" aria-label={tx("Reproducir {0}", video.title || 'vídeo')}>
          <img src={`https://img.youtube.com/vi/${id}/hqdefault.jpg`} alt="" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="w-14 h-14 rounded-full bg-white/90 text-black flex items-center justify-center shadow-lg"><Play size={24} fill="currentColor" /></span>
          </span>
          <span className="absolute left-0 right-0 bottom-0 px-3 py-2 bg-gradient-to-t from-black/80 text-left text-white text-xs truncate">{video.title || tx("Vídeo")}</span>
        </button>
      )}
    </div>
  )
}

export function hasGuide(game) { return hasExplainer(game) }

// Bloque «Como se xoga»: explicación gráfica propia + vídeo + manual
export default function QuickGuide({ game: rawGame, onEdit, compact = false }) {
  const game = useMemo(() => localizeGuide(rawGame), [rawGame])
  const [player, setPlayer] = useState(null) // índice da diapositiva inicial
  const [showVideo, setShowVideo] = useState(false)
  const steps = GUIDE_SECTIONS.filter(s => game?.[s.field]?.trim())
  const explainer = hasExplainer(game)
  const videos = game?.videos || []
  const tutorial = videos.find(v => v.type === 'tutorial' || v.type === 'quick') || videos[0]
  const otherVideos = videos.filter(v => v !== tutorial)

  return (
    <div className="space-y-3">
      {explainer ? (
        <button onClick={() => setPlayer(0)}
          className="w-full rounded-2xl p-4 text-left bg-gradient-to-br from-xogun-accent/25 via-xogun-accent/10 to-transparent border border-xogun-accent/40 hover:border-xogun-accent transition-colors flex items-center gap-4">
          <span className="w-14 h-14 rounded-full bg-xogun-accent text-xogun-bg flex items-center justify-center flex-shrink-0 shadow-lg">
            <Play size={24} fill="currentColor" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-display text-lg leading-tight">{tx("Como se xoga")}</span>
            <span className="block text-xs text-xogun-muted mt-0.5">{steps.length} {tx("pasos · uns")} {fmtDuration(explainerSeconds(game))} {tx("· podes escoitalo")}</span>
          </span>
        </button>
      ) : !compact && (
        <div className="card border-dashed text-center py-4 space-y-2">
          <Sparkles size={18} className="mx-auto text-xogun-muted" />
          <p className="text-sm text-xogun-muted">{tx("Aínda non hai explicación «como se xoga» para este xogo.")}</p>
          {onEdit && <button onClick={onEdit} className="btn-secondary text-xs inline-flex items-center gap-1.5"><Edit2 size={13} /> {tx("Escribila")}</button>}
        </div>
      )}

      {explainer && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
          {steps.map((s, i) => {
            const Icon = s.icon
            const first = parseGuide(game[s.field])[0]
            return (
              <button key={s.field} onClick={() => setPlayer(i)}
                className="rounded-xl border border-xogun-border bg-xogun-surface hover:border-xogun-accent transition-colors p-2.5 text-left">
                <span className="flex items-center gap-1.5 text-[11px] text-xogun-accent font-medium"><Icon size={14} />{s.label}</span>
                {first && <span className="block text-[11px] text-xogun-muted leading-snug mt-1 line-clamp-2">{first}</span>}
              </button>
            )
          })}
        </div>
      )}

      <div className={hasLayout(game) && !compact && tutorial ? 'grid gap-3 lg:grid-cols-2 lg:items-start' : 'space-y-3'}>
        {hasLayout(game) && !compact && (
          <div className="card p-3">
            <p className="label mb-1">{tx("Disposición na mesa")}</p>
            <div className="h-64 md:h-72"><TableLayout game={game} /></div>
          </div>
        )}

        {tutorial && (
          <div className="space-y-1.5">
            {explainer && !compact && <p className="label mb-0 flex items-center gap-1.5"><Youtube size={12} /> {tx("Vídeo")}</p>}
            <VideoEmbed video={tutorial} autoPlay={showVideo} key={showVideo ? 'on' : 'off'} />
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {game?.rules_url && (
          <a href={game.rules_url} target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs flex items-center gap-1.5">
            <FileText size={13} /> {tx("Manual")} <ExternalLink size={11} />
          </a>
        )}
        {!tutorial && game?.name && (
          <a href={youtubeSearchUrl(game.name)} target="_blank" rel="noopener noreferrer" className="btn-ghost text-xs flex items-center gap-1.5">
            <Search size={13} /> {tx("Buscar vídeo en YouTube")}
          </a>
        )}
        {explainer && onEdit && !compact && (
          <button onClick={onEdit} className="btn-ghost text-xs flex items-center gap-1.5 ml-auto"><Edit2 size={13} /> {tx("Editar explicación")}</button>
        )}
      </div>

      {!compact && otherVideos.length > 0 && (
        <div className="space-y-2">
          <p className="label mb-0">{tx("Máis vídeos")}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {otherVideos.map((v, i) => <VideoEmbed key={i} video={v} />)}
          </div>
        </div>
      )}

      {!explainer && !tutorial && !game?.rules_url && compact && (
        <p className="text-xogun-muted text-sm flex items-center gap-2"><BookOpen size={14} /> {tx("Este xogo aínda non ten explicación nin vídeo.")}</p>
      )}

      {player !== null && (
        <ExplainerPlayer game={game} startAt={player} onClose={() => setPlayer(null)}
          onVideo={tutorial ? () => setShowVideo(true) : null} />
      )}
    </div>
  )
}
