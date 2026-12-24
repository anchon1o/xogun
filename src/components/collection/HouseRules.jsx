import { useState, useEffect } from 'react'
import { ScrollText, Pencil, Plus, ChevronDown, X } from 'lucide-react'
import { useHouseRules, HOUSE_RULES_MAX, cleanRules } from '../../hooks/useHouseRules'
import { useToast } from '../../contexts/ToastContext'
import { confirmDialog } from '../shared/ConfirmHost'
import { tx, locale } from '../../i18n'

// Plan 36.1 «Regras da casa» na ficha (pestana Xogar): para cada un dos meus grupos, a nota
// compartida con como xogamos nós este xogo. Calquera membro a escribe ou cambia.
// Plan 36.2: as mesmas, só lectura, en Ferramentas → Guía e no Marcador ao empezar.

const shortDate = d => new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })

function RuleText({ text }) {
  return <p className="text-sm whitespace-pre-line break-words">{text}</p>
}

function RuleEditor({ group, onSave, onCancel }) {
  const toast = useToast()
  const [value, setValue] = useState(group.rule?.text || '')
  const [saving, setSaving] = useState(false)

  async function submit() {
    if (saving) return
    const clean = cleanRules(value)
    if (!clean && group.rule && !(await confirmDialog(tx("Borrar as regras da casa de «{0}»?", group.name), { confirmLabel: tx("Borrar"), danger: true }))) return
    setSaving(true)
    const { error } = await onSave(group.id, clean)
    setSaving(false)
    if (error) { toast.error(tx("Non se puideron gardar as regras")); return }
    toast.success(clean ? tx("Regras da casa gardadas") : tx("Regras da casa borradas"))
    onCancel()
  }

  return (
    <div className="mt-2">
      <textarea value={value} onChange={e => setValue(e.target.value)} rows={4} maxLength={HOUSE_RULES_MAX} autoFocus
        className="input w-full text-sm resize-y" aria-label={tx("Regras da casa de «{0}»", group.name)}
        placeholder={tx("Unha regra por liña. P. ex.: «Empezamos con 3 cartas en vez de 2»")} />
      <div className="flex items-center gap-2 mt-2">
        <span className="text-[11px] text-xogun-muted flex-1">{value.length}/{HOUSE_RULES_MAX}</span>
        <button onClick={onCancel} className="btn-ghost text-xs py-1.5 px-3">{tx("Cancelar")}</button>
        <button onClick={submit} disabled={saving} className="btn-primary text-xs py-1.5 px-3">
          {saving ? tx("Gardando...") : tx("Gardar")}
        </button>
      </div>
    </div>
  )
}

export default function HouseRules({ gameId, userId }) {
  const { available, groups, save } = useHouseRules(gameId, userId)
  const [editing, setEditing] = useState(null)
  if (!available || !groups.length) return null
  const withRules = groups.filter(g => g.rule)
  const without = groups.filter(g => !g.rule)
  const many = groups.length > 1

  return (
    <div className="card p-3 mb-3">
      <h3 className="text-sm font-medium flex items-center gap-2">
        <ScrollText size={16} className="text-xogun-accent" aria-hidden="true" /> {tx("Regras da casa")}
      </h3>
      {withRules.length === 0 && editing == null && (
        <p className="text-xs text-xogun-muted mt-1">{tx("Como o xogades vós: cambios ás regras, variantes ou o que sempre hai que lembrar. Vense na Guía e no Marcador.")}</p>
      )}

      {withRules.map(g => (
        <div key={g.id} className="mt-2 pt-2 border-t border-xogun-border">
          <div className="flex items-center gap-2">
            {many && <p className="text-xs text-xogun-muted flex-1 min-w-0 truncate">{g.emoji} {g.name}</p>}
            {!many && <span className="flex-1" />}
            {editing !== g.id && (
              <button onClick={() => setEditing(g.id)} aria-label={tx("Editar as regras da casa de «{0}»", g.name)}
                className="p-1.5 -m-1 text-xogun-muted hover:text-xogun-accent flex-shrink-0"><Pencil size={14} /></button>
            )}
          </div>
          {editing === g.id
            ? <RuleEditor group={g} onSave={save} onCancel={() => setEditing(null)} />
            : <>
                <RuleText text={g.rule.text} />
                <p className="text-[11px] text-xogun-muted mt-1">
                  {g.rule.author ? tx("Cambiou: {0} · {1}", g.rule.author, shortDate(g.rule.updated_at)) : shortDate(g.rule.updated_at)}
                </p>
              </>}
        </div>
      ))}

      {without.map(g => editing === g.id
        ? (
          <div key={g.id} className="mt-2">
            {many && <p className="text-xs text-xogun-muted">{g.emoji} {g.name}</p>}
            <RuleEditor group={g} onSave={save} onCancel={() => setEditing(null)} />
          </div>
        ) : (
          <button key={g.id} onClick={() => setEditing(g.id)}
            className="mt-2 flex items-center gap-1.5 text-xs text-xogun-accent hover:underline py-1 max-w-full">
            <Plus size={13} className="flex-shrink-0" />
            <span className="truncate">{many ? tx("Escribir as de «{0}»", g.name) : tx("Escribir as regras da casa")}</span>
          </button>
        ))}
    </div>
  )
}

// Só lectura (Ferramentas → Guía). Sen regras, nada.
export function HouseRulesView({ gameId, userId }) {
  const { withRules } = useHouseRules(gameId, userId)
  if (!withRules.length) return null
  const many = withRules.length > 1
  return (
    <div className="bg-xogun-accent/10 border border-xogun-accent/30 rounded-lg px-3 py-2 mb-3">
      <p className="text-xs font-medium flex items-center gap-1.5 text-xogun-accent">
        <ScrollText size={14} aria-hidden="true" /> {tx("Regras da casa")}
      </p>
      {withRules.map(g => (
        <div key={g.id} className="mt-1.5">
          {many && <p className="text-[11px] text-xogun-muted">{g.emoji} {g.name}</p>}
          <RuleText text={g.rule.text} />
        </div>
      ))}
    </div>
  )
}

// Aviso pregable no Marcador antes de empezar a anotar
export function HouseRulesBanner({ gameId, userId, gameName }) {
  const { withRules } = useHouseRules(gameId, userId)
  const [open, setOpen] = useState(false)
  const [hidden, setHidden] = useState(false)
  if (hidden || !withRules.length) return null
  const many = withRules.length > 1
  return (
    <div className="bg-xogun-accent/10 border border-xogun-accent/30 rounded-lg px-3 py-2 text-xs">
      <div className="flex items-center gap-2">
        <button onClick={() => setOpen(o => !o)} aria-expanded={open}
          className="flex-1 min-w-0 flex items-center gap-2 text-left py-0.5">
          <ScrollText size={14} className="text-xogun-accent flex-shrink-0" aria-hidden="true" />
          <span className="truncate font-medium">{tx("{0} ten regras da casa", gameName || tx("Este xogo"))}</span>
          <ChevronDown size={14} className={`flex-shrink-0 text-xogun-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <button onClick={() => setHidden(true)} aria-label={tx("Agochar as regras da casa")}
          className="text-xogun-muted hover:text-xogun-text flex-shrink-0 p-1 -m-1"><X size={13} /></button>
      </div>
      {open && withRules.map(g => (
        <div key={g.id} className="mt-2">
          {many && <p className="text-[11px] text-xogun-muted">{g.emoji} {g.name}</p>}
          <RuleText text={g.rule.text} />
        </div>
      ))}
    </div>
  )
}

// Plan 37.1: no Marcador → «Rematar partida», marcar con que regras da casa se xogou.
// `value` = [{ id, name }] dos grupos escollidos; null = aínda sen decidir (ponse todas).
export function MatchHouseRulesPicker({ gameId, userId, value, onChange }) {
  const { withRules } = useHouseRules(gameId, userId)
  const ids = withRules.map(g => g.id).join(',')
  useEffect(() => {
    if (value == null && withRules.length) onChange(withRules.map(g => ({ id: g.id, name: g.name })))
  }, [ids]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!withRules.length) return null
  const chosen = new Set((value || []).map(g => g.id))
  const toggle = g => onChange(chosen.has(g.id)
    ? (value || []).filter(v => v.id !== g.id)
    : [...(value || []), { id: g.id, name: g.name }])
  const many = withRules.length > 1
  return (
    <div>
      <p className="label mb-1 flex items-center gap-1.5">
        <ScrollText size={13} className="text-xogun-accent" aria-hidden="true" /> {tx("Coas regras da casa?")}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {withRules.map(g => (
          <button key={g.id} type="button" onClick={() => toggle(g)} aria-pressed={chosen.has(g.id)}
            className={`text-xs px-2.5 py-1.5 rounded-full border max-w-full truncate ${chosen.has(g.id) ? 'border-xogun-accent/60 bg-xogun-accent/15 text-xogun-accent' : 'border-xogun-border text-xogun-muted'}`}>
            {chosen.has(g.id) ? '✓ ' : ''}{many ? tx("As de «{0}»", g.name) : tx("Si, coas nosas")}
          </button>
        ))}
      </div>
      {chosen.size === 0 && <p className="text-[11px] text-xogun-muted mt-1">{tx("Sen marcar = coas regras normais")}</p>}
    </div>
  )
}

// Texto das notas da partida: regras da casa usadas + variante escrita
export function composeMatchNotes(groups, text) {
  const lines = (groups || []).map(g => tx("📜 Coas regras da casa de «{0}»", g.name))
  const t = String(text || '').trim()
  if (t) lines.push(t)
  return lines.join('\n').slice(0, 1000)
}
