import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { MessageSquarePlus, X, Check } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { useFeedback, FEEDBACK_KINDS } from '../../hooks/useFeedback'

export default function FeedbackButton() {
  const { user } = useAuth()
  const toast = useToast()
  const location = useLocation()
  const { createFeedback } = useFeedback(user?.id)

  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState('bug')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  // Non mostrar o botón se non hai sesión
  if (!user) return null

  function reset() {
    setKind('bug'); setTitle(''); setDescription(''); setSent(false)
  }

  function close() {
    setOpen(false)
    setTimeout(reset, 300)
  }

  async function handleSend() {
    if (!title.trim()) return
    setSending(true)
    const { error } = await createFeedback({
      kind,
      title,
      description,
      page: location.pathname,
    })
    setSending(false)
    if (error) {
      toast.error('Non se puido enviar. Téntao de novo.')
      return
    }
    setSent(true)
    setTimeout(close, 1800)
  }

  return (
    <>
      {/* Botón flotante discreto */}
      <button
        onClick={() => setOpen(true)}
        title="Reportar un fallo ou propoñer unha mellora"
        className="fixed bottom-[76px] md:bottom-4 right-4 z-40 w-9 h-9 rounded-full bg-xogun-card/80 border border-xogun-border
                   text-xogun-muted hover:text-xogun-accent hover:border-xogun-accent/50
                   backdrop-blur flex items-center justify-center transition-all opacity-50 hover:opacity-100"
      >
        <MessageSquarePlus size={15} />
      </button>

      {/* Modal */}
      {open && (
        <div className="modal-backdrop" onClick={close}>
          <div className="modal max-w-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="font-display text-sm text-xogun-accent">
                {sent ? 'Grazas!' : 'Reportar ou suxerir'}
              </h3>
              <button onClick={close}><X size={18} className="text-xogun-muted" /></button>
            </div>

            {sent ? (
              <div className="p-8 text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-green-400/10 border border-green-400/30 flex items-center justify-center mx-auto">
                  <Check size={22} className="text-green-400" />
                </div>
                <p className="text-sm text-xogun-text">Enviado correctamente</p>
                <p className="text-xogun-muted text-xs">
                  Podes ver o estado no teu perfil.
                </p>
              </div>
            ) : (
              <>
                <div className="p-4 space-y-3">
                  {/* Tipo */}
                  <div>
                    <label className="label">Que queres enviar?</label>
                    <div className="flex gap-2">
                      {FEEDBACK_KINDS.map(k => (
                        <button key={k.id} onClick={() => setKind(k.id)}
                          className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium border transition-colors
                            ${kind === k.id
                              ? 'bg-xogun-accent text-xogun-bg border-xogun-accent'
                              : 'bg-xogun-surface text-xogun-muted border-xogun-border hover:border-xogun-accent/50'}`}>
                          {k.emoji} {k.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-xogun-muted text-[11px] mt-1">
                      {FEEDBACK_KINDS.find(k => k.id === kind)?.hint}
                    </p>
                  </div>

                  {/* Título */}
                  <div>
                    <label className="label">Resumo</label>
                    <input className="input" autoFocus maxLength={120}
                      placeholder={kind === 'bug' ? 'Ex: O marcador non garda os puntos' : 'Ex: Poder ordenar a colección por ano'}
                      value={title} onChange={e => setTitle(e.target.value)} />
                  </div>

                  {/* Descrición */}
                  <div>
                    <label className="label">Detalles <span className="text-xogun-muted font-normal">(opcional)</span></label>
                    <textarea className="input min-h-[80px] resize-none" maxLength={1000}
                      placeholder={kind === 'bug'
                        ? 'Que estabas facendo? Que esperabas que pasase?'
                        : 'Como imaxinas que funcionaría?'}
                      value={description} onChange={e => setDescription(e.target.value)} />
                  </div>

                  <p className="text-xogun-muted text-[10px]">
                    Enviarase tamén a páxina actual ({location.pathname}) para axudar a localizar o problema.
                  </p>
                </div>

                <div className="modal-footer">
                  <button onClick={close} className="btn-secondary">Cancelar</button>
                  <button onClick={handleSend} disabled={!title.trim() || sending}
                    className="btn-primary disabled:opacity-50">
                    {sending ? 'Enviando...' : 'Enviar'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
