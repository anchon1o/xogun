import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import { fetchGameExplainers } from '../../lib/explainers'
import { UserAvatar } from '../../hooks/useAvatars'
import { tx } from '../../i18n'

const SHOW = 6

/**
 * Plan 39.1 · «Quen cho pode explicar» (ficha → Xogar): amizades e compañeiros de grupo
 * que xa xogaron este xogo (veces xogado na súa colección ou partidas rematadas visibles
 * nas que están, por conta ou polo nome que gardou o Marcador). Sen táboas novas.
 * Se ti xa o xogaches, o título é «Tamén o saben xogar». Sen ninguén, non sae.
 */
export default function WhoCanExplain({ gameId, userId, ownerIds, iPlayed, onClose }) {
  const [list, setList] = useState(null)
  const [all, setAll] = useState(false)

  useEffect(() => {
    let alive = true
    setList(null); setAll(false)
    fetchGameExplainers(gameId, userId).then(r => { if (alive) setList(r) })
    return () => { alive = false }
  }, [gameId, userId])

  if (!list?.length) return null
  const shown = all || list.length <= SHOW + 1 ? list : list.slice(0, SHOW)

  return (
    <section className="card p-3 mb-3" aria-label={iPlayed ? tx("Tamén o saben xogar") : tx("Quen cho pode explicar")}>
      <p className="text-sm font-medium flex items-center gap-1.5">
        <MessageCircle size={14} className="text-xogun-accent" aria-hidden="true" />
        {iPlayed ? tx("Tamén o saben xogar") : tx("Quen cho pode explicar")}
        <span className="text-xogun-muted text-xs font-normal">({list.length})</span>
      </p>
      {!iPlayed && (
        <p className="text-[11px] text-xogun-muted mt-0.5">{tx("Xa o xogaron: pídelles que cho expliquen na próxima quedada.")}</p>
      )}
      <div className="flex flex-wrap gap-1.5 mt-2">
        {shown.map(({ profile: p, times, plays }) => {
          const n = Math.max(times, plays)
          const owns = ownerIds?.has(p.id)
          const name = p.display_name || p.email?.replace('@xogun.app', '') || tx("Usuario")
          return (
            <Link key={p.id} to={`/coleccion/${p.id}`} onClick={onClose}
              className="flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-xogun-surface border border-xogun-border text-xs hover:border-xogun-accent min-h-[30px]">
              <UserAvatar profile={p} size={20} />
              <span>{name}</span>
              <span className="text-xogun-muted">· {n === 1 ? tx("1 vez") : tx("{0} veces", n)}</span>
              {owns && <span title={tx("Ten o xogo")} aria-label={tx("Ten o xogo")}>📦</span>}
            </Link>
          )
        })}
      </div>
      {shown.length < list.length && (
        <button onClick={() => setAll(true)} className="mt-2 text-xs text-xogun-accent hover:underline">
          {tx("Ver todos ({0})", list.length)}
        </button>
      )}
    </section>
  )
}
