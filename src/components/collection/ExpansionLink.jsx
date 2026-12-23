import { useEffect, useMemo, useState } from 'react'
import { Puzzle, ChevronRight, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { GAME_LIST_COLUMNS, normalizeText } from '../../hooks/useGames'
import SearchInput from '../shared/SearchInput'
import { familyName } from '../../lib/expansions'
import { tx } from '../../i18n'

// Plan 27.1: ligar unha expansión ao seu xogo base (games.base_game_id).
// Ven a ligazón todos; cambiala só quen engadiu o xogo ou un admin (RLS de games).

const baseCache = new Map()   // id → xogo base (columnas das listas)

export function useBaseGame(baseId) {
  const [base, setBase] = useState(() => (baseId && baseCache.get(baseId)) || null)
  useEffect(() => {
    if (!baseId) { setBase(null); return }
    if (baseCache.has(baseId)) { setBase(baseCache.get(baseId)); return }
    let alive = true
    supabase.from('games').select(GAME_LIST_COLUMNS).eq('id', baseId).maybeSingle()
      .then(({ data }) => {
        if (data) baseCache.set(baseId, data)
        if (alive) setBase(data || null)
      })
    return () => { alive = false }
  }, [baseId])
  return base
}

// Chip pequeno para a pestana Xogar: «🧩 Expansión de Marvel United ›»
export function ExpansionOfChip({ game, onOpenGame }) {
  const base = useBaseGame(game?.base_game_id)
  if (!base) return null
  return (
    <button type="button" onClick={() => onOpenGame?.(base)}
      className="w-full flex items-center gap-2 rounded-xl border border-xogun-accent/30 bg-xogun-accent/10 px-3 py-2 text-left text-sm hover:border-xogun-accent">
      <Puzzle size={16} className="text-xogun-accent flex-shrink-0" aria-hidden="true" />
      <span className="flex-1 min-w-0 truncate">{tx("Expansión de")} <strong className="text-xogun-accent">{base.name}</strong></span>
      <ChevronRight size={15} className="text-xogun-muted flex-shrink-0" aria-hidden="true" />
    </button>
  )
}

export default function ExpansionLink({ game, user, isAdmin, toast, onOpenGame }) {
  const [baseId, setBaseId] = useState(game?.base_game_id || null)
  const base = useBaseGame(baseId)
  const canEdit = !!user && (isAdmin || game?.added_by === user.id)
  const [suggestion, setSuggestion] = useState(null)
  const [picking, setPicking] = useState(false)
  const [catalog, setCatalog] = useState(null)
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)

  // Suxestión polo nome: se «Familia: …» e no catálogo hai un xogo chamado «Familia»
  useEffect(() => {
    setSuggestion(null)
    if (!canEdit || baseId) return
    const fam = familyName(game?.name)
    if (!fam || fam.length < 2) return
    let alive = true
    const pattern = fam.replace(/[\\%_]/g, m => '\\' + m)
    supabase.from('games').select(GAME_LIST_COLUMNS).ilike('name', pattern).neq('id', game.id).is('base_game_id', null).limit(1)
      .then(({ data }) => { if (alive && data?.[0]) setSuggestion(data[0]) })
    return () => { alive = false }
  }, [canEdit, baseId, game?.id, game?.name])

  useEffect(() => {
    if (!picking || catalog) return
    supabase.from('games').select('id, name, year_published, images, base_game_id').eq('approved', true).order('name')
      .then(({ data, error }) => {
        if (error) { toast?.error(tx("Non se puido cargar o catálogo")); setCatalog([]) }
        else setCatalog((data || []).filter(g => g.id !== game.id && !g.base_game_id))
      })
  }, [picking, catalog, game?.id, toast])

  const results = useMemo(() => {
    const q = normalizeText(search.trim())
    if (!catalog || q.length < 2) return []
    const starts = [], has = []
    for (const g of catalog) {
      const n = normalizeText(g.name)
      if (n.startsWith(q)) starts.push(g)
      else if (n.includes(q)) has.push(g)
      if (starts.length >= 8) break
    }
    return [...starts, ...has].slice(0, 8)
  }, [catalog, search])

  async function save(newBase) {
    if (busy) return
    setBusy(true)
    const id = newBase?.id || null
    const { data, error } = await supabase.from('games').update({ base_game_id: id }).eq('id', game.id).select('id')
    setBusy(false)
    if (error || !data?.length) return toast?.error(error ? tx("Non se puido gardar") : tx("Só quen engadiu o xogo ou un admin pode cambialo"))
    game.base_game_id = id
    setBaseId(id)
    setPicking(false); setSearch('')
    toast?.success(id ? tx("Gardado: expansión de «{0}»", newBase.name) : tx("Xa non está ligado a ningún xogo base"))
  }

  if (!base && !canEdit) return null
  // Sen base nin suxestión: só unha liña discreta (un admin veríaa en todas as fichas)
  if (!base && !suggestion && !picking) return (
    <button type="button" onClick={() => setPicking(true)}
      className="text-xs text-xogun-muted hover:text-xogun-accent inline-flex items-center gap-1.5 py-1.5">
      <Puzzle size={13} aria-hidden="true" /> {tx("É unha expansión doutro xogo?")}
    </button>
  )

  return (
    <div className="rounded-xl border border-xogun-border bg-xogun-surface p-3 space-y-2">
      <p className="text-xs uppercase tracking-wide text-xogun-muted flex items-center gap-1.5">
        <Puzzle size={13} aria-hidden="true" /> {tx("Expansión")}
      </p>

      {base ? (
        <div className="flex items-center gap-2 flex-wrap">
          <button type="button" onClick={() => onOpenGame?.(base)}
            className="text-sm text-left hover:underline min-w-0">
            {tx("É unha expansión de")} <strong className="text-xogun-accent">{base.name}</strong>
          </button>
          {canEdit && (
            <span className="flex gap-1.5 ml-auto">
              <button type="button" onClick={() => setPicking(p => !p)} className="btn-ghost text-xs px-2 py-1.5">{tx("Cambiar")}</button>
              <button type="button" disabled={busy} onClick={() => save(null)} className="btn-ghost text-xs px-2 py-1.5">{tx("Non é unha expansión")}</button>
            </span>
          )}
        </div>
      ) : (
        <>
          <p className="text-sm text-xogun-muted">{tx("Se é unha expansión, lígaa ao seu xogo base: así sae xunto a el.")}</p>
          <div className="flex flex-wrap gap-1.5">
            {suggestion && (
              <button type="button" disabled={busy} onClick={() => save(suggestion)} className="btn-primary text-xs px-3 py-2">
                {tx("É de «{0}»", suggestion.name)}
              </button>
            )}
            <button type="button" onClick={() => setPicking(p => !p)} className="btn-secondary text-xs px-3 py-2">
              {suggestion ? tx("Doutro xogo") : tx("Escoller o xogo base")}
            </button>
          </div>
        </>
      )}

      {picking && (
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center gap-1.5">
            <SearchInput value={search} onChange={setSearch} autoFocus className="flex-1"
              placeholder={tx("Buscar o xogo base…")} label={tx("Buscar o xogo base")} />
            <button type="button" onClick={() => { setPicking(false); setSearch('') }} aria-label={tx("Pechar")}
              className="w-10 h-10 flex items-center justify-center rounded-full text-xogun-muted hover:text-xogun-text">
              <X size={16} />
            </button>
          </div>
          {!catalog && <p className="text-xs text-xogun-muted px-1">{tx("Cargando...")}</p>}
          {catalog && search.trim().length >= 2 && results.length === 0 && <p className="text-xs text-xogun-muted px-1">{tx("Sen resultados")}</p>}
          {results.map(g => (
            <button key={g.id} type="button" disabled={busy} onClick={() => save(g)}
              className="w-full flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-xogun-card">
              {g.images?.[0]
                ? <img src={g.images[0]} alt="" loading="lazy" className="w-8 h-8 rounded object-cover flex-shrink-0" />
                : <span className="w-8 h-8 rounded bg-xogun-card flex items-center justify-center flex-shrink-0" aria-hidden="true">🎲</span>}
              <span className="flex-1 min-w-0 truncate">{g.name}</span>
              {g.year_published && <span className="text-xs text-xogun-muted">{g.year_published}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// Plan 27.2: na ficha do xogo base, as súas expansións (cales tes e cales non)
export function GameExpansions({ game, isMine, onOpenGame }) {
  const [list, setList] = useState(null)
  const [showAll, setShowAll] = useState(false)
  useEffect(() => {
    setList(null); setShowAll(false)
    if (!game?.id || game.base_game_id) return
    let alive = true
    supabase.from('games').select(GAME_LIST_COLUMNS).eq('base_game_id', game.id).eq('approved', true).order('name')
      .then(({ data, error }) => { if (alive) setList(error ? [] : (data || [])) })
    return () => { alive = false }
  }, [game?.id, game?.base_game_id])

  if (!list?.length) return null
  const mine = list.filter(g => isMine?.(g.id))
  // Primeiro as que tes; despois o resto, por nome
  const sorted = [...mine, ...list.filter(g => !isMine?.(g.id))]
  const LIMIT = 4
  const shown = showAll || sorted.length <= LIMIT + 1 ? sorted : sorted.slice(0, LIMIT)
  return (
    <section className="rounded-xl border border-xogun-border bg-xogun-surface p-3 mb-3" aria-labelledby={`exp-${game.id}`}>
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <h3 id={`exp-${game.id}`} className="text-xs uppercase tracking-wide text-xogun-muted flex items-center gap-1.5">
          <Puzzle size={13} aria-hidden="true" /> {tx("Expansións ({0})", list.length)}
        </h3>
        <span className="text-[11px] text-xogun-muted">
          {mine.length ? tx("Tes {0} de {1}", mine.length, list.length) : tx("Non tes ningunha")}
        </span>
      </div>
      <ul className="space-y-1">
        {shown.map(g => {
          const has = isMine?.(g.id)
          return (
            <li key={g.id}>
              <button type="button" onClick={() => onOpenGame?.(g)}
                className="w-full flex items-center gap-2 rounded-lg px-1.5 py-1.5 text-left text-sm hover:bg-xogun-card">
                {g.images?.[0]
                  ? <img src={g.images[0]} alt="" loading="lazy" className={`w-9 h-9 rounded object-cover flex-shrink-0 ${has ? '' : 'opacity-60'}`} />
                  : <span className="w-9 h-9 rounded bg-xogun-card flex items-center justify-center flex-shrink-0" aria-hidden="true">🧩</span>}
                <span className={`flex-1 min-w-0 truncate ${has ? '' : 'text-xogun-muted'}`}>
                  {g.name.startsWith(`${game.name}:`) ? g.name.slice(game.name.length + 1).trim() || g.name : g.name}
                </span>
                {has
                  ? <span className="text-[11px] text-xogun-accent flex-shrink-0">✓ {tx("A túa")}</span>
                  : <span className="text-[11px] text-xogun-muted flex-shrink-0">{tx("Non a tes")}</span>}
                <ChevronRight size={14} className="text-xogun-muted flex-shrink-0" aria-hidden="true" />
              </button>
            </li>
          )
        })}
      </ul>
      {shown.length < sorted.length && (
        <button type="button" onClick={() => setShowAll(true)} className="btn-ghost text-xs px-2 py-1.5 mt-1">
          {tx("Ver todas ({0})", sorted.length)}
        </button>
      )}
    </section>
  )
}
