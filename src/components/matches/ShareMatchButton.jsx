import { Share2, Copy } from 'lucide-react'
import { shareMatch } from '../../lib/matchShare'
import { canNativeShare } from '../../lib/share'
import { useToast } from '../../contexts/ToastContext'
import { tx } from '../../i18n'

// Botón «Compartir resultado» (Plan 16.2). No móbil abre o menú do sistema;
// no ordenador copia o texto. iconOnly = só a icona (co nome para lectores de pantalla).
export default function ShareMatchButton({ data, iconOnly = false, className = '' }) {
  const toast = useToast()
  const native = canNativeShare()
  const Icon = native ? Share2 : Copy
  const label = native ? tx("Compartir o resultado") : tx("Copiar o resultado")

  async function handle(e) {
    e.stopPropagation()
    const r = await shareMatch(data)
    if (r === 'copied') toast.success(tx("Resultado copiado: pégao no grupo"))
    else if (r === 'failed') toast.error(tx("Non se puido copiar"))
  }

  if (iconOnly) {
    return (
      <button type="button" onClick={handle} aria-label={label} title={label}
        className={`w-9 h-9 flex items-center justify-center rounded-lg text-xogun-muted hover:text-xogun-accent ${className}`}>
        <Icon size={14} />
      </button>
    )
  }
  return (
    <button type="button" onClick={handle} className={className}>
      <Icon size={12} /> {label}
    </button>
  )
}
