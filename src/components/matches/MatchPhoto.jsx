import { useRef, useState } from 'react'
import { Camera, Loader2, X, RefreshCw } from 'lucide-react'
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
export function PhotoViewer({ url, alt, onClose }) {
  useEscapeKey(onClose)
  return (
    <div className="modal-backdrop bg-black/90 p-2 sm:p-6" role="dialog" aria-modal="true" aria-label={alt} onClick={onClose}>
      <button onClick={onClose} aria-label={tx("Pechar")}
        className="absolute top-3 right-3 w-10 h-10 flex items-center justify-center rounded-full bg-black/60 text-white z-10">
        <X size={20} />
      </button>
      <img src={url} alt={alt} className="max-w-full max-h-full object-contain rounded-lg" />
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
