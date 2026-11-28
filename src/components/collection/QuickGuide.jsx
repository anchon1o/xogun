import { useState } from 'react'
import { BookOpen, Package, RotateCw, Flag, Lightbulb, FileText, Youtube, ExternalLink, ChevronDown, Play, Search } from 'lucide-react'

export const GUIDE_SECTIONS = [
  { field: 'guide_setup', label: 'Preparación',        icon: Package,   hint: 'Que se reparte, como se monta a mesa, quen empeza' },
  { field: 'guide_turn',  label: 'O teu turno',        icon: RotateCw,  hint: 'Que podes facer na túa quenda, en orde' },
  { field: 'guide_end',   label: 'Fin e quen gaña',    icon: Flag,      hint: 'Cando remata a partida e como se conta' },
  { field: 'guide_tips',  label: 'Dúbidas e consellos', icon: Lightbulb, hint: 'Regras que sempre se esquecen, trucos' },
]

export function youtubeId(url) {
  const m = String(url || '').match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/)
  return m ? m[1] : null
}

export function youtubeSearchUrl(name) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} como se xoga reglas`)}`
}

// Vídeo dentro da app: primeiro só a miniatura; o reprodutor cárgase ao tocar
export function VideoEmbed({ video }) {
  const [playing, setPlaying] = useState(false)
  const id = youtubeId(video?.url)
  if (!id) {
    return (
      <a href={video.url} target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs flex items-center gap-1.5 w-fit">
        <Youtube size={13} /> {video.title || 'Vídeo'} <ExternalLink size={11} />
      </a>
    )
  }
  return (
    <div className="rounded-lg overflow-hidden border border-xogun-border bg-black aspect-video relative">
      {playing ? (
        <iframe className="absolute inset-0 w-full h-full" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={video.title || 'Vídeo'} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      ) : (
        <button onClick={() => setPlaying(true)} className="absolute inset-0 w-full h-full group" aria-label={`Reproducir ${video.title || 'vídeo'}`}>
          <img src={`https://img.youtube.com/vi/${id}/hqdefault.jpg`} alt="" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="w-14 h-14 rounded-full bg-xogun-accent/90 text-xogun-bg flex items-center justify-center shadow-lg"><Play size={24} fill="currentColor" /></span>
          </span>
          <span className="absolute left-0 right-0 bottom-0 px-3 py-2 bg-gradient-to-t from-black/80 text-left text-white text-xs truncate">{video.title || 'Como se xoga'}</span>
        </button>
      )}
    </div>
  )
}

export function hasGuide(game) {
  return GUIDE_SECTIONS.some(s => game?.[s.field]?.trim())
}

// Texto simple: as liñas que empezan por "- " ou "• " son puntos; o resto, parágrafos
function GuideText({ text }) {
  const blocks = []
  let list = null
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) { list = null; continue }
    const item = line.match(/^[-•*]\s+(.*)$/) || line.match(/^\d+[.)]\s+(.*)$/)
    if (item) {
      if (!list) { list = []; blocks.push({ list }) }
      list.push(item[1])
    } else {
      list = null
      blocks.push({ p: line })
    }
  }
  return (
    <div className="space-y-1.5 text-sm text-xogun-text leading-relaxed">
      {blocks.map((b, i) => b.list
        ? <ul key={i} className="list-disc pl-5 space-y-0.5">{b.list.map((li, j) => <li key={j}>{li}</li>)}</ul>
        : <p key={i}>{b.p}</p>)}
    </div>
  )
}

// Guía rápida + manual + vídeo de como se xoga. compact = versión para Ferramentas.
export default function QuickGuide({ game, onEdit, compact = false }) {
  const filled = GUIDE_SECTIONS.filter(s => game?.[s.field]?.trim())
  const [open, setOpen] = useState(() => Object.fromEntries(filled.map((s, i) => [s.field, !compact || i === 0])))
  const tutorial = (game?.videos || []).find(v => v.type === 'tutorial' || v.type === 'quick') || game?.videos?.[0]

  if (!filled.length && !game?.rules_url && !tutorial) {
    return (
      <div className="card border-dashed text-center py-5 space-y-3">
        <BookOpen size={20} className="mx-auto text-xogun-muted" />
        <p className="text-sm text-xogun-muted">Este xogo aínda non ten vídeo nin guía.</p>
        <div className="flex flex-wrap justify-center gap-2">
          {game?.name && (
            <a href={youtubeSearchUrl(game.name)} target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs flex items-center gap-1.5">
              <Search size={13} /> Buscar vídeo en YouTube
            </a>
          )}
          {onEdit && <button onClick={onEdit} className="btn-secondary text-xs">Engadir vídeo ou guía</button>}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {!compact && (
        <div className="flex items-center justify-between">
          <p className="label mb-0 flex items-center gap-1.5"><BookOpen size={12} /> Guía rápida</p>
          {onEdit && <button onClick={onEdit} className="text-xogun-accent text-xs hover:underline">Editar</button>}
        </div>
      )}

      {tutorial && <VideoEmbed video={tutorial} />}

      <div className="flex flex-wrap gap-2">
        {game.rules_url && (
          <a href={game.rules_url} target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs flex items-center gap-1.5">
            <FileText size={13} /> Manual <ExternalLink size={11} />
          </a>
        )}
        {!tutorial && game?.name && (
          <a href={youtubeSearchUrl(game.name)} target="_blank" rel="noopener noreferrer" className="btn-ghost text-xs flex items-center gap-1.5">
            <Search size={13} /> Buscar vídeo en YouTube
          </a>
        )}
      </div>

      {filled.map(s => {
        const Icon = s.icon
        const isOpen = open[s.field]
        return (
          <div key={s.field} className="card p-0 overflow-hidden">
            <button onClick={() => setOpen(o => ({ ...o, [s.field]: !o[s.field] }))}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-left">
              <Icon size={15} className="text-xogun-accent flex-shrink-0" />
              <span className="text-sm font-medium flex-1">{s.label}</span>
              <ChevronDown size={14} className={`text-xogun-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && <div className="px-3 pb-3 -mt-1"><GuideText text={game[s.field]} /></div>}
          </div>
        )
      })}
    </div>
  )
}
