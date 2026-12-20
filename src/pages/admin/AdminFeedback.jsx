import { useState } from 'react'
import { Trash2, MessageSquare, Filter } from 'lucide-react'
import { useAdminFeedback, FEEDBACK_STATUSES, statusMeta, kindMeta } from '../../hooks/useFeedback'
import { tx, locale } from '../../i18n'

export default function AdminFeedback() {
  const { items, loading, updateStatus, deleteFeedback } = useAdminFeedback()
  const [filter, setFilter] = useState('all')
  const [noteDraft, setNoteDraft] = useState({})

  const filtered = filter === 'all' ? items : items.filter(f => f.status === filter)
  const countBy = (s) => items.filter(f => f.status === s).length

  async function handleStatus(id, status) {
    await updateStatus(id, status, noteDraft[id])
    setNoteDraft(prev => { const n = { ...prev }; delete n[id]; return n })
  }

  async function handleDelete(id) {
    await deleteFeedback(id)
  }

  return (
    <div>
      <h2 className="font-display text-xl text-xogun-accent mb-1">{tx("Feedback dos usuarios")}</h2>
      <p className="text-xogun-muted text-sm mb-5">
        {tx("Fallos reportados e propostas de mellora enviadas desde a app.")}
      </p>

      {/* Filtros por estado */}
      <div className="flex gap-2 flex-wrap mb-5">
        <button onClick={() => setFilter('all')}
          className={`badge transition-colors ${filter === 'all'
            ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10'
            : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
          <Filter size={10} className="inline mr-1" />{tx("Todos (")}{items.length})
        </button>
        {FEEDBACK_STATUSES.map(s => (
          <button key={s.id} onClick={() => setFilter(s.id)}
            className={`badge transition-colors ${filter === s.id
              ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10'
              : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
            {s.emoji} {s.label} ({countBy(s.id)})
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-xogun-muted text-sm">{tx("Cargando...")}</p>
      ) : filtered.length === 0 ? (
        <p className="text-xogun-muted text-sm">
          {filter === 'all' ? tx("Aínda non hai feedback dos usuarios. ✅") : tx("Non hai nada neste estado.")}
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map(f => {
            const st = statusMeta(f.status)
            const kd = kindMeta(f.kind)
            return (
              <div key={f.id} className="card space-y-3">
                {/* Cabeceira */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm break-words">
                      <span className="mr-1">{kd.emoji}</span>{f.title}
                    </p>
                    <p className="text-xogun-muted text-xs mt-0.5">
                      {f.profiles?.display_name || tx("Anónimo")}
                      {f.page && <> · <span className="font-mono text-[10px]">{f.page}</span></>}
                      {' · '}{new Date(f.created_at).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`badge border-current ${st.color} text-[10px]`}>
                      {st.emoji} {st.label}
                    </span>
                    <button onClick={() => handleDelete(f.id)} aria-label={tx("Eliminar")}
                      className="text-xogun-muted hover:text-xogun-red p-2 -m-1.5">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {/* Descrición */}
                {f.description && (
                  <div className="bg-xogun-surface rounded-lg p-2.5">
                    <p className="text-xogun-text text-xs whitespace-pre-wrap break-words">{f.description}</p>
                  </div>
                )}

                {/* Nota do admin existente */}
                {f.admin_note && (
                  <div className="bg-xogun-accent/5 border border-xogun-accent/20 rounded-lg p-2.5">
                    <p className="text-xogun-muted text-[10px] mb-0.5 flex items-center gap-1">
                      <MessageSquare size={9} /> {tx("Resposta enviada:")}
                    </p>
                    <p className="text-xogun-text text-xs">{f.admin_note}</p>
                  </div>
                )}

                {/* Campo de nota */}
                <input className="input text-xs"
                  placeholder={tx("Nota ou resposta para o usuario (opcional)...")}
                  value={noteDraft[f.id] ?? ''}
                  onChange={e => setNoteDraft(prev => ({ ...prev, [f.id]: e.target.value }))} />

                {/* Accións de estado */}
                <div className="flex gap-1.5 flex-wrap">
                  {FEEDBACK_STATUSES.filter(s => s.id !== f.status).map(s => (
                    <button key={s.id} onClick={() => handleStatus(f.id, s.id)}
                      className="text-[11px] px-2.5 py-1.5 rounded-lg border border-xogun-border
                                 text-xogun-muted hover:border-xogun-accent hover:text-xogun-accent transition-colors">
                      {s.emoji} {s.label}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
