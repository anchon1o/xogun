import { useEffect, useMemo, useState } from 'react'
import { Hourglass, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { tx } from '../../i18n'

export const FORGOTTEN_DAYS = 183 // ~6 meses
const SHOWN = 4

// Barallado estable durante o día (a selección non salta en cada render)
function seeded(seed) {
  let s = seed >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
}
function daySeed() {
  const d = new Date()
  return d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate()
}

// Data da última partida rematada (que vexo) de cada xogo
function useLastPlayed(enabled) {
  const [last, setLast] = useState(null)
  useEffect(() => {
    if (!enabled) return
    let cancel = false
    supabase.from('matches').select('game_id, finished_at, started_at, created_at').eq('status', 'finished')
      .then(({ data, error }) => {
        if (cancel) return
        const map = {}
        if (!error) for (const m of data || []) {
          const d = m.finished_at || m.started_at || m.created_at
          if (m.game_id && d && (!map[m.game_id] || d > map[m.game_id])) map[m.game_id] = d
        }
        setLast(map)
      })
    return () => { cancel = true }
  }, [enabled])
  return last
}

function ago(date) {
  const months = Math.floor((Date.now() - new Date(date).getTime()) / (30.44 * 86400000))
  if (months >= 24) return tx("hai {0} anos", Math.floor(months / 12))
  if (months >= 12) return tx("hai máis dun ano")
  return tx("hai {0} meses", months)
}

/**
 * «Xogos esquecidos» (Inicio): os teus «Teño» sen xogar hai máis de 6 meses ou nunca.
 * Primeiro os que tiveron partida hai moito (o máis antigo antes), despois os nunca
 * xogados barallados cada día. Os prestados non saen (non están na casa).
 * Un xogo con veces xogado > 0 pero sen ningunha partida rexistrada non se sabe cando
 * se xogou: non se amosa.
 */
export default function ForgottenGames({ collection, onOpen }) {
  const owned = useMemo(
    () => collection.filter(x => x.games && ['owned', 'favorite'].includes(x.status) && !x.loaned_to),
    [collection])
  const last = useLastPlayed(owned.length > 0)
  const [page, setPage] = useState(0)

  const list = useMemo(() => {
    if (!last) return []
    const limit = Date.now() - FORGOTTEN_DAYS * 86400000
    const old = [], never = []
    for (const x of owned) {
      const d = last[x.game_id]
      if (d) { if (new Date(d).getTime() < limit) old.push({ ...x, lastPlayed: d }) }
      else if (!(x.times_played > 0)) never.push(x)
    }
    old.sort((a, b) => a.lastPlayed.localeCompare(b.lastPlayed))
    const rnd = seeded(daySeed())
    const shuffled = never.map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(p => p[1])
    return [...old, ...shuffled]
  }, [owned, last])

  if (!list.length) return null
  const pages = Math.ceil(list.length / SHOWN)
  const start = (page % pages) * SHOWN
  const shown = list.slice(start, start + SHOWN)

  return (
    <section className="card p-4">
      <div className="flex items-start justify-between gap-2 mb-1">
        <h2 className="text-sm font-medium flex items-center gap-2">
          <Hourglass size={14} className="text-xogun-accent" aria-hidden="true" /> {tx("Xogos esquecidos")}
        </h2>
        {pages > 1 && (
          <button onClick={() => setPage(p => p + 1)}
            className="text-xs text-xogun-accent flex items-center gap-1 -my-1 py-1 px-2 -mr-2 rounded-lg hover:bg-xogun-accent/10">
            <RefreshCw size={12} aria-hidden="true" /> {tx("Outros")}
          </button>
        )}
      </div>
      <p className="text-xs text-xogun-muted mb-3">
        {list.length === 1
          ? tx("1 xogo teu non saíu á mesa nos últimos 6 meses. Que tal hoxe?")
          : tx("{0} xogos teus non saíron á mesa nos últimos 6 meses. Que tal un hoxe?", list.length)}
      </p>
      <div className="grid grid-cols-4 gap-2">
        {shown.map(x => (
          <button key={x.id} onClick={() => onOpen?.(x.games)} className="text-left min-w-0 group">
            <div className="aspect-square rounded-lg overflow-hidden bg-xogun-surface border border-xogun-border group-hover:border-xogun-accent transition-colors">
              {x.games.images?.[0]
                ? <img src={x.games.images[0]} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
                : <span className="w-full h-full flex items-center justify-center text-2xl" aria-hidden="true">🎲</span>}
            </div>
            <p className="text-[11px] leading-tight mt-1 line-clamp-2">{x.games.name}</p>
            <p className="text-[10px] text-xogun-muted">{x.lastPlayed ? ago(x.lastPlayed) : tx("nunca xogado")}</p>
          </button>
        ))}
      </div>
    </section>
  )
}
