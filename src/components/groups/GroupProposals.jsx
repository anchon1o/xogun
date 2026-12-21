import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Vote, ThumbsUp, Trash2, CalendarDays, Users, Clock, Sparkles, Trophy, CalendarCheck, X, Check } from 'lucide-react'
import { useGroupProposals } from '../../hooks/useGroupProposals'
import { displayName } from '../../hooks/useGroups'
import { useToast } from '../../contexts/ToastContext'
import { useAuth } from '../../contexts/AuthContext'
import { UserAvatar } from '../../hooks/useAvatars'
import { confirmDialog } from '../shared/ConfirmHost'
import ImagePreview from '../shared/ImagePreview'
import SessionSummary from './SessionSummary'
import SessionBring from './SessionBring'
import { supabase } from '../../lib/supabase'
import { scrollBehavior } from '../../lib/motion'
import useEscapeKey from '../../hooks/useEscapeKey'
import { tx, locale } from '../../i18n'

const SHOWN = 3
const SHOWN_ITEMS = 5 // xogos á vista en cada proposta; o resto con «Ver os N restantes» (Plan 14.5)

function playersLabel(g) {
  if (!g.min_players && !g.max_players) return '?'
  if (g.min_players === g.max_players) return `${g.min_players}`
  return `${g.min_players || '?'}–${g.max_players || '?'}`
}
function gameMins(g) {
  if (g.min_duration && g.max_duration) return Math.round((g.min_duration + g.max_duration) / 2)
  return g.min_duration || g.max_duration || null
}

function fmtDay(d) {
  try {
    return new Date(`${d}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })
  } catch { return d }
}


function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Pechar a proposta: día e hora, xogos (os máis votados marcados) e a quen convidar
function CloseProposalModal({ proposal, group, userId, onClose, onConfirm }) {
  const items = [...proposal.items].sort((a, b) => b.voters.length - a.voters.length || a.order - b.order)
  const top = items[0]?.voters.length || 0
  const [date, setDate] = useState(proposal.play_on || '')
  const [time, setTime] = useState('18:00')
  const [games, setGames] = useState(() => new Set(
    top > 0 ? items.filter(it => it.voters.length > 0).map(it => it.game_id) : items.slice(0, 1).map(it => it.game_id),
  ))
  const others = group.members.filter(m => m.id !== userId)
  const [invite, setInvite] = useState(() => new Set(others.map(m => m.id)))
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  useEscapeKey(() => { if (!saving) onClose() })

  const toggle = (setter, id) => setter(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  const past = date && date < todayStr()

  async function submit() {
    if (!date || saving) return
    setSaving(true)
    const plannedAt = new Date(`${date}T${time || '18:00'}:00`).toISOString()
    const ok = await onConfirm({ plannedAt, gameIds: items.filter(it => games.has(it.game_id)).map(it => it.game_id), inviteIds: [...invite], notes })
    setSaving(false)
    if (ok) onClose()
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => !saving && onClose()}>
      <div className="modal max-w-sm max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={tx("Pechar a quedada")}>
        <div className="modal-header">
          <h3 className="font-display text-sm text-xogun-accent truncate">{tx("Pechar a quedada")}</h3>
          <button onClick={onClose} aria-label={tx("Pechar")}><X size={18} className="text-xogun-muted" /></button>
        </div>
        <div className="p-4 space-y-4">
          <p className="text-sm truncate">{proposal.title}</p>
          <div className="grid grid-cols-2 gap-3">
            <label className="min-w-0">
              <span className="label mb-0.5 block">{tx("Día")}</span>
              <input type="date" className="input py-1 text-sm" value={date} onChange={e => setDate(e.target.value)} />
            </label>
            <label className="min-w-0">
              <span className="label mb-0.5 block">{tx("Hora")}</span>
              <input type="time" className="input py-1 text-sm" value={time} onChange={e => setTime(e.target.value)} />
            </label>
          </div>
          {past && <p className="text-[11px] text-xogun-red -mt-2">{tx("Ese día xa pasou")}</p>}

          <div>
            <span className="label mb-1 block">{tx("Xogos")} <span className="text-xogun-muted font-normal">· {tx("marcados os máis votados")}</span></span>
            <ul className="space-y-1">
              {items.map(it => (
                <li key={it.game_id}>
                  <label className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-xogun-surface cursor-pointer">
                    <input type="checkbox" checked={games.has(it.game_id)} onChange={() => toggle(setGames, it.game_id)} className="accent-xogun-accent w-4 h-4" />
                    <span className="text-sm flex-1 min-w-0 truncate">{it.game.name}</span>
                    {it.voters.length > 0 && <span className="text-[11px] text-xogun-accent flex-shrink-0">👍 {it.voters.length}</span>}
                  </label>
                </li>
              ))}
            </ul>
          </div>

          {others.length > 0 && (
            <div>
              <span className="label mb-1 block flex items-center gap-1.5"><Users size={11} /> {tx("Convidar")}</span>
              <ul className="space-y-1">
                {others.map(m => (
                  <li key={m.id}>
                    <label className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-xogun-surface cursor-pointer">
                      <input type="checkbox" checked={invite.has(m.id)} onChange={() => toggle(setInvite, m.id)} className="accent-xogun-accent w-4 h-4" />
                      <UserAvatar profile={m} size={24} />
                      <span className="text-sm truncate">{displayName(m)}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <label className="block">
            <span className="label mb-0.5 block">{tx("Notas (opcional)")}</span>
            <textarea className="input text-sm" rows={2} placeholder={tx("Onde quedamos, que levar...")} value={notes} onChange={e => setNotes(e.target.value)} />
          </label>
          <p className="text-[11px] text-xogun-muted">{tx("Crearase a sesión no Calendario e os convidados recibirán un aviso para dicir se van.")}</p>
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="btn-secondary" disabled={saving}>{tx("Cancelar")}</button>
          <button onClick={submit} disabled={!date || saving} className="btn-primary flex items-center gap-1.5 disabled:opacity-50">
            <CalendarCheck size={14} /> {saving ? tx("Gardando…") : tx("Poñer no calendario")}
          </button>
        </div>
      </div>
    </div>
  )
}

function fmtWhen(iso) {
  try {
    return new Date(iso).toLocaleString(locale, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
  } catch { return '' }
}

function ProposalCard({ proposal, group, userId, highlight, onVote, onRemove, onOpenGame, onCloseProposal, session }) {
  const nameOf = id => displayName(group.members.find(m => m.id === id))
  const author = nameOf(proposal.created_by)
  // Orde: máis votos primeiro; empate = a orde en que se mandaron
  const closed = !!proposal.closed_at
  const chosen = new Set(proposal.chosen || [])
  const items = [...proposal.items].sort((a, b) =>
    (closed ? (chosen.has(b.game_id) ? 1 : 0) - (chosen.has(a.game_id) ? 1 : 0) : 0)
    || b.voters.length - a.voters.length || a.order - b.order)
  const top = items[0]?.voters.length || 0
  const voters = new Set(proposal.items.flatMap(it => it.voters))
  const canRemove = proposal.created_by === userId || group.isAdmin
  const [expanded, setExpanded] = useState(false)
  // Pechada: só os escollidos á vista; aberta: os 5 máis votados (6 se só sobra un)
  const limit = closed ? Math.max(chosen.size, 1) : SHOWN_ITEMS
  const shownItems = expanded || items.length <= limit + 1 ? items : items.slice(0, limit)
  const hiddenItems = items.length - shownItems.length

  return (
    <div id={`proposta-${proposal.id}`} className={`card min-w-0 space-y-3 ${highlight ? 'border-xogun-accent ring-1 ring-xogun-accent/40' : ''}`}>
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-medium leading-tight">{proposal.title}</p>
          <p className="text-xogun-muted text-[11px] flex flex-wrap gap-x-3 mt-0.5">
            {proposal.play_on && <span className="flex items-center gap-1 text-xogun-accent"><CalendarDays size={11} />{fmtDay(proposal.play_on)}</span>}
            <span>{tx("Propón {0}", proposal.created_by === userId ? tx("ti") : author)} · {new Date(proposal.created_at).toLocaleDateString(locale)}</span>
            <span>{voters.size === 0 ? tx("Sen votos aínda") : voters.size === 1 ? tx("1 persoa votou") : tx("{0} persoas votaron", voters.size)}</span>
          </p>
        </div>
        {canRemove && (
          <button onClick={() => onRemove(proposal)} className="btn-ghost p-2 hover:text-xogun-red" aria-label={tx("Eliminar a proposta")}>
            <Trash2 size={14} />
          </button>
        )}
      </div>

      {closed && (
        <div className="rounded-lg border border-xogun-accent/40 bg-xogun-accent/10 px-3 py-2 text-xs flex items-center gap-2">
          <CalendarCheck size={15} className="text-xogun-accent flex-shrink-0" />
          <span className="flex-1 min-w-0">
            <span className="font-medium text-xogun-text">{tx("Quedada pechada")}</span>
            {session?.planned_at && <span className="block text-xogun-muted first-letter:uppercase">{fmtWhen(session.planned_at)}</span>}
          </span>
          {proposal.match_id && session && (
            <Link to={`/calendario?sesion=${proposal.match_id}`} className="text-xogun-accent font-medium flex-shrink-0 py-1">{tx("Ver no calendario")}</Link>
          )}
        </div>
      )}

      {closed && proposal.match_id && session?.planned_at && (
        <SessionSummary matchId={proposal.match_id} plannedAt={session.planned_at} userId={userId} />
      )}

      {/* Plan 17.2: quen leva cada xogo, ata 18 h despois da hora da quedada */}
      {closed && proposal.match_id && session?.planned_at && Date.now() < new Date(session.planned_at).getTime() + 18 * 3600 * 1000 && (
        <SessionBring matchId={proposal.match_id} userId={userId}
          games={chosen.size ? items.filter(it => chosen.has(it.game_id)).map(it => ({ id: it.game_id, name: it.game.name })) : null} />
      )}

      <ul className="space-y-1.5">
        {shownItems.map(it => {
          const mine = it.voters.includes(userId)
          const leader = !closed && top > 0 && it.voters.length === top
          const picked = closed && chosen.has(it.game_id)
          return (
            <li key={it.game_id} className={`flex items-center gap-2.5 ${closed && !picked ? 'opacity-50' : ''}`}>
              <button onClick={() => onOpenGame(it.game)} className="flex items-center gap-2.5 flex-1 min-w-0 text-left">
                <ImagePreview src={it.game.images?.[0]} alt={it.game.name} size={40} className="rounded-md flex-shrink-0" fallbackIcon="🎲" />
                <span className="min-w-0 flex-1">
                  <span className="text-sm font-medium flex items-center gap-1 min-w-0">
                    {picked && <Check size={13} className="text-xogun-accent flex-shrink-0" aria-label={tx("Escollido para a quedada")} />}
                    {leader && <Trophy size={12} className="text-xogun-accent flex-shrink-0" aria-label={tx("O máis votado")} />}
                    <span className="truncate">{it.game.name}</span>
                  </span>
                  <span className="text-xogun-muted text-[11px] flex flex-wrap gap-x-2.5">
                    <span className="flex items-center gap-1"><Users size={10} />{playersLabel(it.game)}</span>
                    {gameMins(it.game) && <span className="flex items-center gap-1"><Clock size={10} />{gameMins(it.game)} min</span>}
                    {it.owners?.length > 0 && <span className="truncate">{tx("Lévao:")} {it.owners.join(', ')}</span>}
                  </span>
                  {it.voters.length > 0 && (
                    <span className="block text-[11px] text-xogun-accent truncate">👍 {it.voters.map(id => id === userId ? tx("ti") : nameOf(id)).join(', ')}</span>
                  )}
                </span>
              </button>
              <button onClick={() => onVote(proposal.id, it.game_id)} aria-pressed={mine} disabled={closed}
                aria-label={mine ? tx("Quitar o meu voto a {0}", it.game.name) : tx("Votar {0}", it.game.name)}
                className={`flex items-center gap-1 min-w-[52px] h-10 px-2.5 rounded-lg border text-sm justify-center flex-shrink-0 transition-colors disabled:cursor-default ${mine ? 'border-xogun-accent bg-xogun-accent/20 text-xogun-text' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent/50'}`}>
                <ThumbsUp size={14} className={mine ? 'text-xogun-accent' : ''} />{it.voters.length || ''}
              </button>
            </li>
          )
        })}
      </ul>
      {(hiddenItems > 0 || (expanded && items.length > limit + 1)) && (
        <button type="button" onClick={() => setExpanded(v => !v)} aria-expanded={expanded}
          className="text-xs text-xogun-accent py-1.5 -my-1.5">
          {expanded ? tx("Ver menos")
            : closed ? (hiddenItems === 1 ? tx("Ver o outro xogo proposto") : tx("Ver os outros {0} xogos propostos", hiddenItems))
            : (hiddenItems === 1 ? tx("Ver o xogo restante") : tx("Ver os {0} restantes", hiddenItems))}
        </button>
      )}

      {!closed && canRemove && (
        <button onClick={() => onCloseProposal(proposal)} className="btn-secondary w-full text-sm flex items-center justify-center gap-1.5">
          <CalendarCheck size={14} /> {tx("Pechar e poñer no calendario")}
        </button>
      )}
    </div>
  )
}

export default function GroupProposals({ group, userId, highlightId, onOpenGame }) {
  const toast = useToast()
  const { profile } = useAuth()
  const { proposals, available, loading, toggleVote, removeProposal, closeProposal } = useGroupProposals(group.id, userId)
  const [showAll, setShowAll] = useState(false)
  const [closing, setClosing] = useState(null)
  const [sessions, setSessions] = useState({})

  // Sesións das propostas pechadas (para amosar o día e a hora)
  const matchIds = proposals.map(p => p.match_id).filter(Boolean).join(',')
  useEffect(() => {
    if (!matchIds) return
    let alive = true
    supabase.from('matches').select('id, planned_at').in('id', matchIds.split(',')).then(({ data }) => {
      if (alive) setSessions(prev => ({ ...prev, ...Object.fromEntries((data || []).map(m => [m.id, m])) }))
    })
    return () => { alive = false }
  }, [matchIds])

  // Chegar desde a notificación: baixar ata a proposta
  useEffect(() => {
    if (!highlightId || loading) return
    const idx = proposals.findIndex(p => p.id === highlightId)
    if (idx >= SHOWN) setShowAll(true)
    const t = setTimeout(() => document.getElementById(`proposta-${highlightId}`)?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' }), 150)
    return () => clearTimeout(t)
  }, [highlightId, loading, proposals.length]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!available) return null

  async function onVote(proposalId, gameId) {
    const { error } = await toggleVote(proposalId, gameId)
    if (error) toast.error(tx("Non se puido gardar o voto"))
  }
  async function onRemove(p) {
    if (!(await confirmDialog(tx("Eliminar a proposta «{0}» e os seus votos?", p.title), { confirmLabel: tx("Eliminar"), danger: true }))) return
    const { error } = await removeProposal(p.id)
    if (error) toast.error(tx("Non se puido eliminar")); else toast.success(tx("Proposta eliminada"))
  }

  async function onConfirmClose(data) {
    const p = closing
    const { data: match, error } = await closeProposal({ proposal: p, group, authorName: displayName(profile) || tx("Alguén"), ...data })
    if (error) { toast.error(tx("Non se puido crear a sesión — téntao de novo")); return false }
    setSessions(prev => ({ ...prev, [match.id]: { id: match.id, planned_at: data.plannedAt } }))
    toast.success(tx("Quedada no calendario"))
    return true
  }

  const visible = showAll ? proposals : proposals.slice(0, SHOWN)

  return (
    <section className="space-y-2">
      <h2 className="font-display text-lg text-xogun-accent flex items-center gap-2"><Vote size={16} /> {tx("Propostas para xogar")}</h2>
      {loading ? <p className="text-xogun-muted text-sm">{tx("Cargando…")}</p> : proposals.length === 0 ? (
        <div className="card text-sm text-xogun-muted space-y-2">
          <p>{tx("Aínda non hai propostas. En «Que xogamos?» escolle uns cantos xogos e toca «Mandar ao grupo»: aquí cada quen vota os que lle apetecen.")}</p>
          <Link to={`/que-xogamos?grupo=${group.id}`} className="btn-secondary text-xs inline-flex items-center gap-1.5"><Sparkles size={13} /> {tx("Que xogamos?")}</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
          {visible.map(p => (
            <ProposalCard key={p.id} proposal={p} group={group} userId={userId} highlight={p.id === highlightId}
              onVote={onVote} onRemove={onRemove} onOpenGame={onOpenGame}
              onCloseProposal={setClosing} session={p.match_id ? sessions[p.match_id] : null} />
          ))}
        </div>
      )}
      {closing && (
        <CloseProposalModal proposal={closing} group={group} userId={userId} onClose={() => setClosing(null)} onConfirm={onConfirmClose} />
      )}
      {proposals.length > SHOWN && (
        <button onClick={() => setShowAll(v => !v)} className="text-sm text-xogun-accent">
          {showAll ? tx("Ver menos") : tx("Ver anteriores ({0})", proposals.length - SHOWN)}
        </button>
      )}
    </section>
  )
}
