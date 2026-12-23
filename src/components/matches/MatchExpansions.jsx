import { useEffect, useState } from 'react'
import { Puzzle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { tx } from '../../i18n'

// Plan 28.1: con que expansións se xogou unha partida (matches.expansion_ids).

// Nome curto: «Marvel United: Tales of Asgard» → «Tales of Asgard» se o base é «Marvel United»
export function shortExpansionName(name, baseName) {
  const n = String(name || '')
  if (baseName && n.startsWith(`${baseName}:`)) return n.slice(baseName.length + 1).trim() || n
  return n
}

// Nomes de xogos por id (cache compartida entre compoñentes)
const nameCache = new Map()
export function useGameNames(ids) {
  const key = [...new Set((ids || []).filter(Boolean))].sort().join(',')
  const [, force] = useState(0)
  useEffect(() => {
    const missing = key ? key.split(',').filter(id => !nameCache.has(id)) : []
    if (!missing.length) return
    let alive = true
    supabase.from('games').select('id, name').in('id', missing).then(({ data }) => {
      for (const g of data || []) nameCache.set(g.id, g.name)
      for (const id of missing) if (!nameCache.has(id)) nameCache.set(id, null)
      if (alive) force(n => n + 1)
    })
    return () => { alive = false }
  }, [key])
  return id => nameCache.get(id) || null
}

// Liña «🧩 Con: Tales of Asgard, …» nunha partida
export function MatchExpansionsLine({ ids, baseName, getName, className = '' }) {
  const names = (ids || []).map(id => getName(id)).filter(Boolean).map(n => shortExpansionName(n, baseName))
  if (!names.length) return null
  return (
    <p className={`text-xs text-xogun-muted flex items-start gap-1 ${className}`}>
      <Puzzle size={11} className="mt-0.5 flex-shrink-0 text-xogun-accent" aria-hidden="true" />
      <span>{tx("Con: {0}", names.join(', '))}</span>
    </p>
  )
}

// Escoller as expansións coas que se xogou. Ofrece as expansións do catálogo dese xogo base:
// primeiro as que ten alguén (a RLS só deixa ver as coleccións visibles para min), despois o resto.
// Se o xogo non ten expansións no catálogo, non amosa nada.
export function ExpansionPicker({ gameId, gameName, value, onChange }) {
  const [list, setList] = useState(null)
  const [showAll, setShowAll] = useState(false)
  useEffect(() => {
    setList(null)
    if (!gameId) return
    let alive = true
    ;(async () => {
      const { data, error } = await supabase.from('games').select('id, name')
        .eq('base_game_id', gameId).eq('approved', true).order('name')
      if (!alive) return
      if (error || !data?.length) { setList([]); return }
      const { data: owned } = await supabase.from('user_games').select('game_id')
        .in('game_id', data.map(g => g.id)).in('status', ['owned', 'favorite'])
      if (!alive) return
      const has = new Set((owned || []).map(r => r.game_id))
      setList(data.map(g => ({ ...g, owned: has.has(g.id) })))
    })()
    return () => { alive = false }
  }, [gameId])

  if (!list?.length) return null
  const selected = new Set(value || [])
  const owned = list.filter(g => g.owned)
  const others = list.filter(g => !g.owned)
  // Sen ningunha na colección de ninguén, amósanse todas; se non, as outras só se se pide (ou xa están marcadas)
  const shown = !owned.length || showAll ? [...owned, ...others] : [...owned, ...others.filter(g => selected.has(g.id))]
  const hiddenCount = list.length - shown.length

  function toggle(id) {
    const next = new Set(selected)
    next.has(id) ? next.delete(id) : next.add(id)
    onChange(list.map(g => g.id).filter(x => next.has(x)))
  }

  return (
    <div>
      <p className="label mb-1 flex items-center gap-1">
        <Puzzle size={12} className="text-xogun-accent" aria-hidden="true" /> {tx("Con que expansións?")}
        <span className="text-xogun-muted font-normal">· {tx("opcional")}</span>
      </p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={tx("Expansións usadas")}>
        {shown.map(g => {
          const on = selected.has(g.id)
          return (
            <button key={g.id} type="button" onClick={() => toggle(g.id)} aria-pressed={on}
              className={`text-xs px-2.5 py-1.5 rounded-full border min-h-[32px] max-w-full truncate ${on
                ? 'border-xogun-accent bg-xogun-accent/15 text-xogun-accent'
                : 'border-xogun-border text-xogun-muted hover:text-xogun-text'}`}>
              {on ? '✓ ' : ''}{shortExpansionName(g.name, gameName)}
            </button>
          )
        })}
        {hiddenCount > 0 && (
          <button type="button" onClick={() => setShowAll(true)} className="text-xs px-2 py-1.5 text-xogun-accent hover:underline min-h-[32px]">
            {tx("Outras ({0})", hiddenCount)}
          </button>
        )}
      </div>
      {!selected.size && <p className="text-[11px] text-xogun-muted mt-1">{tx("Sen marcar = só o xogo base")}</p>}
    </div>
  )
}

// Plan 28.2: na ficha do xogo base → Partidas, cantas veces se xogou con cada expansión
export function ExpansionUsage({ usage, baseOnly, baseName, formatDate }) {
  const getName = useGameNames((usage || []).map(u => u.id))
  const rows = (usage || []).filter(u => getName(u.id))
  if (!rows.length) return null
  const max = Math.max(1, ...rows.map(u => u.count), baseOnly || 0)
  const Row = ({ label, count, last, muted }) => (
    <li className="flex items-center gap-2 text-sm">
      <span className={`w-32 sm:w-40 truncate ${muted ? 'text-xogun-muted' : ''}`}>{label}</span>
      <span className="flex-1 h-2 rounded-full bg-xogun-surface overflow-hidden" aria-hidden="true">
        <span className={`block h-full ${muted ? 'bg-xogun-muted/50' : 'bg-xogun-accent'}`} style={{ width: `${(count / max) * 100}%` }} />
      </span>
      <span className="text-xs text-xogun-muted text-right flex-shrink-0">
        {count === 1 ? tx("1 partida") : tx("{0} partidas", count)}{last ? ` · ${formatDate(last)}` : ''}
      </span>
    </li>
  )
  return (
    <div className="space-y-2">
      <p className="label mb-0 flex items-center gap-1"><Puzzle size={12} className="text-xogun-accent" aria-hidden="true" /> {tx("Con expansións")}</p>
      <ul className="space-y-1.5">
        {rows.map(u => <Row key={u.id} label={shortExpansionName(getName(u.id), baseName)} count={u.count} last={u.last} />)}
        {baseOnly > 0 && <Row label={tx("Só o xogo base")} count={baseOnly} muted />}
      </ul>
    </div>
  )
}
