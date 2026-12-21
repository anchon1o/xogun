import { useState, useEffect, useRef } from 'react'
import { CloudOff, UploadCloud, Trash2, Trophy } from 'lucide-react'
import { useToast } from '../../contexts/ToastContext'
import { confirmDialog } from '../shared/ConfirmHost'
import { usePendingMatches, flushPendingMatches, discardPendingMatch } from '../../lib/pendingMatches'
import { tx, locale } from '../../i18n'

// Partidas do Marcador gardadas sen rede que aínda non chegaron ao servidor (17.1).
// Ao subir algunha, `onSynced` recarga a lista de Partidas.
export default function PendingMatches({ userId, onSynced }) {
  const toast = useToast()
  const list = usePendingMatches(userId)
  const [busy, setBusy] = useState(false)
  const prevCount = useRef(list.length)

  // Subidas desde outro sitio (ao volver a rede): recargar Partidas
  useEffect(() => {
    if (list.length < prevCount.current) onSynced?.()
    prevCount.current = list.length
  }, [list.length])

  if (!list.length) return null

  async function uploadNow() {
    if (navigator.onLine === false) { toast.error(tx("Sen conexión: téntao cando volva a rede")); return }
    setBusy(true)
    const { saved, failed } = await flushPendingMatches(userId)
    setBusy(false)
    if (saved.length) toast.success(saved.length === 1 ? tx("Partida subida") : tx("{0} partidas subidas", saved.length))
    else if (failed) toast.error(tx("Non se puido subir — téntao de novo"))
    else toast.error(tx("Sen conexión co servidor"))
  }

  async function discard(e) {
    const name = e.row?.game_name || tx("Sen xogo")
    if (!(await confirmDialog(tx("Descartar a partida de «{0}»? Non se poderá recuperar.", name), { confirmLabel: tx("Descartar"), danger: true }))) return
    discardPendingMatch(e.localId)
  }

  return (
    <div className="card mb-4 border-xogun-accent/40 bg-xogun-accent/5" role="region" aria-label={tx("Partidas sen subir")}>
      <div className="flex items-center gap-2 mb-2">
        <CloudOff size={16} className="text-xogun-accent flex-shrink-0" aria-hidden="true" />
        <p className="text-sm font-medium flex-1">
          {list.length === 1 ? tx("1 partida gardada sen rede") : tx("{0} partidas gardadas sen rede", list.length)}
        </p>
        <button onClick={uploadNow} disabled={busy} className="btn-primary text-xs py-1.5 flex items-center gap-1.5 disabled:opacity-50 min-h-[36px]">
          <UploadCloud size={13} /> {busy ? tx("Subindo...") : tx("Subir agora")}
        </button>
      </div>
      <p className="text-xogun-muted text-xs mb-2">{tx("Súbense soas cando volve a conexión. Ata entón só están neste móbil.")}</p>
      <ul className="space-y-1">
        {list.map(e => {
          const date = e.row?.finished_at || e.queuedAt
          const winners = (e.players || []).filter(p => p.winner).map(p => p.guest_name)
          return (
            <li key={e.localId} className="flex items-center gap-2 text-sm bg-xogun-surface rounded-lg px-2 py-1.5">
              <div className="flex-1 min-w-0">
                <p className="truncate">{e.row?.game_name || tx("Sen xogo")}</p>
                <p className="text-xogun-muted text-[11px] truncate">
                  {date ? new Date(date).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                  {winners.length > 0 && <> · <Trophy size={10} className="inline -mt-0.5" /> {winners.join(', ')}</>}
                  {e.lastError && <span className="text-xogun-red"> · {tx("erro ao subir")}</span>}
                </p>
              </div>
              <button onClick={() => discard(e)} className="p-2 -m-1 text-xogun-muted hover:text-xogun-red flex-shrink-0"
                aria-label={tx("Descartar a partida de «{0}»", e.row?.game_name || tx("Sen xogo"))}>
                <Trash2 size={14} />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
