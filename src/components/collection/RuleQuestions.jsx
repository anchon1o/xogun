import { useState } from 'react'
import { HelpCircle, Plus, Pencil, Trash2, MessageSquare } from 'lucide-react'
import { useRuleQuestions, QUESTION_MAX, ANSWER_MAX } from '../../hooks/useRuleQuestions'
import { useToast } from '../../contexts/ToastContext'
import { confirmDialog } from '../shared/ConfirmHost'
import { tx, locale } from '../../i18n'

// Plan 37.2 «Dúbidas de regras» na ficha (pestana Xogar, debaixo de «Regras da casa»):
// preguntas curtas do grupo sobre o xogo e a resposta que acordades. Calquera membro
// pregunta ou responde; elimina quen preguntou ou un admin do grupo.

const VISIBLE = 3
const shortDate = d => new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short' })

function AnswerEditor({ initial, onSave, onCancel }) {
  const [value, setValue] = useState(initial || '')
  const [saving, setSaving] = useState(false)
  async function submit() {
    if (saving) return
    setSaving(true)
    const ok = await onSave(value)
    setSaving(false)
    if (ok) onCancel()
  }
  return (
    <div className="mt-1.5">
      <textarea value={value} onChange={e => setValue(e.target.value)} rows={2} maxLength={ANSWER_MAX} autoFocus
        className="input w-full text-sm resize-y" aria-label={tx("Resposta")}
        placeholder={tx("Como o xogades? P. ex.: «Si, pero só unha vez por turno»")} />
      <div className="flex items-center gap-2 mt-1.5">
        <span className="text-[11px] text-xogun-muted flex-1">{value.length}/{ANSWER_MAX}</span>
        <button onClick={onCancel} className="btn-ghost text-xs py-1.5 px-3">{tx("Cancelar")}</button>
        <button onClick={submit} disabled={saving} className="btn-primary text-xs py-1.5 px-3">
          {saving ? tx("Gardando...") : tx("Gardar")}
        </button>
      </div>
    </div>
  )
}

function Question({ q, many, userId, onAnswer, onRemove }) {
  const [editing, setEditing] = useState(false)
  const canRemove = q.asked_by === userId || q.group?.isAdmin
  return (
    <li className="pt-2 mt-2 border-t border-xogun-border">
      <div className="flex items-start gap-2">
        <p className="text-sm font-medium flex-1 min-w-0 break-words whitespace-pre-line">{q.question}</p>
        {canRemove && (
          <button onClick={() => onRemove(q)} aria-label={tx("Eliminar a dúbida")}
            className="p-1.5 -m-1 text-xogun-muted hover:text-xogun-red flex-shrink-0"><Trash2 size={13} /></button>
        )}
      </div>
      <p className="text-[11px] text-xogun-muted">
        {many && q.group ? `${q.group.emoji || ''} ${q.group.name} · ` : ''}
        {q.askedName ? tx("Preguntou {0}", q.askedName) : tx("Pregunta")} · {shortDate(q.created_at)}
      </p>
      {editing ? (
        <AnswerEditor initial={q.answer} onCancel={() => setEditing(false)} onSave={text => onAnswer(q, text)} />
      ) : q.answer ? (
        <div className="mt-1.5 bg-xogun-accent/10 border border-xogun-accent/30 rounded-lg px-2.5 py-1.5">
          <div className="flex items-start gap-2">
            <p className="text-sm flex-1 min-w-0 break-words whitespace-pre-line">{q.answer}</p>
            <button onClick={() => setEditing(true)} aria-label={tx("Cambiar a resposta")}
              className="p-1.5 -m-1 text-xogun-muted hover:text-xogun-accent flex-shrink-0"><Pencil size={13} /></button>
          </div>
          {q.answeredName && <p className="text-[11px] text-xogun-muted mt-0.5">{tx("Respondeu {0}", q.answeredName)}</p>}
        </div>
      ) : (
        <button onClick={() => setEditing(true)} className="mt-1 flex items-center gap-1.5 text-xs text-xogun-accent hover:underline py-1">
          <MessageSquare size={13} /> {tx("Sen resposta aínda · Responder")}
        </button>
      )}
    </li>
  )
}

export default function RuleQuestions({ gameId, userId }) {
  const toast = useToast()
  const { available, groups, questions, ask, answer, remove } = useRuleQuestions(gameId, userId)
  const [asking, setAsking] = useState(false)
  const [text, setText] = useState('')
  const [groupId, setGroupId] = useState('')
  const [sending, setSending] = useState(false)
  const [showAll, setShowAll] = useState(false)
  if (!available || !groups.length) return null
  const many = groups.length > 1
  const pending = questions.filter(q => !q.answer).length
  const shown = showAll || questions.length <= VISIBLE + 1 ? questions : questions.slice(0, VISIBLE)

  async function submit() {
    if (sending || !text.trim()) return
    setSending(true)
    const { error } = await ask(groupId || groups[0].id, text)
    setSending(false)
    if (error) { toast.error(tx("Non se puido gardar a dúbida")); return }
    setText(''); setAsking(false)
    toast.success(tx("Dúbida gardada: o grupo pode respondela"))
  }
  async function onAnswer(q, value) {
    const { error } = await answer(q.id, value)
    if (error) { toast.error(tx("Non se puido gardar a resposta")); return false }
    return true
  }
  async function onRemove(q) {
    if (!(await confirmDialog(tx("Eliminar a dúbida «{0}»?", q.question.slice(0, 60)), { confirmLabel: tx("Eliminar"), danger: true }))) return
    const { error } = await remove(q.id)
    if (error) toast.error(tx("Non se puido eliminar"))
  }

  return (
    <div className="card p-3 mb-3">
      <h3 className="text-sm font-medium flex items-center gap-2">
        <HelpCircle size={16} className="text-xogun-accent" aria-hidden="true" />
        <span className="flex-1">{tx("Dúbidas de regras")}{questions.length ? ` (${questions.length})` : ''}</span>
        {pending > 0 && <span className="text-[11px] text-xogun-accent font-normal">{pending === 1 ? tx("1 sen resposta") : tx("{0} sen resposta", pending)}</span>}
      </h3>
      {questions.length === 0 && !asking && (
        <p className="text-xs text-xogun-muted mt-1">{tx("Apuntade as dúbidas que saen na mesa e como as resolvestes, para non discutilas outra vez.")}</p>
      )}

      {questions.length > 0 && (
        <ul>
          {shown.map(q => <Question key={q.id} q={q} many={many} userId={userId} onAnswer={onAnswer} onRemove={onRemove} />)}
        </ul>
      )}
      {shown.length < questions.length && (
        <button onClick={() => setShowAll(true)} className="text-xs text-xogun-accent hover:underline mt-2 py-1">
          {tx("Ver todas ({0})", questions.length)}
        </button>
      )}

      {asking ? (
        <div className="mt-2 pt-2 border-t border-xogun-border">
          {many && (
            <select value={groupId || groups[0].id} onChange={e => setGroupId(e.target.value)} className="input text-sm mb-1.5 w-full" aria-label={tx("Grupo")}>
              {groups.map(g => <option key={g.id} value={g.id}>{g.emoji} {g.name}</option>)}
            </select>
          )}
          <textarea value={text} onChange={e => setText(e.target.value)} rows={2} maxLength={QUESTION_MAX} autoFocus
            className="input w-full text-sm resize-y" aria-label={tx("Dúbida")}
            placeholder={tx("P. ex.: «Pódese mover en diagonal?»")} />
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-[11px] text-xogun-muted flex-1">{text.length}/{QUESTION_MAX}</span>
            <button onClick={() => { setAsking(false); setText('') }} className="btn-ghost text-xs py-1.5 px-3">{tx("Cancelar")}</button>
            <button onClick={submit} disabled={sending || !text.trim()} className="btn-primary text-xs py-1.5 px-3 disabled:opacity-50">
              {sending ? tx("Gardando...") : tx("Gardar")}
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => setAsking(true)} className="mt-2 flex items-center gap-1.5 text-xs text-xogun-accent hover:underline py-1">
          <Plus size={13} /> {tx("Apuntar unha dúbida")}
        </button>
      )}
    </div>
  )
}
