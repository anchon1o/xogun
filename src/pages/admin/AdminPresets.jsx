import { useAllToolPresets } from '../../hooks/useToolPresets'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { notifyUser } from '../../hooks/useNotifications'
import { logActivity } from '../../hooks/useActivityLog'
import { CheckCircle, XCircle, Gamepad2 } from 'lucide-react'
import { confirmDialog } from '../../components/shared/ConfirmHost'
import { tx } from '../../i18n'

const TOOL_LABELS = { dice: '🎲 Dados', scoreboard: '🏆 Marcador', timer: '⏱️ Temporizador', turns: '🔄 Turnos' }

export default function AdminPresets() {
  const { user } = useAuth()
  const { presets, loading, refetch } = useAllToolPresets()
  const pending = presets.filter(p => !p.approved)
  const approved = presets.filter(p => p.approved)

  async function approve(preset) {
    await supabase.from('score_templates').update({ approved: true }).eq('id', preset.id)
    logActivity(user.id, { action: 'preset_approved', targetType: 'preset', targetName: preset.name })
    if (preset.created_by) {
      notifyUser(preset.created_by, {
        type: 'preset_approved',
        title: tx("Preset aprobado"),
        body: tx("\"{0}\" xa está dispoñible para todos", preset.name),
        link: '/ferramentas',
      })
    }
    refetch()
  }
  async function reject(preset) {
    if (!(await confirmDialog(tx("Rexeitar e eliminar o preset \"{0}\"?", preset.name), { danger: true }))) return
    logActivity(user.id, { action: 'preset_rejected', targetType: 'preset', targetName: preset.name })
    if (preset.created_by) {
      notifyUser(preset.created_by, {
        type: 'preset_approved',
        title: tx("Preset rexeitado"),
        body: tx("\"{0}\" non foi aprobado", preset.name),
      })
    }
    await supabase.from('score_templates').delete().eq('id', preset.id)
    refetch()
  }
  async function remove(preset) {
    if (!(await confirmDialog(tx("Eliminar o preset \"{0}\"?", preset.name), { danger: true }))) return
    await supabase.from('score_templates').delete().eq('id', preset.id)
    refetch()
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-xl text-xogun-accent mb-5">{tx("Presets pendentes de aprobación")}</h2>
        {loading ? <p className="text-xogun-muted text-sm">{tx("Cargando...")}</p> :
          pending.length === 0 ? <p className="text-xogun-muted text-sm">{tx("Non hai presets pendentes. ✅")}</p> : (
            <div className="space-y-3">
              {pending.map(p => {
                const isScoreTemplate = p.config?.scoreSections?.length > 0
                return (
                  <div key={p.id} className="card flex items-start gap-4">
                    <Gamepad2 size={20} className="text-xogun-muted flex-shrink-0 mt-1" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{p.name}</p>
                      <p className="text-xogun-muted text-xs">
                        {p.games?.name || tx("Xogo descoñecido")} · {isScoreTemplate ? tx("Plantilla de marcador") : tx("Preset de ferramentas")}
                      </p>
                      <div className="flex gap-1 flex-wrap mt-1.5">
                        {isScoreTemplate
                          ? p.config.scoreSections.map(s => (
                              <span key={s.id} className="badge border-xogun-accent/30 text-xogun-accent text-[10px]">{s.label}</span>
                            ))
                          : (p.config?.tools || []).map(t => (
                              <span key={t} className="badge border-xogun-border text-xogun-muted text-[10px]">{TOOL_LABELS[t] || t}</span>
                            ))
                        }
                      </div>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <button onClick={() => approve(p)} className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-green-500/30 text-green-400 hover:bg-green-500/10 transition-colors">
                        <CheckCircle size={13} /> {tx("Aprobar")}
                      </button>
                      <button onClick={() => reject(p)} className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-xogun-red/30 text-xogun-red hover:bg-xogun-red/10 transition-colors">
                        <XCircle size={13} /> {tx("Rexeitar")}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        }
      </div>

      <div>
        <h2 className="font-display text-xl text-xogun-accent mb-5">{tx("Presets aprobados")}</h2>
        {approved.length === 0 ? <p className="text-xogun-muted text-sm">{tx("Non hai presets aprobados aínda.")}</p> : (
          <div className="space-y-2">
            {approved.map(p => {
              const isScoreTemplate = p.config?.scoreSections?.length > 0
              return (
                <div key={p.id} className="card flex items-center gap-3">
                  <Gamepad2 size={16} className="text-xogun-accent flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{p.name}</p>
                    <p className="text-xogun-muted text-xs">
                      {p.games?.name || tx("Xogo descoñecido")} · {isScoreTemplate ? tx("Plantilla de marcador") : tx("Preset de ferramentas")}
                    </p>
                  </div>
                  <button onClick={() => remove(p)} className="btn-ghost p-2 hover:text-xogun-red flex-shrink-0" aria-label={tx("Eliminar {0}", p.name)}><XCircle size={15} /></button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
