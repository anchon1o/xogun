import { useState, useMemo } from 'react'
import { Plus, Trash2, X, ListPlus } from 'lucide-react'
import { useGameLists, useGameListItems } from '../../hooks/useGameLists'
import { useGames, normalizeText } from '../../hooks/useGames'
import { VISIBILITY_OPTIONS } from '../../hooks/useCollection'
import GameListRow from '../shared/GameListRow'
import { confirmDialog } from '../shared/ConfirmHost'
import SearchInput from '../shared/SearchInput'
import { useToast } from '../../contexts/ToastContext'
import { tx } from '../../i18n'

const EMOJI_OPTIONS = ['📋', '🎒', '🚗', '🏕️', '🎉', '🏠', '✈️', '🎯']

function NewListForm({ onCreate, onCancel }) {
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('📋')
  const [visibility, setVisibility] = useState('private')
  const [busy, setBusy] = useState(false)

  async function submit() {
    const clean = name.trim()
    if (!clean || busy) return
    setBusy(true)
    const ok = await onCreate(clean, emoji, visibility)
    if (!ok) setBusy(false)
  }

  return (
    <div className="card space-y-3">
      <div className="flex gap-2 items-center">
        <select className="input w-16 text-center" aria-label={tx("Icona da lista")} value={emoji} onChange={e => setEmoji(e.target.value)}>
          {EMOJI_OPTIONS.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
        <input className="input flex-1" placeholder={tx("Nome da lista (ex: Excursión agosto)")} value={name}
          aria-label={tx("Nome da lista")} maxLength={80} enterKeyHint="done"
          onChange={e => setName(e.target.value)} autoFocus
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); submit() } }} />
      </div>
      <div>
        <label className="label">{tx("Visibilidade")}</label>
        <div className="flex gap-2 flex-wrap" role="group" aria-label={tx("Visibilidade")}>
          {VISIBILITY_OPTIONS.map(v => (
            <button key={v.id} type="button" onClick={() => setVisibility(v.id)} aria-pressed={visibility === v.id}
              className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs border transition-colors ${visibility === v.id ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
              {v.emoji} {v.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={onCancel} className="btn-secondary flex-1">{tx("Cancelar")}</button>
        <button onClick={submit} disabled={!name.trim() || busy}
          className="btn-primary flex-1 disabled:opacity-50">{tx("Crear lista")}</button>
      </div>
    </div>
  )
}

function AddGameToList({ excludeIds, onAdd }) {
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(null)
  // O catálogo cárgase unha vez e fíltrase aquí (antes pedíase enteiro en cada letra)
  const { games, loading } = useGames()

  const results = useMemo(() => {
    const q = normalizeText(search)
    if (!q) return []
    return games.filter(g => !excludeIds.includes(g.id) && normalizeText(g.name).includes(q)).slice(0, 8)
  }, [games, search, excludeIds])

  async function handleAdd(gameId) {
    if (adding) return
    setAdding(gameId)
    const ok = await onAdd(gameId)
    setAdding(null)
    if (ok) setSearch('')
  }

  return (
    <div className="space-y-2">
      <SearchInput value={search} onChange={setSearch} placeholder={tx("Buscar xogo para engadir...")} />
      {search.trim() && (
        <div className="space-y-1 max-h-48 overflow-y-auto overscroll-contain">
          {results.map(g => (
            <button key={g.id} type="button" onClick={() => handleAdd(g.id)} disabled={!!adding}
              aria-label={tx("Engadir {0} á lista", g.name)}
              className="w-full flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-lg hover:bg-xogun-surface transition-colors text-sm text-left disabled:opacity-60">
              {g.images?.[0] ? <img src={g.images[0]} alt="" loading="lazy" className="w-6 h-6 rounded object-cover" /> : <span aria-hidden="true">🎲</span>}
              <span className="truncate">{g.name}</span>
              {adding === g.id
                ? <span className="ml-auto w-3 h-3 border-2 border-xogun-accent border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                : <Plus size={12} className="ml-auto text-xogun-muted flex-shrink-0" aria-hidden="true" />}
            </button>
          ))}
          {results.length === 0 && (
            <p className="text-xogun-muted text-xs py-2 px-1" role="status">{loading ? tx("Cargando...") : tx("Sen resultados")}</p>
          )}
        </div>
      )}
    </div>
  )
}

function ListDetail({ list, onBack, onDelete, onChanged }) {
  const { items, loading, addGame, removeGame } = useGameListItems(list.id)
  const toast = useToast()
  const [removing, setRemoving] = useState(null)
  const excludeIds = useMemo(() => items.map(i => i.game_id), [items])

  async function handleDelete() {
    if (!(await confirmDialog(tx("Eliminar a lista \"{0}\"?", list.name), { confirmLabel: tx("Eliminar"), danger: true }))) return
    const { error } = await onDelete(list.id)
    if (error) toast.error(tx("Non se puido eliminar a lista"))
    else onBack()
  }

  async function handleAdd(gameId) {
    const { error } = await addGame(gameId)
    if (error) { toast.error(tx("Non se puido engadir o xogo á lista")); return false }
    onChanged?.()
    return true
  }

  async function handleRemove(gameId) {
    if (removing) return
    setRemoving(gameId)
    const { error } = await removeGame(gameId)
    setRemoving(null)
    if (error) toast.error(tx("Non se puido quitar o xogo da lista"))
    else onChanged?.()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={onBack} className="btn-ghost text-xs min-h-[36px]">{tx("← Volver")}</button>
        <h2 className="font-display text-lg text-xogun-accent flex-1 truncate">{list.emoji} {list.name}</h2>
        <button onClick={handleDelete} className="btn-ghost w-9 h-9 p-0 flex items-center justify-center hover:text-xogun-red" aria-label={tx("Eliminar lista")}><Trash2 size={15} /></button>
      </div>

      <div className="card">
        <label className="label flex items-center gap-1.5"><ListPlus size={12} aria-hidden="true" /> {tx("Engadir xogo á lista")}</label>
        <AddGameToList excludeIds={excludeIds} onAdd={handleAdd} />
      </div>

      {loading && items.length === 0 ? (
        <p className="text-xogun-muted text-sm text-center py-10">{tx("Cargando...")}</p>
      ) : items.length === 0 ? (
        <p className="text-xogun-muted text-sm text-center py-10">{tx("Esta lista está baleira. Busca un xogo arriba para engadilo.")}</p>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <div key={item.id} className="relative">
              <GameListRow game={item.games} />
              <button onClick={() => handleRemove(item.game_id)} disabled={removing === item.game_id}
                aria-label={tx("Quitar {0} da lista", item.games?.name || '')}
                className="absolute top-1/2 -translate-y-1/2 right-1 w-9 h-9 flex items-center justify-center text-xogun-muted hover:text-xogun-red disabled:opacity-40">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function GameListsPanel({ userId }) {
  const { lists, loading, createList, deleteList, refetch } = useGameLists(userId)
  const toast = useToast()
  const [dirty, setDirty] = useState(false)
  const [selected, setSelected] = useState(null)
  const [showNew, setShowNew] = useState(false)

  async function handleCreate(name, emoji, visibility) {
    const { data, error } = await createList(name, { emoji, visibility })
    if (error) { toast.error(tx("Non se puido crear a lista")); return false }
    setShowNew(false)
    if (data) setSelected(data)
    return true
  }

  // Ao volver dunha lista na que se engadiron ou quitaron xogos, actualizar os números
  function handleBack() {
    setSelected(null)
    if (dirty) { setDirty(false); refetch() }
  }

  if (selected) {
    return <ListDetail list={selected} onBack={handleBack} onDelete={deleteList} onChanged={() => setDirty(true)} />
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-xogun-muted text-sm">{tx("Listas para agrupar xogos con calquera propósito — unha excursión, unha quedada, o que queiras.")}</p>
        <button onClick={() => setShowNew(s => !s)} aria-expanded={showNew} className="btn-secondary flex items-center gap-1.5 text-xs flex-shrink-0">
          <Plus size={13} /> {tx("Nova lista")}
        </button>
      </div>

      {showNew && <NewListForm onCreate={handleCreate} onCancel={() => setShowNew(false)} />}

      {loading ? (
        <p className="text-xogun-muted text-sm text-center py-10">{tx("Cargando...")}</p>
      ) : lists.length === 0 ? (
        <p className="text-xogun-muted text-sm text-center py-10">{tx("Aínda non tes listas. Crea a primeira arriba.")}</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {lists.map(l => (
            <button key={l.id} onClick={() => setSelected(l)}
              className="card-hover text-left flex items-center gap-3">
              <span className="text-2xl flex-shrink-0">{l.emoji}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{l.name}</p>
                <p className="text-xogun-muted text-xs">{(l.game_list_items?.[0]?.count || 0) === 1 ? tx("1 xogo") : tx("{0} xogos", l.game_list_items?.[0]?.count || 0)}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
