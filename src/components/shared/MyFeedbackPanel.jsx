import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Trash2, Clock } from 'lucide-react'
import { scrollBehavior } from '../../lib/motion'
import { useAuth } from '../../contexts/AuthContext'
import { useFeedback, statusMeta, kindMeta } from '../../hooks/useFeedback'
import { tx, locale } from '../../i18n'
import { confirmDialog } from './ConfirmHost'

export default function MyFeedbackPanel() {
  const { user } = useAuth()
  const { items, loading, deleteFeedback } = useFeedback(user?.id)
  // Plan 46.1: o aviso «O teu envío: …» abre /perfil?envio=<id>: resaltalo e baixar ata el
  const [params] = useSearchParams()
  const highlightId = params.get('envio')

  useEffect(() => {
    if (!highlightId || loading) return
    const t = setTimeout(() => document.getElementById(`envio-${highlightId}`)?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' }), 150)
    return () => clearTimeout(t)
  }, [highlightId, loading])

  if (!user) return null

  return (
    <div className="space-y-3">
      <div>
        <h3 className="font-display text-sm text-xogun-accent">{tx("Os meus envíos")}</h3>
        <p className="text-xogun-muted text-xs mt-0.5">
          {tx("Fallos reportados e propostas de mellora que enviaches.")}
        </p>
      </div>

      {loading ? (
        <p className="text-xogun-muted text-xs py-4">{tx("Cargando...")}</p>
      ) : items.length === 0 ? (
        <p className="text-xogun-muted text-xs py-6 text-center">
          {tx("Aínda non enviaches nada. Usa o botón da esquina inferior dereita para reportar un fallo ou propoñer unha mellora.")}
        </p>
      ) : (
        <div className="space-y-2">
          {items.map(f => {
            const st = statusMeta(f.status)
            const kd = kindMeta(f.kind)
            return (
              <div key={f.id} id={`envio-${f.id}`} className={`card space-y-2 py-3 ${f.id === highlightId ? 'border-xogun-accent ring-1 ring-xogun-accent/40' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-xogun-text break-words">
                      <span className="mr-1">{kd.emoji}</span>{f.title}
                    </p>
                    {f.description && (
                      <p className="text-xogun-muted text-xs mt-1 break-words">{f.description}</p>
                    )}
                  </div>
                  <button onClick={async () => { if (await confirmDialog(tx("Eliminar este envío?"), { confirmLabel: tx("Eliminar"), danger: true })) deleteFeedback(f.id) }}
                    aria-label={tx("Eliminar este envío")}
                    className="text-xogun-muted hover:text-xogun-red flex-shrink-0 w-9 h-9 -m-2 flex items-center justify-center">
                    <Trash2 size={13} />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className={`badge border-current ${st.color} text-[10px]`}>
                    {st.emoji} {st.label}
                  </span>
                  <span className="text-xogun-muted text-[10px] flex items-center gap-1">
                    <Clock size={9} />
                    {new Date(f.created_at).toLocaleDateString(locale, { day: '2-digit', month: 'short' })}
                  </span>
                </div>

                {f.admin_note && (
                  <div className="bg-xogun-accent/5 border border-xogun-accent/20 rounded-lg p-2">
                    <p className="text-xogun-muted text-[10px] mb-0.5">{tx("Resposta:")}</p>
                    <p className="text-xogun-text text-xs">{f.admin_note}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
