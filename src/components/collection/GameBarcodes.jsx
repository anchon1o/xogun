import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../../lib/supabase'
import { Barcode, Loader2, Pencil, Check, X, ArrowRightLeft } from 'lucide-react'
import { BarcodeInput, cleanCode } from './BarcodeScan'
import { confirmDialog } from '../shared/ConfirmHost'
import { tx } from '../../i18n'

// Códigos de barras dun xogo (Plan 1.3): ver os gardados e vincular un novo desde a ficha.
// Corrixir (cambiar os números ou mover un código doutro xogo a este) só quen o vinculou ou un admin,
// igual que a regra game_barcodes_update. Se a táboa non existe, o bloque non se amosa.
export default function GameBarcodes({ game, user, isAdmin, toast }) {
  const [codes, setCodes] = useState(null)       // null = cargando ou sen táboa
  const [unavailable, setUnavailable] = useState(false)
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [conflict, setConflict] = useState(null) // { code, created_by, game: {id, name} }
  const [editing, setEditing] = useState(null)   // código que se está corrixindo
  const [editValue, setEditValue] = useState('')

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('game_barcodes')
      .select('code, created_by, created_at').eq('game_id', game.id).order('created_at')
    if (error) { setUnavailable(true); return }
    setCodes(data || [])
  }, [game.id])
  useEffect(() => { load() }, [load])

  const canFix = row => !!user && (isAdmin || row.created_by === user.id)

  async function onCode(c) {
    setConflict(null)
    if (codes?.some(r => r.code === c)) { toast.info(tx("Ese código xa está vinculado a este xogo")); setAdding(false); return }
    setBusy(true)
    const { data: existing, error: e1 } = await supabase.from('game_barcodes')
      .select('code, created_by, game:games(id, name)').eq('code', c).maybeSingle()
    if (e1) { setBusy(false); toast.error(tx("Non se puido vincular o código")); return }
    if (existing) { setBusy(false); setConflict(existing); return }
    const { error } = await supabase.from('game_barcodes').insert({ code: c, game_id: game.id, created_by: user.id })
    setBusy(false)
    if (error) { toast.error(tx("Non se puido vincular o código")); return }
    toast.success(tx("Código vinculado a {0}", game.name))
    setAdding(false)
    load()
  }

  async function moveHere() {
    const c = conflict
    if (!(await confirmDialog(tx("O código {0} está vinculado a «{1}». Movelo a «{2}»?", c.code, c.game?.name || '?', game.name), { confirmLabel: tx("Mover") }))) return
    setBusy(true)
    const { data, error } = await supabase.from('game_barcodes').update({ game_id: game.id }).eq('code', c.code).select('code')
    setBusy(false)
    if (error || !data?.length) { toast.error(tx("Non se puido corrixir o código")); return }
    toast.success(tx("Código movido a {0}", game.name))
    setConflict(null); setAdding(false)
    load()
  }

  async function saveEdit(e) {
    e.preventDefault()
    const c = cleanCode(editValue)
    if (!c) { toast.error(tx("Un código de barras ten entre 8 e 14 números")); return }
    if (c === editing) { setEditing(null); return }
    setBusy(true)
    const { data, error } = await supabase.from('game_barcodes').update({ code: c }).eq('code', editing).select('code')
    setBusy(false)
    if (error) { toast.error(error.code === '23505' ? tx("Ese código xa está vinculado a outro xogo") : tx("Non se puido corrixir o código")); return }
    if (!data?.length) { toast.error(tx("Non se puido corrixir o código")); return }
    toast.success(tx("Código corrixido"))
    setEditing(null)
    load()
  }

  if (unavailable || !user) return null

  return (
    <div className="rounded-xl bg-xogun-surface border border-xogun-border p-3 space-y-2">
      <div className="flex items-center gap-2">
        <Barcode size={15} className="text-xogun-muted" />
        <p className="text-sm flex-1">{tx("Código de barras")}</p>
        {!adding && codes && (
          <button onClick={() => { setAdding(true); setConflict(null) }} className="btn-ghost text-xs px-2 py-1">
            {codes.length ? tx("+ Outro") : tx("Vincular")}
          </button>
        )}
      </div>

      {codes === null ? (
        <p className="text-xs text-xogun-muted flex items-center gap-1"><Loader2 size={12} className="animate-spin" /> {tx("Cargando…")}</p>
      ) : codes.length === 0 && !adding ? (
        <p className="text-xs text-xogun-muted">{tx("Aínda sen código. Vincúlao e a próxima vez que alguén escanee a caixa sairá este xogo.")}</p>
      ) : (
        <ul className="space-y-1">
          {codes.map(r => (
            <li key={r.code} className="flex items-center gap-2 min-h-[36px]">
              {editing === r.code ? (
                <form onSubmit={saveEdit} className="flex gap-1.5 flex-1">
                  <input autoFocus className="input flex-1 font-mono text-sm py-1.5" inputMode="numeric" autoComplete="off"
                    value={editValue} onChange={e => setEditValue(e.target.value)} aria-label={tx("Números do código de barras")} />
                  <button type="submit" disabled={busy} className="w-9 h-9 rounded-lg bg-xogun-accent text-xogun-bg flex items-center justify-center" aria-label={tx("Gardar")}>
                    {busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={15} />}
                  </button>
                  <button type="button" onClick={() => setEditing(null)} className="w-9 h-9 rounded-lg border border-xogun-border flex items-center justify-center" aria-label={tx("Cancelar")}>
                    <X size={15} />
                  </button>
                </form>
              ) : (
                <>
                  <span className="font-mono text-sm flex-1 tracking-wide">{r.code}</span>
                  {canFix(r) && (
                    <button onClick={() => { setEditing(r.code); setEditValue(r.code) }} className="w-9 h-9 rounded-lg hover:bg-xogun-card flex items-center justify-center text-xogun-muted" aria-label={tx("Corrixir o código {0}", r.code)}>
                      <Pencil size={14} />
                    </button>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {adding && (
        <div className="pt-1">
          {conflict ? (
            <div className="space-y-2">
              <p className="text-xs leading-relaxed">{tx("O código {0} xa está vinculado a «{1}».", conflict.code, conflict.game?.name || '?')}</p>
              {canFix(conflict) ? (
                <button onClick={moveHere} disabled={busy} className="btn-secondary text-xs px-3 py-2 flex items-center gap-1.5">
                  {busy ? <Loader2 size={13} className="animate-spin" /> : <ArrowRightLeft size={13} />} {tx("Movelo a este xogo")}
                </button>
              ) : (
                <p className="text-xs text-xogun-muted">{tx("Se está mal, pídelle a un admin que o corrixa.")}</p>
              )}
              <button onClick={() => setConflict(null)} className="btn-ghost text-xs px-2 py-1">{tx("Probar outro")}</button>
            </div>
          ) : busy ? (
            <p className="text-xs text-xogun-muted flex items-center gap-1"><Loader2 size={12} className="animate-spin" /> {tx("Gardando…")}</p>
          ) : (
            <BarcodeInput onCode={onCode} toast={toast} submitLabel={tx("Vincular")} />
          )}
          <button onClick={() => { setAdding(false); setConflict(null) }} className="btn-ghost text-xs px-2 py-1 mt-2">{tx("Cancelar")}</button>
        </div>
      )}
    </div>
  )
}
