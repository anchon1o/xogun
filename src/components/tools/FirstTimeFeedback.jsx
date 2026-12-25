import { useState } from 'react'
import { Check, HelpCircle, Sprout } from 'lucide-react'
import { useRuleQuestions, QUESTION_MAX } from '../../hooks/useRuleQuestions'
import { useToast } from '../../contexts/ToastContext'
import { tx } from '../../i18n'

/**
 * Plan 42.2 · Despois de gardar no Marcador a primeira partida dun xogo para alguén
 * (`lastSaved.firstTime`, da 42.1): «Que tal se entendeu?». «Ben» pecha; «Faltou algo»
 * deixa escribir o que non quedou claro e apúntao como dúbida de regras dun grupo
 * (`rule_questions`, 37.2). Sen grupos ou sen a táboa non sae.
 * `value`: null | 'ok' | { asked: nome do grupo }; `onDone(valor)` gárdao no aviso.
 */
export default function FirstTimeFeedback({ userId, gameId, gameName, names, value, onDone }) {
  const toast = useToast()
  const { available, groups, ask } = useRuleQuestions(gameId, userId)
  const [writing, setWriting] = useState(false)
  const [text, setText] = useState('')
  const [groupId, setGroupId] = useState('')
  const [saving, setSaving] = useState(false)

  if (value === 'ok') return null
  if (value?.asked) {
    return (
      <p className="mt-3 pt-3 border-t border-xogun-accent/20 text-xs flex items-center gap-1.5">
        <Check size={13} className="text-xogun-accent" aria-hidden="true" />
        {tx("Apuntado en «Dúbidas de regras» de «{0}». Respondédeo na ficha de {1}.", value.asked, gameName)}
      </p>
    )
  }
  if (!available || !groups.length) return null

  const gid = groupId || groups[0].id
  async function send() {
    if (!text.trim() || saving) return
    setSaving(true)
    const { error } = await ask(gid, text)
    setSaving(false)
    if (error) { toast.error(tx("Non se puido apuntar a dúbida")); return }
    onDone({ asked: groups.find(g => g.id === gid)?.name || '' })
  }

  return (
    <div className="mt-3 pt-3 border-t border-xogun-accent/20">
      <p className="text-xs font-medium flex items-center gap-1.5">
        <Sprout size={13} className="text-xogun-accent" aria-hidden="true" />
        {tx("Primeira vez para {0}: que tal se entendeu?", names.join(', '))}
      </p>
      {!writing ? (
        <div className="flex gap-2 mt-2">
          <button type="button" onClick={() => onDone('ok')}
            className="flex-1 text-xs min-h-[36px] rounded-lg border border-xogun-border bg-xogun-surface hover:border-xogun-accent transition-colors">
            👍 {tx("Ben")}
          </button>
          <button type="button" onClick={() => setWriting(true)}
            className="flex-1 text-xs min-h-[36px] rounded-lg border border-xogun-border bg-xogun-surface hover:border-xogun-accent transition-colors flex items-center justify-center gap-1">
            <HelpCircle size={13} className="text-xogun-accent" aria-hidden="true" /> {tx("Faltou algo")}
          </button>
        </div>
      ) : (
        <div className="mt-2 space-y-2">
          <label htmlFor="first-time-doubt" className="text-[11px] text-xogun-muted block">
            {tx("Que non quedou claro? Apúntase como dúbida de regras do grupo para respondela.")}
          </label>
          <textarea id="first-time-doubt" className="input text-sm" rows={2} maxLength={QUESTION_MAX} value={text}
            onChange={e => setText(e.target.value)} autoFocus placeholder={tx("Ex.: cando se rouban cartas?")} />
          {groups.length > 1 && (
            <select className="input text-sm" value={gid} onChange={e => setGroupId(e.target.value)} aria-label={tx("Grupo")}>
              {groups.map(g => <option key={g.id} value={g.id}>{g.emoji ? `${g.emoji} ` : ''}{g.name}</option>)}
            </select>
          )}
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => { setWriting(false); setText('') }} className="btn-ghost text-xs">{tx("Cancelar")}</button>
            <button type="button" onClick={send} disabled={!text.trim() || saving} className="btn-primary text-xs disabled:opacity-50">
              {saving ? tx("Gardando...") : tx("Apuntar a dúbida")}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
