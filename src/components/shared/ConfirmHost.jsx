import { useEffect, useState } from 'react'

// Substituto do confirm() do navegador, coa estética de Xōgun.
// Uso:  if (!(await confirmDialog('Eliminar a lista?', { danger: true }))) return
let listener = null

export function confirmDialog(message, { confirmLabel = 'Aceptar', cancelLabel = 'Cancelar', danger = false } = {}) {
  return new Promise(resolve => {
    if (!listener) { resolve(window.confirm(message)); return }
    listener({ message, confirmLabel, cancelLabel, danger, resolve })
  })
}

export default function ConfirmHost() {
  const [request, setRequest] = useState(null)

  useEffect(() => {
    listener = setRequest
    return () => { if (listener === setRequest) listener = null }
  }, [])

  useEffect(() => {
    if (!request) return
    const onKey = e => {
      if (e.key === 'Escape') close(false)
      if (e.key === 'Enter') close(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [request]) // eslint-disable-line react-hooks/exhaustive-deps

  function close(value) {
    request?.resolve(value)
    setRequest(null)
  }

  if (!request) return null
  return (
    <div className="modal-backdrop z-[90]" onClick={() => close(false)}>
      <div className="modal max-w-sm" onClick={e => e.stopPropagation()} role="alertdialog" aria-modal="true">
        <div className="p-5">
          <p className="text-sm text-xogun-text leading-relaxed">{request.message}</p>
        </div>
        <div className="modal-footer">
          <button onClick={() => close(false)} className="btn-secondary">{request.cancelLabel}</button>
          <button onClick={() => close(true)} autoFocus
            className={`btn-primary ${request.danger ? 'bg-xogun-red border-xogun-red' : ''}`}>{request.confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
