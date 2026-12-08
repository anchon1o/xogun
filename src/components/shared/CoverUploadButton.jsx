import { useRef, useState } from 'react'
import { Camera, Loader2 } from 'lucide-react'
import { uploadCover } from '../../lib/coverUpload'
import { useToast } from '../../contexts/ToastContext'
import { tx } from '../../i18n'

// Botón para facer foto á caixa (no móbil abre a cámara) ou escoller unha imaxe.
export default function CoverUploadButton({ gameKey, onUploaded, label = tx("Foto da caixa"), className = 'btn-secondary' }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  async function handle(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    const { url, error, sizeKb } = await uploadCover(file, gameKey)
    setBusy(false)
    if (error) { toast.error(tx("Non se puido subir a foto: {0}", error)); return }
    toast.success(tx("Foto gardada ({0} KB)", sizeKb))
    onUploaded?.(url)
  }

  return (
    <>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handle} />
      <button type="button" onClick={() => inputRef.current?.click()} disabled={busy}
        className={`${className} flex items-center gap-1.5 disabled:opacity-50`}>
        {busy ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
        {busy ? tx("Subindo…") : label}
      </button>
    </>
  )
}
