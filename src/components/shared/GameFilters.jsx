import { X } from 'lucide-react'
import SearchInput from './SearchInput'
import { useCatalogMeta } from '../../hooks/useCatalogMeta'
import { tx } from '../../i18n'

const DURATIONS = [
  { label: tx("≤ 30 min"), value: 30 },
  { label: tx("≤ 1 hora"), value: 60 },
  { label: tx("≤ 2 horas"), value: 120 },
  { label: tx("≤ 3 horas"), value: 180 },
]

export default function GameFilters({ filters, onChange }) {
  const { categories, mechanics } = useCatalogMeta()

  function set(key, val) { onChange({ ...filters, [key]: val }) }
  function clear() { onChange({ search: '', players: '', maxDuration: '', category: '', mechanic: '' }) }

  const hasFilters = Object.values(filters).some(v => v !== '' && v !== null)

  return (
    <div className="card mb-5 space-y-3">
      {/* Search */}
      <SearchInput placeholder={tx("Buscar xogo...")} label={tx("Buscar no catálogo")}
        value={filters.search} onChange={v => set('search', v)} />

      <div className="flex gap-2 flex-wrap">
        {/* Players */}
        <input type="number" inputMode="numeric" className="input w-28" placeholder={tx("Xogadores")} min={1} max={20}
          aria-label={tx("Número de xogadores")}
          value={filters.players || ''} onChange={e => set('players', e.target.value)} />

        {/* Duration */}
        <select className="input w-28 sm:w-32" value={filters.maxDuration || ''} aria-label={tx("Duración")}
          onChange={e => set('maxDuration', e.target.value)}>
          <option value="">{tx("Duración")}</option>
          {DURATIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
        </select>

        {/* Category */}
        <select className="input w-28 sm:w-32" value={filters.category || ''} aria-label={tx("Categoría")}
          onChange={e => set('category', e.target.value)}>
          <option value="">{tx("Categoría")}</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
        </select>

        {/* Mechanic */}
        <select className="input w-28 sm:w-32" value={filters.mechanic || ''} aria-label={tx("Mecánica")}
          onChange={e => set('mechanic', e.target.value)}>
          <option value="">{tx("Mecánica")}</option>
          {mechanics.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>

        {hasFilters && (
          <button onClick={clear} className="btn-ghost flex items-center gap-1 text-xs">
            <X size={12} /> {tx("Limpar")}
          </button>
        )}
      </div>
    </div>
  )
}
