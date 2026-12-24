import { Link } from 'react-router-dom'
import { History, ChevronRight } from 'lucide-react'
import { tx, locale } from '../../i18n'

// Plan 35.2 «Última vez que o xogaches» (ficha → Xogar): a túa última partida
// rematada visible deste xogo, con quen, quen gañou, duración e notas, para
// lembrar as regras da casa antes de explicalo. «Estou» = conta ou nome igual
// ao meu (como en Rivais); se non, a última que gardei eu.
export function findMyLastPlay(plays, userId, myName) {
  if (!plays?.length || !userId) return null
  const me = (myName || '').trim().toLowerCase()
  const isMe = p => p.userId === userId || (me && !p.userId && p.name.trim().toLowerCase() === me)
  const played = plays.find(m => m.players.some(isMe))
  if (played) return { match: played, isMe, saved: false }
  const saved = plays.find(m => m.createdBy === userId)
  return saved ? { match: saved, isMe, saved: true } : null
}

export function agoLabel(date) {
  const d = new Date(date)
  if (isNaN(d)) return ''
  const start = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const days = Math.round((start(new Date()) - start(d)) / 86400000)
  if (days <= 0) return tx("hoxe")
  if (days === 1) return tx("onte")
  if (days < 14) return tx("hai {0} días", days)
  if (days < 60) return tx("hai {0} semanas", Math.round(days / 7))
  if (days < 365) return tx("hai {0} meses", Math.round(days / 30))
  const y = Math.floor(days / 365)
  return y === 1 ? tx("hai máis dun ano") : tx("hai máis de {0} anos", y)
}

export default function LastTimePlayed({ plays, userId, myName, gameId, onClose }) {
  const found = findMyLastPlay(plays, userId, myName)
  if (!found) return null
  const { match, isMe, saved } = found
  const others = match.players.filter(p => !isMe(p)).map(p => p.name)
  const winners = match.players.filter(p => p.winner).map(p => (isMe(p) ? tx("ti") : p.name))
  const when = new Date(match.date).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <div className="card p-3 mb-3">
      <div className="flex items-start gap-2">
        <History size={16} className="text-xogun-accent mt-0.5 flex-shrink-0" aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className="text-sm">
            <span className="text-xogun-muted">{saved ? tx("Última partida que gardaches:") : tx("Última vez que o xogaches:")}</span>{' '}
            <b className="text-xogun-text">{agoLabel(match.date)}</b>{' '}
            <span className="text-xogun-muted text-xs">({when})</span>
          </p>
          <p className="text-xs text-xogun-muted mt-1">
            {others.length > 0 && <>{tx("Con: {0}", others.join(', '))}</>}
            {winners.length > 0 && <>{others.length > 0 && ' · '}🏆 {winners.join(', ')}</>}
            {match.mins ? <>{(others.length > 0 || winners.length > 0) && ' · '}{match.mins} min</> : null}
          </p>
          {match.notes && <p className="text-xs mt-1 whitespace-pre-line break-words">📝 {match.notes}</p>}
        </div>
        <Link to={`/partidas?xogo=${gameId}&partida=${match.id}`} onClick={onClose}
          className="p-2 -m-1 text-xogun-muted hover:text-xogun-accent flex-shrink-0" aria-label={tx("Ver a partida")}>
          <ChevronRight size={16} />
        </Link>
      </div>
    </div>
  )
}
