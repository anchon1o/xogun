import { useState } from 'react'
import { X, Tag, Eye, ListPlus, Trash2, CheckSquare, Loader2 } from 'lucide-react'
import { COLLECTION_STATUSES, VISIBILITY_OPTIONS } from '../../hooks/useCollection'
import { useGameLists } from '../../hooks/useGameLists'
import { confirmDialog } from '../shared/ConfirmHost'
import { useToast } from '../../contexts/ToastContext'
import { tx } from '../../i18n'

// Barra inferior da selección múltiple en «A miña colección»:
// cambiar estado ou visibilidade, engadir a unha lista ou quitar da colección varios xogos dunha vez.
export default function BulkSelectBar({ userId, selectedIds, totalShown, onSelectAll, onClear, onDone, updateMany, removeMany }) {
  const toast = useToast()
  const { lists, createList, addGamesToList } = useGameLists(userId)
  const [panel, setPanel] = useState(null) // 'status' | 'visibility' | 'list' | null
  const [busy, setBusy] = useState(false)
  const [newName, setNewName] = useState('')
  const n = selectedIds.length
  const none = n === 0
  const howMany = n === 1 ? tx("1 xogo") : tx("{0} xogos", n)

  async function run(fn) {
    if (busy || none) return
    setBusy(true)
    try { await fn() } finally { setBusy(false) }
  }

  const applyStatus = statusId => run(async () => {
    const { error } = await updateMany(selectedIds, { status: statusId })
    if (error) { toast.error(tx("Non se puido gardar o cambio — téntao de novo")); return }
    const s = COLLECTION_STATUSES.find(x => x.id === statusId)
    toast.success(`${howMany} → ${s.emoji} ${s.label}`)
    setPanel(null); onDone()
  })

  const applyVisibility = vis => run(async () => {
    const { error } = await updateMany(selectedIds, { visibility: vis })
    if (error) { toast.error(tx("Non se puido gardar o cambio — téntao de novo")); return }
    const v = VISIBILITY_OPTIONS.find(x => x.id === vis)
    toast.success(`${howMany} → ${v.emoji} ${v.label}`)
    setPanel(null); onDone()
  })

  const addToList = (listId, listName) => run(async () => {
    const { error, added } = await addGamesToList(listId, selectedIds)
    if (error) { toast.error(tx("Non se puideron engadir á lista")); return }
    toast.success(added ? tx("{0} engadidos a «{1}»", added, listName) : tx("Xa estaban todos en «{0}»", listName))
    setPanel(null); onDone()
  })

  const createAndAdd = () => run(async () => {
    const name = newName.trim()
    if (!name) return
    const { data, error } = await createList(name.slice(0, 80))
    if (error || !data) { toast.error(tx("Non se puido crear a lista")); return }
    const res = await addGamesToList(data.id, selectedIds)
    if (res.error) { toast.error(tx("Non se puideron engadir á lista")); return }
    toast.success(tx("{0} engadidos a «{1}»", res.added, data.name))
    setNewName(''); setPanel(null); onDone()
  })

  async function removeSelected() {
    if (busy || none) return
    const ok = await confirmDialog(tx("Quitar da túa colección: {0}? Seguen no catálogo; pérdense o estado e as veces xogado.", howMany),
      { danger: true, confirmLabel: tx("Quitar"), cancelLabel: tx("Cancelar") })
    if (!ok) return
    run(async () => {
      const { error } = await removeMany(selectedIds)
      if (error) { toast.error(tx("Non se puido quitar o xogo da colección")); return }
      toast.success(tx("Quitados da colección: {0}", howMany))
      onDone()
    })
  }

  const toggle = p => setPanel(cur => (cur === p ? null : p))
  const chip = 'px-3 py-2 rounded-lg text-sm bg-xogun-card border border-xogun-border hover:border-xogun-accent transition-colors disabled:opacity-40'
  const actionBtn = active => `flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg text-[11px] transition-colors disabled:opacity-40 ${active ? 'bg-xogun-accent/15 text-xogun-accent' : 'text-xogun-text hover:bg-xogun-card'}`

  return (
    <div className="fixed bottom-[60px] md:bottom-0 inset-x-0 z-[45] bg-xogun-surface border-t border-xogun-border shadow-2xl" role="region" aria-label={tx("Selección múltiple")}>
      <div className="max-w-7xl mx-auto px-4 pt-2 pb-2">
        {panel && !none && (
          <div className="pb-2 mb-2 border-b border-xogun-border">
            {panel === 'status' && (
              <div className="flex flex-wrap gap-2">
                {COLLECTION_STATUSES.map(s => (
                  <button key={s.id} disabled={busy} onClick={() => applyStatus(s.id)} className={chip}>{s.emoji} {s.label}</button>
                ))}
              </div>
            )}
            {panel === 'visibility' && (
              <div className="flex flex-wrap gap-2">
                {VISIBILITY_OPTIONS.map(v => (
                  <button key={v.id} disabled={busy} onClick={() => applyVisibility(v.id)} className={chip}>{v.emoji} {v.label}</button>
                ))}
              </div>
            )}
            {panel === 'list' && (
              <div className="space-y-2">
                {lists.length > 0 && (
                  <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto">
                    {lists.map(l => (
                      <button key={l.id} disabled={busy} onClick={() => addToList(l.id, l.name)} className={chip}>
                        {l.emoji || '📋'} {l.name}
                      </button>
                    ))}
                  </div>
                )}
                <form onSubmit={e => { e.preventDefault(); createAndAdd() }} className="flex gap-2">
                  <input className="input py-1.5 text-sm flex-1 min-w-0" value={newName} onChange={e => setNewName(e.target.value)}
                    placeholder={tx("Nova lista…")} aria-label={tx("Nome da lista nova")} maxLength={80} />
                  <button type="submit" disabled={busy || !newName.trim()} className="btn-primary text-xs whitespace-nowrap disabled:opacity-50">{tx("Crear e engadir")}</button>
                </form>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-sm font-medium flex-1 min-w-0 truncate" aria-live="polite">
            {busy && <Loader2 size={13} className="inline animate-spin mr-1" />}
            {none ? tx("Toca os xogos para escollelos") : (n === 1 ? tx("1 escollido") : tx("{0} escollidos", n))}
          </span>
          {n < totalShown && (
            <button onClick={onSelectAll} className="btn-ghost text-xs flex items-center gap-1"><CheckSquare size={13} /> {tx("Todos ({0})", totalShown)}</button>
          )}
          {!none && <button onClick={onClear} className="btn-ghost text-xs">{tx("Ningún")}</button>}
          <button onClick={onDone} className="p-1.5 rounded-lg text-xogun-muted hover:text-xogun-text" aria-label={tx("Saír da selección")} title={tx("Saír da selección")}>
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1">
          <button disabled={none || busy} onClick={() => toggle('status')} className={actionBtn(panel === 'status')} aria-expanded={panel === 'status'}>
            <Tag size={16} /> {tx("Estado")}
          </button>
          <button disabled={none || busy} onClick={() => toggle('visibility')} className={actionBtn(panel === 'visibility')} aria-expanded={panel === 'visibility'}>
            <Eye size={16} /> {tx("Visibilidade")}
          </button>
          <button disabled={none || busy} onClick={() => toggle('list')} className={actionBtn(panel === 'list')} aria-expanded={panel === 'list'}>
            <ListPlus size={16} /> {tx("A unha lista")}
          </button>
          <button disabled={none || busy} onClick={removeSelected} className={`${actionBtn(false)} !text-xogun-red`}>
            <Trash2 size={16} /> {tx("Quitar")}
          </button>
        </div>
      </div>
    </div>
  )
}
