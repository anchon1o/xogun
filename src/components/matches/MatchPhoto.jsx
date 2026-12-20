import { useRef, useState } from 'react'
import { Camera, Loader2, X, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react'
import { uploadMatchPhoto } from '../../lib/coverUpload'
import { useToast } from '../../contexts/ToastContext'
import useEscapeKey from '../../hooks/useEscapeKey'
import { tx } from '../../i18n'

// Foto da mesa dunha partida (Plan 15.2). A imaxe redúcese no navegador e sóbese
// a `xogun-capas/partidas/`; a partida garda só a URL (`matches.photo_url`).

// Escoller / facer a foto (no móbil ofrece cámara ou galería). Sóbea ao momento
// e devolve a URL con onChange; onBusy avisa mentres sobe (para non gardar a medias).
export function MatchPhotoPicker({ value, onChange, onBusy }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  async function handle(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true); onBusy?.(true)
    const { url, error } = await uploadMatchPhoto(file)
    setBusy(false); onBusy?.(false)
    if (error) { toast.error(tx("Non se puido subir a foto: {0}", error)); return }
    onChange(url)
  }

  const pick = () => inputRef.current?.click()

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handle} />
      {value ? (
        <div className="flex items-center gap-3">
          <img src={value} alt={tx("Foto da mesa")} className="w-24 h-16 object-cover rounded-lg border border-xogun-border flex-shrink-0" />
          <div className="flex flex-col gap-1 min-w-0">
            <button type="button" onClick={pick} disabled={busy}
              className="text-xs text-xogun-accent hover:underline flex items-center gap-1 min-h-[28px] disabled:opacity-50">
              {busy ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
              {busy ? tx("Subindo…") : tx("Cambiar a foto")}
            </button>
            <button type="button" onClick={() => onChange(null)} disabled={busy}
              className="text-xs text-xogun-muted hover:text-xogun-red flex items-center gap-1 min-h-[28px] disabled:opacity-50">
              <X size={12} /> {tx("Quitar a foto")}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={pick} disabled={busy}
          className="btn-secondary w-full flex items-center justify-center gap-1.5 text-sm disabled:opacity-50">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
          {busy ? tx("Subindo…") : tx("Foto da mesa")}
        </button>
      )}
    </div>
  )
}

// Foto a pantalla completa; tocar ou Escape pecha.
// children (opcional): texto ou botóns debaixo da foto (tocalos non pecha).
export function PhotoViewer({ url, alt, onClose, children }) {
  useEscapeKey(onClose)
  return (
    <div className="modal-backdrop bg-black/90 p-2 sm:p-6 flex-col gap-3" role="dialog" aria-modal="true" aria-label={alt} onClick={onClose}>
      <button onClick={onClose} aria-label={tx("Pechar")}
        className="absolute top-3 right-3 w-10 h-10 flex items-center justify-center rounded-full bg-black/60 text-white z-10">
        <X size={20} />
      </button>
      <img src={url} alt={alt} className={`max-w-full object-contain rounded-lg ${children ? 'max-h-[80%]' : 'max-h-full'}`} />
      {children && <div onClick={e => e.stopPropagation()} className="text-center text-white">{children}</div>}
    </div>
  )
}

// Fila de fotos da mesa dun xogo (ficha → Partidas, 16.1). Tocar unha ábrea en
// grande con data, gañador e «Ver a partida» (onOpenMatch(id)).
export function MatchPhotoStrip({ photos, gameName, formatDate, onOpenMatch }) {
  const [open, setOpen] = useState(null)
  if (!photos?.length) return null
  const current = open !== null ? photos[open] : null
  return (
    <div className="space-y-2">
      <p className="label mb-0">{photos.length === 1 ? tx("Foto da mesa") : tx("Fotos da mesa ({0})", photos.length)}</p>
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 snap-x">
        {photos.map((p, i) => (
          <button key={p.id} type="button" onClick={() => setOpen(i)}
            aria-label={tx("Foto da mesa do {0}", formatDate(p.date))}
            className="relative w-28 h-20 rounded-lg overflow-hidden border border-xogun-border flex-shrink-0 snap-start hover:border-xogun-accent/50">
            <img src={p.url} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
            <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[10px] px-1 py-0.5 truncate">{formatDate(p.date)}</span>
          </button>
        ))}
      </div>
      {current && (
        <PhotoViewer url={current.url} alt={tx("Foto da mesa: {0}", gameName)} onClose={() => setOpen(null)}>
          <p className="text-sm">{formatDate(current.date)}{current.winners.length > 0 ? ` · 🏆 ${current.winners.join(', ')}` : ''}</p>
          <div className="flex items-center justify-center gap-2 mt-2">
            {photos.length > 1 && (
              <button type="button" onClick={() => setOpen((open - 1 + photos.length) % photos.length)} aria-label={tx("Foto anterior")}
                className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"><ChevronLeft size={18} /></button>
            )}
            {onOpenMatch && (
              <button type="button" onClick={() => onOpenMatch(current.id)}
                className="btn-primary text-xs py-2 px-4">{tx("Ver a partida")}</button>
            )}
            {photos.length > 1 && (
              <button type="button" onClick={() => setOpen((open + 1) % photos.length)} aria-label={tx("Foto seguinte")}
                className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"><ChevronRight size={18} /></button>
            )}
          </div>
        </PhotoViewer>
      )}
    </div>
  )
}

// Miniatura que abre a foto en grande.
export function MatchPhotoThumb({ url, alt, className = 'w-20 h-14' }) {
  const [open, setOpen] = useState(false)
  if (!url) return null
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={tx("Ver a foto da mesa")}
        className={`${className} rounded-lg overflow-hidden border border-xogun-border flex-shrink-0 hover:border-xogun-accent/50`}>
        <img src={url} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
      </button>
      {open && <PhotoViewer url={url} alt={alt || tx("Foto da mesa")} onClose={() => setOpen(false)} />}
    </>
  )
}
