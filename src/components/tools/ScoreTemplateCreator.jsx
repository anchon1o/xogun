import { useState, useRef, useEffect } from 'react'
import { X, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useToolPresets } from '../../hooks/useToolPresets'
import { TEMPLATE_PRESETS } from '../../lib/scoreTemplates'
import { useToast } from '../../contexts/ToastContext'
import useEscapeKey from '../../hooks/useEscapeKey'
import { tx } from '../../i18n'

export default function ScoreTemplateCreator({ gameId, gameName, onClose, onCreated }) {
  const { user, profile } = useAuth()
  const { createPreset } = useToolPresets(gameId, user?.id)
  const [name, setName] = useState('')
  const [sections, setSections] = useState([{ id: crypto.randomUUID(), label: '' }])
  const [saving, setSaving] = useState(false)
  const toast = useToast()
  const focusId = useRef(null)

  // Escrito algo? Entón tocar fóra non pecha (non se perde o escrito)
  const dirty = !!name.trim() || sections.some(s => s.label.trim())
  function closeIfClean() { if (!dirty && !saving) onClose() }
  // Sen xogo non hai nada que perder: Escape pecha o aviso
  useEscapeKey(onClose, !gameId)

  useEffect(() => {
    if (!focusId.current) return
    document.getElementById(`tpl-sec-${focusId.current}`)?.focus()
    focusId.current = null
  }, [sections])

  function applyPreset(preset) {
    setName(preset.name)
    setSections(preset.scoreSections.length
      ? preset.scoreSections.map(s => ({ id: crypto.randomUUID(), label: s.label }))
      : [{ id: crypto.randomUUID(), label: '' }])
  }

  function addSection() {
    const id = crypto.randomUUID()
    focusId.current = id
    setSections(s => [...s, { id, label: '' }])
  }
  // Intro nunha categoría pasa á seguinte (na última engade outra)
  function onSectionKey(e, i) {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    const next = sections[i + 1]
    if (next) document.getElementById(`tpl-sec-${next.id}`)?.focus()
    else if (sections[i].label.trim()) addSection()
  }
  function removeSection(id) { setSections(s => s.filter(x => x.id !== id)) }
  function updateSection(id, label) { setSections(s => s.map(x => x.id === id ? { ...x, label } : x)) }

  async function handleSave() {
    const validSections = sections.filter(s => s.label.trim())
    if (!name.trim() || !gameId) return
    if (validSections.length === 0) { toast.error(tx("Escribe polo menos unha categoría de puntuación")); return }
    setSaving(true)
    const config = {
      scoreSections: validSections.map(s => ({ id: s.id, label: s.label.trim(), type: 'number' })),
    }
    const { data, error } = await createPreset(user.id, name.trim(), config, { approved: !!profile?.is_admin })
    setSaving(false)
    if (error) { toast.error(tx("Non se puido gardar a plantilla. Téntao de novo.")); return }
    onCreated?.(data)
  }

  if (!gameId) {
    return (
      <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
        <div className="modal max-w-sm" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h3 className="font-display text-sm text-xogun-accent">{tx("Plantilla de marcador")}</h3>
            <button onClick={onClose} aria-label={tx("Pechar")} className="p-1.5 -m-1.5"><X size={18} className="text-xogun-muted" /></button>
          </div>
          <div className="p-4">
            <p className="text-xogun-muted text-sm">
              {tx("Para crear unha plantilla precisas ter un xogo seleccionado na sesión. Volve a \"Configurar sesión\" e elixe un xogo primeiro.")}
            </p>
          </div>
          <div className="modal-footer">
            <button onClick={onClose} className="btn-primary">{tx("Entendido")}</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={tx("Nova plantilla de marcador")} onClick={closeIfClean}>
      <div className="modal max-w-md" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="font-display text-sm text-xogun-accent">{tx("Nova plantilla de marcador")}</h3>
          <button onClick={onClose} aria-label={tx("Pechar")} className="p-1.5 -m-1.5"><X size={18} className="text-xogun-muted" /></button>
        </div>
        <div className="p-4 space-y-4">
          <p className="text-xogun-muted text-xs">{tx("Para:")} <span className="text-xogun-text">{gameName}</span></p>

          <div>
            <label className="label">{tx("Partir dun preset (opcional)")}</label>
            <div className="flex gap-1.5 flex-wrap">
              {TEMPLATE_PRESETS.filter(p => p.scoreSections.length > 0).map(p => (
                <button key={p.name} onClick={() => applyPreset(p)} className="btn-secondary text-xs">{p.name}</button>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="tpl-name">{tx("Nome da plantilla")}</label>
            <input id="tpl-name" className="input" placeholder={tx("Ex: Marcador oficial")} value={name} onChange={e => setName(e.target.value)}
              enterKeyHint="next"
              onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); document.getElementById(`tpl-sec-${sections[0]?.id}`)?.focus() } }} />
          </div>

          <div>
            <label className="label">{tx("Categorías de puntuación")}</label>
            <div className="space-y-2">
              {sections.map((s, i) => (
                <div key={s.id} className="flex gap-2">
                  <input id={`tpl-sec-${s.id}`} className="input flex-1" placeholder={tx("Categoría {0} (ex: Puntos de vitoria)", i + 1)}
                    aria-label={tx("Categoría {0}", i + 1)} enterKeyHint="next"
                    value={s.label} onChange={e => updateSection(s.id, e.target.value)} onKeyDown={e => onSectionKey(e, i)} />
                  {sections.length > 1 && (
                    <button onClick={() => removeSection(s.id)} aria-label={tx("Quitar a categoría {0}", i + 1)}
                      className="text-xogun-muted hover:text-xogun-red w-9 shrink-0 flex items-center justify-center rounded-lg"><Trash2 size={15} /></button>
                  )}
                </div>
              ))}
            </div>
            <button onClick={addSection} className="btn-ghost flex items-center gap-1.5 text-xs mt-2">
              <Plus size={12} /> {tx("Engadir categoría")}
            </button>
          </div>

          {!profile?.is_admin && (
            <p className="text-xogun-accent text-xs bg-xogun-accent/10 border border-xogun-accent/30 rounded-lg px-3 py-2">
              {tx("ℹ️ Quedará pendente de aprobación antes de estar dispoñible para todos.")}
            </p>
          )}
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="btn-secondary">{tx("Cancelar")}</button>
          <button onClick={handleSave} disabled={saving || !name.trim()} className="btn-primary disabled:opacity-50">
            {saving ? tx("Gardando...") : tx("Gardar plantilla")}
          </button>
        </div>
      </div>
    </div>
  )
}
