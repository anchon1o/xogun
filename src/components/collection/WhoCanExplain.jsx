import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, BookOpen } from 'lucide-react'
import { notifyUser } from '../../hooks/useNotifications'
import { editGuidePath } from '../../lib/missingGuides'
import { useToast } from '../../contexts/ToastContext'
import { fetchGameExplainers } from '../../lib/explainers'
import { UserAvatar } from '../../hooks/useAvatars'
import { tx } from '../../i18n'

const SHOW = 6
const ASKED_KEY = 'xogun.guideAsked' // ['gameId:userId', …] últimos 300

function loadAsked() {
  try { const v = JSON.parse(localStorage.getItem(ASKED_KEY) || '[]'); return Array.isArray(v) ? v : [] } catch { return [] }
}
function rememberAsked(key) {
  try { localStorage.setItem(ASKED_KEY, JSON.stringify([...loadAsked().filter(k => k !== key), key].slice(-300))) } catch { /* nada */ }
}

/**
 * Plan 39.1 · «Quen cho pode explicar» (ficha → Xogar): amizades e compañeiros de grupo
 * que xa xogaron este xogo (veces xogado na súa colección ou partidas rematadas visibles
 * nas que están, por conta ou polo nome que gardou o Marcador). Sen táboas novas.
 * Se ti xa o xogaches, o título é «Tamén o saben xogar». Sen ninguén, non sae.
 * Plan 40.2: se o xogo non ten explicación nin vídeo (`missingGuide`), «Pídella» manda a cada
 * persoa un aviso `guide_request` (📖) que abre o formulario na sección «Como se xoga». Lémbrase
 * no dispositivo a quen xa se lle pediu (`xogun.guideAsked`) para non repetir.
 */
export default function WhoCanExplain({ gameId, userId, ownerIds, iPlayed, onClose, game, myName, missingGuide }) {
  const toast = useToast()
  const [asked, setAsked] = useState(() => new Set(loadAsked()))
  const [sending, setSending] = useState(null)
  const [list, setList] = useState(null)
  const [all, setAll] = useState(false)

  useEffect(() => {
    let alive = true
    setList(null); setAll(false)
    fetchGameExplainers(gameId, userId).then(r => { if (alive) setList(r) })
    return () => { alive = false }
  }, [gameId, userId])

  async function askGuide(p, name, key) {
    setSending(p.id)
    try {
      const gameName = game?.name || ''
      await notifyUser(p.id, {
        type: 'guide_request',
        title: tx("{0} pídeche a explicación de {1}", myName || tx("Alguén"), gameName),
        body: tx("Ti xa o xogaches: unhas liñas en «Como se xoga» axudan a quen non o coñece."),
        link: editGuidePath(gameId),
      })
      rememberAsked(key)
      setAsked(prev => new Set(prev).add(key))
      toast.success(tx("Pedida a {0}", name))
    } catch {
      toast.error(tx("Non se puido enviar"))
    } finally {
      setSending(null)
    }
  }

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
      {missingGuide && (
        <div className="mt-3 pt-2 border-t border-xogun-border">
          <p className="text-[11px] text-xogun-muted flex items-start gap-1.5">
            <BookOpen size={12} className="text-xogun-accent mt-0.5 flex-shrink-0" aria-hidden="true" />
            {tx("Aínda non ten explicación «Como se xoga» nin vídeo. Pídelle a quen o xogou que escriba unhas liñas:")}
          </p>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {shown.map(({ profile: p }) => {
              const name = p.display_name || p.email?.replace('@xogun.app', '') || tx("Usuario")
              const key = `${gameId}:${p.id}`
              const done = asked.has(key)
              return (
                <button key={p.id} type="button" disabled={done || sending === p.id} onClick={() => askGuide(p, name, key)}
                  className={`text-xs px-2.5 py-1 rounded-full border min-h-[30px] ${done ? 'border-xogun-accent/40 text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border hover:border-xogun-accent'} disabled:cursor-default`}>
                  {done ? tx("Pedida a {0} ✓", name) : sending === p.id ? tx("Mandando...") : tx("📖 Pídella a {0}", name)}
                </button>
              )
            })}
          </div>
        </div>
      )}
      {shown.length < list.length && (
        <button onClick={() => setAll(true)} className="mt-2 text-xs text-xogun-accent hover:underline">
          {tx("Ver todos ({0})", list.length)}
        </button>
      )}
    </section>
  )
}
