import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, X, ChevronDown, ChevronRight } from 'lucide-react'
import { useNotifications } from '../../hooks/useNotifications'
import useEscapeKey from '../../hooks/useEscapeKey'
import { tx } from '../../i18n'
import { clickableProps } from '../../lib/clickable'
import { groupNotifications } from '../../lib/notificationGroups'
import { confirmDialog } from '../shared/ConfirmHost'
import { useToast } from '../../contexts/ToastContext'

const TYPE_EMOJI = {
  friend_request: '👋',
  friend_accepted: '🤝',
  suggestion_approved: '✏️',
  preset_approved: '🎲',
  game_approved: '📚',
  challenge_received: '⚔️',
  session_reminder: '📅',
  social_game: '🐺',
  group_proposal: '🗳️',
  wish_available: '🎯',
  guide_request: '📖',
  loan_request: '📦',
  loan_accepted: '🤝',
  loan_return: '📦',
  loan_declined: '📦',
  feedback_update: '💬',
  match_linked: '🏆',
  match_unlinked: '🙅',
}

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000
  if (diff < 60) return tx("agora mesmo")
  if (diff < 3600) return tx("hai {0} min", Math.floor(diff / 60))
  if (diff < 86400) return tx("hai {0} h", Math.floor(diff / 3600))
  return tx("hai {0} d", Math.floor(diff / 86400))
}

export default function NotificationBell({ userId }) {
  const { notifications, unreadCount, markAllAsRead, markManyAsRead, removeMany } = useNotifications(userId)
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(() => new Set())
  const navigate = useNavigate()
  const toast = useToast()
  useEscapeKey(() => setOpen(false), open)

  // Plan 46.2: avisos iguais seguidos (mesmo tipo, título e ligazón) nun só, co número
  const groups = useMemo(() => groupNotifications(notifications), [notifications])
  const readIds = notifications.filter(n => n.read).map(n => n.id)

  function handleClick(g) {
    if (g.unread) markManyAsRead(g.ids)
    if (g.head.link) { navigate(g.head.link); setOpen(false) }
  }

  function toggleExpanded(key) {
    setExpanded(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key); else next.add(key)
      return next
    })
  }

  async function clearRead() {
    if (!readIds.length) return
    if (!(await confirmDialog(
      readIds.length === 1 ? tx("Borrar o aviso xa lido?") : tx("Borrar os {0} avisos xa lidos?", readIds.length),
      { confirmLabel: tx("Borrar"), danger: true },
    ))) return
    const { error } = await removeMany(readIds)
    if (error) toast.error(tx("Non se puideron borrar os avisos"))
  }

  return (
    <div className="relative">
      <button onClick={() => setOpen(o => !o)} className="relative btn-ghost p-1.5" aria-label={unreadCount > 0 ? tx("Notificacións ({0} sen ler)", unreadCount) : tx("Notificacións")} aria-expanded={open}>
        <Bell size={16} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-xogun-red text-white text-[9px] flex items-center justify-center font-bold" aria-hidden="true">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-1 w-80 max-w-[90vw] card shadow-xl z-50 p-0 overflow-hidden">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-3 py-2 border-b border-xogun-border">
              <span className="text-sm font-medium mr-auto">{tx("Notificacións")}</span>
              <div className="flex items-center gap-3 whitespace-nowrap">
                {readIds.length > 0 && (
                  <button onClick={clearRead} className="text-xogun-muted text-xs hover:text-xogun-red py-1">{tx("Borrar os lidos")}</button>
                )}
                {unreadCount > 0 && (
                  <button onClick={markAllAsRead} className="text-xogun-accent text-xs hover:underline py-1">{tx("Marcar todo como lido")}</button>
                )}
              </div>
            </div>
            <div className="max-h-[min(24rem,70vh)] overflow-y-auto overscroll-contain">
              {groups.length === 0 ? (
                <p className="text-xogun-muted text-xs text-center py-8">{tx("Sen notificacións")}</p>
              ) : (
                groups.map(g => {
                  const n = g.head
                  const more = g.items.length - 1
                  const isOpen = expanded.has(g.key)
                  return (
                    <div key={g.key} className={`border-b border-xogun-border/50 last:border-0 ${g.unread ? 'bg-xogun-accent/5' : ''}`}>
                      <div {...clickableProps(() => handleClick(g))}
                        className="flex items-start gap-2 px-3 py-2.5 cursor-pointer hover:bg-xogun-surface transition-colors">
                        <span className="text-lg flex-shrink-0" aria-hidden="true">{TYPE_EMOJI[n.type] || '🔔'}</span>
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs font-medium ${g.unread ? 'text-xogun-text' : 'text-xogun-muted'}`}>{n.title}</p>
                          {n.body && <p className="text-xogun-muted text-[11px] mt-0.5 break-words">{n.body}</p>}
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="text-xogun-muted text-[10px]">{timeAgo(n.created_at)}</span>
                            {more > 0 && (
                              <button onClick={e => { e.stopPropagation(); toggleExpanded(g.key) }} aria-expanded={isOpen}
                                className="text-xogun-accent text-[10px] flex items-center gap-0.5 py-1 -my-1 hover:underline">
                                {isOpen ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
                                {more === 1 ? tx("+1 aviso parecido") : tx("+{0} avisos parecidos", more)}
                              </button>
                            )}
                          </div>
                        </div>
                        <button onClick={e => { e.stopPropagation(); removeMany(g.ids) }}
                          aria-label={more > 0 ? tx("Eliminar estes {0} avisos", g.items.length) : tx("Eliminar notificación")}
                          className="text-xogun-muted hover:text-xogun-red flex-shrink-0 w-8 h-8 -m-2 flex items-center justify-center">
                          <X size={12} />
                        </button>
                      </div>
                      {isOpen && more > 0 && (
                        <ul className="pl-10 pr-3 pb-2 space-y-1.5">
                          {g.items.slice(1).map(x => (
                            <li key={x.id} className="text-[11px] text-xogun-muted">
                              <span className={!x.read ? 'text-xogun-text' : ''}>{x.title}</span>
                              {x.body && <span className="block break-words">{x.body}</span>}
                              <span className="text-[10px]">{timeAgo(x.created_at)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
