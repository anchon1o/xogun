import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Vote, ThumbsUp, Trash2, CalendarDays, Users, Clock, Sparkles, Trophy } from 'lucide-react'
import { useGroupProposals } from '../../hooks/useGroupProposals'
import { displayName } from '../../hooks/useGroups'
import { useToast } from '../../contexts/ToastContext'
import { confirmDialog } from '../shared/ConfirmHost'
import ImagePreview from '../shared/ImagePreview'
import { tx, locale } from '../../i18n'

const SHOWN = 3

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

function ProposalCard({ proposal, group, userId, highlight, onVote, onRemove, onOpenGame }) {
  const nameOf = id => displayName(group.members.find(m => m.id === id))
  const author = nameOf(proposal.created_by)
  // Orde: máis votos primeiro; empate = a orde en que se mandaron
  const items = [...proposal.items].sort((a, b) => b.voters.length - a.voters.length || a.order - b.order)
  const top = items[0]?.voters.length || 0
  const voters = new Set(proposal.items.flatMap(it => it.voters))
  const canRemove = proposal.created_by === userId || group.isAdmin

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

      <ul className="space-y-1.5">
        {items.map(it => {
          const mine = it.voters.includes(userId)
          const leader = top > 0 && it.voters.length === top
          return (
            <li key={it.game_id} className="flex items-center gap-2.5">
              <button onClick={() => onOpenGame(it.game)} className="flex items-center gap-2.5 flex-1 min-w-0 text-left">
                <ImagePreview src={it.game.images?.[0]} alt={it.game.name} size={40} className="rounded-md flex-shrink-0" fallbackIcon="🎲" />
                <span className="min-w-0 flex-1">
                  <span className="text-sm font-medium flex items-center gap-1 min-w-0">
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
              <button onClick={() => onVote(proposal.id, it.game_id)} aria-pressed={mine}
                aria-label={mine ? tx("Quitar o meu voto a {0}", it.game.name) : tx("Votar {0}", it.game.name)}
                className={`flex items-center gap-1 min-w-[52px] h-10 px-2.5 rounded-lg border text-sm justify-center flex-shrink-0 transition-colors ${mine ? 'border-xogun-accent bg-xogun-accent/20 text-xogun-text' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent/50'}`}>
                <ThumbsUp size={14} className={mine ? 'text-xogun-accent' : ''} />{it.voters.length || ''}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default function GroupProposals({ group, userId, highlightId, onOpenGame }) {
  const toast = useToast()
  const { proposals, available, loading, toggleVote, removeProposal } = useGroupProposals(group.id, userId)
  const [showAll, setShowAll] = useState(false)

  // Chegar desde a notificación: baixar ata a proposta
  useEffect(() => {
    if (!highlightId || loading) return
    const idx = proposals.findIndex(p => p.id === highlightId)
    if (idx >= SHOWN) setShowAll(true)
    const t = setTimeout(() => document.getElementById(`proposta-${highlightId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150)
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
              onVote={onVote} onRemove={onRemove} onOpenGame={onOpenGame} />
          ))}
        </div>
      )}
      {proposals.length > SHOWN && (
        <button onClick={() => setShowAll(v => !v)} className="text-sm text-xogun-accent">
          {showAll ? tx("Ver menos") : tx("Ver anteriores ({0})", proposals.length - SHOWN)}
        </button>
      )}
    </section>
  )
}
