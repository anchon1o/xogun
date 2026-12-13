import { useState, useMemo, useEffect } from 'react'
import { useRatingStats } from '../../hooks/useGameRating'
import { X, Search, Plus } from 'lucide-react'
import { useGames, normalizeText } from '../../hooks/useGames'
import { useCatalogMeta } from '../../hooks/useCatalogMeta'
import ImagePreview from '../shared/ImagePreview'
import { tx } from '../../i18n'

const MAX_GAMES = 3

// Buscador: o catálogo cárgase unha vez (useGames sen filtros) e fíltrase aquí, sen ir á base de datos en cada letra.
function GamePicker({ catalog, excludeIds, onAdd }) {
  const [search, setSearch] = useState('')
  const results = useMemo(() => {
    const q = normalizeText(search)
    if (!q) return []
    return catalog.filter(g => !excludeIds.includes(g.id) && normalizeText(g.name).includes(q)).slice(0, 6)
  }, [search, catalog, excludeIds])

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-xogun-muted" />
        <input className="input pl-8" placeholder={tx("Buscar xogo para comparar...")} value={search}
          onChange={e => setSearch(e.target.value)} aria-label={tx("Buscar xogo para comparar...")} />
      </div>
      {search.trim() && (
        <div className="space-y-1">
          {results.map(g => (
            <button key={g.id} onClick={() => { onAdd(g); setSearch('') }}
              className="w-full flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-lg hover:bg-xogun-surface transition-colors text-sm text-left">
              {g.images?.[0] ? <img loading="lazy" src={g.images[0]} alt="" className="w-8 h-8 rounded object-cover flex-shrink-0" /> : <span className="w-8 text-center">🎲</span>}
              <span className="flex-1 truncate">{g.name}</span>
              <Plus size={14} className="text-xogun-accent flex-shrink-0" />
            </button>
          ))}
          {results.length === 0 && <p className="text-xogun-muted text-xs py-2 px-1">{tx("Sen resultados")}</p>}
        </div>
      )}
    </div>
  )
}

function playersLabel(g) {
  if (!g.min_players && !g.max_players) return null
  return g.min_players === g.max_players ? `${g.min_players}` : `${g.min_players ?? '?'}–${g.max_players ?? '?'}`
}
function durationLabel(g) {
  if (!g.min_duration) return null
  return g.max_duration && g.max_duration !== g.min_duration ? `${g.min_duration}–${g.max_duration} min` : `${g.min_duration} min`
}

// best: valor numérico para resaltar o mellor (o maior) cando hai diferenzas
const ROWS = [
  { label: tx("Xogadores"), get: playersLabel },
  { label: tx("Duración"), get: durationLabel },
  { label: tx("Media Xōgun"), get: (g, stats) => stats[g.id]?.avg ? `★ ${stats[g.id].avg.toFixed(1)} (${stats[g.id].count})` : null, best: (g, stats) => stats[g.id]?.avg || 0 },
  { label: tx("Complexidade"), get: g => g.complexity ? `${Number(g.complexity).toFixed(1)} / 5` : null },
  { label: tx("Idade recomendada"), get: g => g.age ? `${g.age}+` : null },
  { label: tx("Ano"), get: g => g.year_published || null },
  { label: tx("Deseñador"), get: g => g.designer || null },
  { label: tx("Editorial"), get: g => g.publisher || null },
]

export default function GameCompareModal({ onClose }) {
  const [selected, setSelected] = useState([])
  const { games: catalog } = useGames()
  const { categories, mechanics } = useCatalogMeta()
  const ratingStats = useRatingStats()

  // Pechar con Escape e non mover o fondo
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = e => { if (e.key === 'Escape') onClose?.() }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
  }, [onClose])

  const excludeIds = useMemo(() => selected.map(g => g.id), [selected])
  function addGame(g) { setSelected(s => (s.length >= MAX_GAMES ? s : [...s, g])) }
  function removeGame(id) { setSelected(s => s.filter(g => g.id !== id)) }

  // Etiquetas (categorías e mecánicas): as que comparten todos os xogos van resaltadas
  function tagsFor(field, list) {
    const per = selected.map(g => (g[field] || []).map(id => list.find(c => c.id === id)).filter(Boolean))
    const common = selected.length > 1 ? new Set(per[0].map(c => c.id).filter(id => per.every(p => p.some(c => c.id === id)))) : new Set()
    return { per, common }
  }
  const cats = tagsFor('category_ids', categories)
  const mechs = tagsFor('mechanic_ids', mechanics)
  const cols = { gridTemplateColumns: `repeat(${Math.max(selected.length, 1)}, minmax(0, 1fr))` }

  const rows = ROWS
    .map(r => {
      const values = selected.map(g => r.get(g, ratingStats))
      if (values.every(v => v == null)) return null
      let bestIdx = -1
      if (r.best && selected.length > 1) {
        const nums = selected.map(g => r.best(g, ratingStats))
        const max = Math.max(...nums)
        if (max > 0 && nums.filter(n => n === max).length === 1) bestIdx = nums.indexOf(max)
      }
      return { label: r.label, values, bestIdx }
    })
    .filter(Boolean)

  function TagRow({ label, data }) {
    if (data.per.every(p => p.length === 0)) return null
    return (
      <div className="py-2.5 border-t border-xogun-border">
        <p className="text-[11px] text-xogun-muted mb-1.5">{label}{data.common.size > 0 && <span className="text-xogun-accent"> · {tx("en común resaltadas")}</span>}</p>
        <div className="grid gap-2" style={cols}>
          {data.per.map((tags, i) => (
            <div key={selected[i].id} className="flex flex-wrap gap-1 justify-center content-start">
              {tags.length === 0 ? <span className="text-xogun-muted text-xs">—</span> : tags.map(c => (
                <span key={c.id} className={`text-[11px] leading-tight px-1.5 py-0.5 rounded border ${data.common.has(c.id) ? 'border-xogun-accent/50 text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted'}`}>
                  {c.emoji ? `${c.emoji} ` : ''}{c.name}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 md:bg-black/60 md:backdrop-blur-sm md:flex md:items-center md:justify-center md:p-4" onClick={onClose}>
      <div onClick={e => e.stopPropagation()} role="dialog" aria-label={tx("Comparar xogos")}
        className="h-full w-full md:h-auto md:max-h-[90vh] md:max-w-3xl md:rounded-2xl bg-xogun-bg md:bg-xogun-card md:border md:border-xogun-border flex flex-col">
        <div className="flex items-center gap-2 px-2 md:px-4 h-14 border-b border-xogun-border flex-shrink-0">
          <h3 className="font-display text-base text-xogun-accent flex-1 pl-2">{tx("Comparar xogos")}</h3>
          <button onClick={onClose} className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-xogun-surface" aria-label={tx("Pechar")}>
            <X size={20} className="text-xogun-muted" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto overscroll-contain flex-1">
          {selected.length < MAX_GAMES && (
            <GamePicker catalog={catalog} excludeIds={excludeIds} onAdd={addGame} />
          )}

          {selected.length === 0 ? (
            <p className="text-xogun-muted text-sm text-center py-8">{tx("Busca e engade polo menos dous xogos para compáralos.")}</p>
          ) : (
            <div>
              {/* Cabeceira: un xogo por columna */}
              <div className="grid gap-2 pb-3" style={cols}>
                {selected.map(g => (
                  <div key={g.id} className="relative flex flex-col items-center gap-1.5 text-center min-w-0">
                    <div className="relative w-16 h-16 md:w-20 md:h-20 rounded-lg overflow-hidden bg-xogun-surface">
                      <ImagePreview src={g.images?.[0]} alt={g.name} fill fallbackIcon="🎲" />
                    </div>
                    <span className="font-display text-sm text-xogun-text leading-tight line-clamp-2 break-words">{g.name}</span>
                    <button onClick={() => removeGame(g.id)} aria-label={tx("Quitar {0} da comparación", g.name)}
                      className="absolute -top-1 right-0 md:right-2 w-8 h-8 rounded-full bg-black/70 border border-white/15 text-white flex items-center justify-center">
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
              {selected.length === 1 && (
                <p className="text-xogun-muted text-xs text-center pb-3">{tx("Engade outro xogo para comparar.")}</p>
              )}

              {/* Filas: etiqueta enriba e un valor por columna (sen táboa ancha: cabe no móbil) */}
              {rows.map(r => (
                <div key={r.label} className="py-2.5 border-t border-xogun-border">
                  <p className="text-[11px] text-xogun-muted mb-1">{r.label}</p>
                  <div className="grid gap-2" style={cols}>
                    {r.values.map((v, i) => (
                      <p key={selected[i].id} className={`text-sm text-center break-words ${i === r.bestIdx ? 'text-xogun-accent font-medium' : v == null ? 'text-xogun-muted' : 'text-xogun-text'}`}>
                        {v ?? '—'}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
              <TagRow label={tx("Categorías")} data={cats} />
              <TagRow label={tx("Mecánicas")} data={mechs} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
