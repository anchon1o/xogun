import { useEffect, useMemo, useState } from 'react'
import { X, Trophy, Trash2, Save } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../contexts/ToastContext'
import { confirmDialog } from '../shared/ConfirmHost'
import { tx } from '../../i18n'
import useEscapeKey from '../../hooks/useEscapeKey'
import { MatchPhotoPicker } from './MatchPhoto'
import { ExpansionPicker } from './MatchExpansions'
import { useAuth } from '../../contexts/AuthContext'
import { fetchLinkablePeople, nameIndex } from '../../lib/linkPlayers'
import { isDefaultPlayerName } from '../../lib/frequentPlayers'
import { queueMatchNotify } from '../../lib/matchNotify'

// Editar unha partida gardada (só quen a creou, RLS): data, duración, puntos,
// gañadores, nomes dos convidados e notas. Tamén eliminala con confirmDialog.
// 53.2: un xogador gardado polo nome (`guest_name`) pódese ligar á conta dunha persoa
// da miña xente (ou á miña), ou desligar; o `guest_name` consérvase.
function toDateInput(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const p = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export default function EditMatchModal({ match, onClose, onSaved, onDeleted }) {
  const toast = useToast()
  const gameName = match.game_name || match.games?.name || tx("Sen xogo")
  const dateField = match.status === 'planned' ? 'planned_at' : 'finished_at'
  const [date, setDate] = useState(() => toDateInput(match[dateField] || match.created_at))
  const [minutes, setMinutes] = useState(match.duration_mins ?? '')
  const [notes, setNotes] = useState(match.notes || '')
  const [players, setPlayers] = useState(() =>
    [...(match.match_players || [])]
      .sort((a, b) => (b.score?.total || 0) - (a.score?.total || 0))
      .map(p => ({
        id: p.id,
        isGuest: !p.user_id,
        // Ligable: ten nome gardado (Marcador, «Apuntar») ou é convidado
        linkable: !!p.guest_name || !p.user_id,
        guestName: p.guest_name || '',
        account: p.user_id || '',
        origAccount: p.user_id || '',
        name: p.profiles?.display_name || p.guest_name || '',
        total: typeof p.score?.total === 'number' ? String(p.score.total) : '',
        winner: !!p.winner,
        color: p.player_color || '#c8a96e',
        score: p.score || {},
      })))
  const [saving, setSaving] = useState(false)
  // Foto da mesa (15.2): só se envía se cambiou (sen a columna, o resto gárdase igual)
  const [photo, setPhoto] = useState(match.photo_url || null)
  const [uploading, setUploading] = useState(false)
  // Expansións coas que se xogou (28.1): só se envían se cambiaron
  const initialExp = Array.isArray(match.expansion_ids) ? match.expansion_ids : []
  const [expansions, setExpansions] = useState(initialExp)
  useEscapeKey(() => { if (!saving && !uploading) onClose() })
  // Contas ás que se pode ligar (53.2): eu + a miña xente
  const { user } = useAuth()
  const [people, setPeople] = useState([])
  const anyLinkable = players.some(p => p.linkable)
  useEffect(() => {
    if (!anyLinkable || !user?.id) return
    let alive = true
    fetchLinkablePeople(user.id).then(list => { if (alive) setPeople(list) }).catch(() => {})
    return () => { alive = false }
  }, [anyLinkable, user?.id])
  const peopleById = useMemo(() => new Map(people.map(p => [p.id, p])), [people])
  const byName = useMemo(() => nameIndex(people), [people])

  function setPlayer(id, patch) {
    setPlayers(ps => ps.map(p => p.id === id ? { ...p, ...patch } : p))
  }

  async function handleSave() {
    setSaving(true)
    const mins = parseInt(minutes, 10)
    const duration = Number.isFinite(mins) && mins > 0 ? Math.min(mins, 1440) : null
    const updates = { duration_mins: duration, notes: notes.trim() || null }
    if ((photo || null) !== (match.photo_url || null)) updates.photo_url = photo || null
    const expChanged = [...expansions].sort().join(',') !== [...initialExp].sort().join(',')
    if (expChanged) updates.expansion_ids = expansions.length ? expansions : null
    if (date) {
      // Mantén a hora orixinal e cambia só o día
      const prev = new Date(match[dateField] || match.created_at || Date.now())
      const [y, m, d] = date.split('-').map(Number)
      const next = new Date(prev)
      next.setFullYear(y, m - 1, d)
      if (!isNaN(next)) updates[dateField] = next.toISOString()
    }
    const scored = players.map(p => {
      const n = Number(String(p.total).replace(',', '.'))
      return { ...p, totalNum: p.total === '' || !Number.isFinite(n) ? null : n, name: p.name.trim() || tx("Convidado") }
    })
    if (scored.some(p => p.totalNum !== null)) {
      updates.scores = Object.fromEntries(scored.map(p => [p.name, p.totalNum ?? 0]))
    }
    let { error } = await supabase.from('matches').update(updates).eq('id', match.id)
    // Base sen a columna `expansion_ids`: gárdase o resto e avísase
    let expLost = false
    if (error && expChanged) {
      const { expansion_ids, ...rest } = updates
      ;({ error } = await supabase.from('matches').update(rest).eq('id', match.id))
      if (!error) expLost = true
    }
    if (!error) {
      for (const p of scored) {
        const row = {
          winner: p.winner,
          score: p.totalNum === null ? (() => { const { total, ...rest } = p.score; return rest })() : { ...p.score, total: p.totalNum },
        }
        if (p.linkable) {
          if (p.account !== p.origAccount) row.user_id = p.account || null
          // Sen conta, o nome escrito; con conta, consérvase o nome gardado
          if (!p.account) row.guest_name = p.name
          else if (!p.guestName) row.guest_name = p.name
        } else if (p.isGuest) row.guest_name = p.name
        const res = await supabase.from('match_players').update(row).eq('id', p.id)
        if (res.error) { error = res.error; break }
      }
    }
    setSaving(false)
    if (error) { toast.error(tx("Non se puido gardar a partida — téntao de novo")); return }
    toast.success(tx("Partida actualizada"))
    // 54.1: aviso ás contas que se acaban de ligar
    const newly = scored.filter(p => p.linkable && p.account && p.account !== p.origAccount).map(p => p.account)
    if (newly.length) queueMatchNotify(user?.id, match.id, newly, gameName)
    if (expLost) toast.error(tx("As expansións non se puideron gardar coa partida"))
    onSaved?.()
    onClose()
  }

  async function handleDelete() {
    const ok = await confirmDialog(
      tx("Eliminar a partida de {0}? Non se pode desfacer. As veces xogado da colección non cambian.", gameName),
      { danger: true, confirmLabel: tx("Eliminar"), cancelLabel: tx("Cancelar") })
    if (!ok) return
    setSaving(true)
    const { error } = await supabase.from('matches').delete().eq('id', match.id)
    setSaving(false)
    if (error) { toast.error(tx("Non se puido eliminar a partida")); return }
    toast.success(tx("Partida eliminada"))
    onDeleted?.(match.id)
    onClose()
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal max-w-sm max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="font-display text-sm text-xogun-accent truncate">{tx("Editar partida")}</h3>
          <button onClick={onClose} aria-label={tx("Pechar")}><X size={18} className="text-xogun-muted" /></button>
        </div>
        <div className="p-4 space-y-4">
          <p className="text-sm truncate">{gameName}</p>
          <div className="flex gap-3">
            <label className="flex-1 min-w-0">
              <span className="label mb-0.5 block">{tx("Data")}</span>
              <input type="date" className="input py-1 text-sm" value={date} onChange={e => setDate(e.target.value)} />
            </label>
            <label className="w-24 flex-shrink-0">
              <span className="label mb-0.5 block">{tx("Duración")}</span>
              <span className="flex items-center gap-1">
                <input type="number" inputMode="numeric" min="1" max="1440" className="input py-1 text-sm text-center"
                  value={minutes} onChange={e => setMinutes(e.target.value)} placeholder="—" />
                <span className="text-xogun-muted text-xs">min</span>
              </span>
            </label>
          </div>

          {players.length > 0 && (
            <div>
              <p className="label mb-1">{tx("Xogadores e puntos")} <span className="text-xogun-muted font-normal">· {tx("toca a copa para o gañador")}</span></p>
              <div className="space-y-1.5">
                {players.map(p => {
                  const editable = p.linkable ? !p.account : p.isGuest
                  const shownName = p.linkable && p.account && p.account !== p.origAccount
                    ? (peopleById.get(p.account)?.name || p.name) : p.name
                  return (
                  <div key={p.id} className={`px-2 py-1.5 rounded-lg border ${p.winner ? 'border-xogun-accent/50 bg-xogun-accent/10' : 'border-xogun-border'}`}>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
                    {editable ? (
                      <input className="input py-1 text-sm flex-1 min-w-0" value={p.name} aria-label={tx("Nome")}
                        onChange={e => setPlayer(p.id, { name: e.target.value })} />
                    ) : (
                      <span className="flex-1 min-w-0 text-sm truncate">{shownName}</span>
                    )}
                    <input type="text" inputMode="decimal" className="input py-1 text-sm text-center w-16 flex-shrink-0"
                      value={p.total} placeholder="—" aria-label={tx("Puntos de {0}", p.name)}
                      onChange={e => setPlayer(p.id, { total: e.target.value })} />
                    <button type="button" onClick={() => setPlayer(p.id, { winner: !p.winner })}
                      aria-pressed={p.winner} aria-label={tx("Gañador: {0}", p.name)}
                      className={`w-9 h-9 flex items-center justify-center rounded-lg flex-shrink-0 ${p.winner ? 'text-xogun-accent' : 'text-xogun-muted/50 hover:text-xogun-muted'}`}>
                      <Trophy size={16} />
                    </button>
                  </div>
                  {p.linkable && people.length > 0 && (
                    <AccountSelect player={p} players={players} people={people} byName={byName}
                      onChange={account => setPlayer(p.id, { account })} />
                  )}
                  </div>
                  )
                })}
              </div>
            </div>
          )}

          {match.game_id && (
            <ExpansionPicker gameId={match.game_id} gameName={match.games?.name || match.game_name} value={expansions} onChange={setExpansions} />
          )}

          {match.status === 'finished' && (
            <div>
              <p className="label mb-1">{tx("Foto da mesa")}</p>
              <MatchPhotoPicker value={photo} onChange={setPhoto} onBusy={setUploading} />
            </div>
          )}

          <label className="block">
            <span className="label mb-0.5 block">{tx("Notas")}</span>
            <textarea className="input text-sm" rows={2} value={notes} onChange={e => setNotes(e.target.value)}
              placeholder={tx("Expansión, variante, algo que lembrar…")} />
          </label>
        </div>
        <div className="modal-footer justify-between">
          <button onClick={handleDelete} disabled={saving}
            className="btn-ghost text-xogun-red flex items-center gap-1.5 disabled:opacity-50">
            <Trash2 size={14} /> {tx("Eliminar")}
          </button>
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-secondary">{tx("Cancelar")}</button>
            <button onClick={handleSave} disabled={saving || uploading} className="btn-primary disabled:opacity-50 flex items-center gap-1.5">
              <Save size={14} /> {saving ? tx("Gardando...") : tx("Gardar")}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Selector «Conta» dun xogador (53.2). Primeiro a persoa co mesmo nome, se a hai.
function AccountSelect({ player, players, people, byName, onChange }) {
  const taken = new Set(players.filter(o => o.id !== player.id && o.account).map(o => o.account))
  const sameName = !isDefaultPlayerName(player.name) ? byName.get(player.name.trim().toLowerCase()) : null
  const options = people
    .filter(p => !taken.has(p.id) || p.id === player.account)
    .sort((a, b) => (b.id === sameName) - (a.id === sameName) || (b.me - a.me) || a.name.localeCompare(b.name))
  // A conta actual pode non estar na miña xente (p. ex. xa non somos amizades)
  const unknown = player.account && !options.some(o => o.id === player.account)
  const suggest = !player.account && sameName && !taken.has(sameName)
  return (
    <div className="flex items-center gap-2 mt-1.5 pl-[18px]">
      <label className="flex-1 min-w-0 flex items-center gap-1.5">
        <span className="text-[11px] text-xogun-muted flex-shrink-0">{tx("Conta")}</span>
        <select className="input py-1 text-xs flex-1 min-w-0" value={player.account}
          aria-label={tx("Conta de {0}", player.name)}
          onChange={e => onChange(e.target.value)}>
          <option value="">{tx("Sen conta (convidado)")}</option>
          {unknown && <option value={player.account}>{player.name}</option>}
          {options.map(o => (
            <option key={o.id} value={o.id}>
              {o.me ? tx("{0} (ti)", o.name) : o.name}{o.id === sameName ? ' ✓' : ''}
            </option>
          ))}
        </select>
      </label>
      {suggest && (
        <button type="button" onClick={() => onChange(sameName)}
          className="text-[11px] text-xogun-accent hover:underline flex-shrink-0 py-1">
          {tx("Ligar")}
        </button>
      )}
    </div>
  )
}
