import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Shuffle, LayoutGrid, Grid3x3, List, Library, BookOpen, ListChecks, GitCompare, Download, ChevronDown, CheckSquare, Check } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useGames, normalizeText } from '../hooks/useGames'
import { useCollection, COLLECTION_STATUSES } from '../hooks/useCollection'
import { useRatingStats } from '../hooks/useGameRating'
import { useMyPlayWishes } from '../hooks/usePlayWishes'
import GameCard from '../components/shared/GameCard'
import GameListRow from '../components/shared/GameListRow'
import GameFilters from '../components/shared/GameFilters'
import GameDetail from '../components/collection/GameDetail'
import GameListsPanel from '../components/collection/GameListsPanel'
import BulkSelectBar from '../components/collection/BulkSelectBar'
import { WishlistSummary } from '../components/collection/WishDetails'
import { usedLocations, sameLocation, locationOf } from '../components/collection/GameLocation'
import { useToast } from '../contexts/ToastContext'
import { exportCollectionToCSV } from '../lib/exportMatches'
import useEscapeKey from '../hooks/useEscapeKey'
import { tx } from '../i18n'
import { supabase } from '../lib/supabase'
import lazyPage from '../lib/lazyPage'
import { groupExpansions } from '../lib/expansions'
import { missingOf, matchesMissing, useGuideIds, forgetGuideId } from '../lib/missingData'
import MissingDataList from '../components/collection/MissingDataList'

// Xanelas que só se usan ás veces: descárganse ao abrilas
const GameForm = lazyPage(() => import('../components/collection/GameForm'))
const QuickAddGame = lazyPage(() => import('../components/collection/QuickAddGame'))
const GameCompareModal = lazyPage(() => import('../components/collection/GameCompareModal'))
const BggImport = lazyPage(() => import('../components/collection/BggImport'))

const PAGE_SIZE = 60

export default function GamesPage() {
  const { user, profile } = useAuth()
  const toast = useToast()
  const [mode, setMode] = useState('catalog') // 'catalog' | 'collection' | 'lists'
  const [statusFilter, setStatusFilter] = useState('all')
  // Plan 29.2: filtro por ubicación ('' = todas, '__none' = sen ubicación)
  const [placeFilter, setPlaceFilter] = useState('')
  // Plan 43.1: «Faltan datos» ('' = non, 'any' | 'cover' | 'info' | 'guide')
  const [missingFilter, setMissingFilter] = useState('')
  // Ligazóns do Inicio: /catalogo?ver=coleccion (e &estado=prestados) abren a colección (Plan 14.4)
  const [params, setParams] = useSearchParams()
  useEffect(() => {
    if (!user || params.get('ver') !== 'coleccion') return
    setMode('collection')
    const estado = params.get('estado')
    setStatusFilter(estado === 'prestados' ? 'loaned'
      : COLLECTION_STATUSES.some(s => s.id === estado) ? estado : 'all')
    setParams({}, { replace: true })
  }, [user, params]) // eslint-disable-line react-hooks/exhaustive-deps
  // Plan 40.1: /catalogo?editar=<id> abre o formulario da ficha na sección «Como se xoga»
  const [focusGuide, setFocusGuide] = useState(false)
  useEffect(() => {
    const id = params.get('editar')
    if (!user || !id) return
    setParams({}, { replace: true })
    let alive = true
    supabase.from('games').select('*').eq('id', id).maybeSingle().then(({ data, error }) => {
      if (!alive) return
      if (error || !data) { toast.error(tx("Non se atopou o xogo")); return }
      setFocusGuide(true)
      setEditGame(data)
      setShowForm(true)
    })
    return () => { alive = false }
  }, [user, params]) // eslint-disable-line react-hooks/exhaustive-deps
  // Plan 45.2: /catalogo?xogo=<id> (avisos de suxestión ou xogo aprobado) abre a ficha dese xogo
  useEffect(() => {
    const id = params.get('xogo')
    if (!id) return
    setParams({}, { replace: true })
    let alive = true
    supabase.from('games').select('*').eq('id', id).maybeSingle().then(({ data, error }) => {
      if (!alive) return
      if (error || !data) { toast.error(tx("Non se atopou o xogo")); return }
      setDetailGame(data)
    })
    return () => { alive = false }
  }, [params]) // eslint-disable-line react-hooks/exhaustive-deps
  const [sortBy, setSortBy] = useState(() => { try { return localStorage.getItem('xogun.sort') || 'name' } catch { return 'name' } })
  useEffect(() => { try { localStorage.setItem('xogun.sort', sortBy) } catch { /* nada */ } }, [sortBy])
  const [filters, setFilters] = useState({ search: '', players: '', maxDuration: '', category: '', mechanic: '' })
  const [showForm, setShowForm]     = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [showCompare, setShowCompare] = useState(false)
  const [editGame, setEditGame]     = useState(null)
  const [detailGame, setDetailGame] = useState(null)
  // Vista: 'dense' (mosaico compacto), 'grid' (tarxetas grandes) ou 'list'. Lémbrase no navegador.
  const [view, setViewState]        = useState(() => {
    try { const v = localStorage.getItem('xogun.view'); if (v) return v } catch {}
    return typeof window !== 'undefined' && window.innerWidth < 640 ? 'dense' : 'grid'
  })
  const setView = v => { setViewState(v); try { localStorage.setItem('xogun.view', v) } catch {} }
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  // Selección múltiple (só en «A miña colección»)
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const toggleSelected = id => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  const exitSelecting = () => { setSelecting(false); setSelected(new Set()) }
  useEffect(() => { if (mode !== 'collection') exitSelecting() }, [mode])
  // Escape sae da selección (se hai unha ficha aberta enriba, pecha só a ficha)
  useEscapeKey(exitSelecting, selecting)

  // A busca por nome faise aquí, sen acentos (Plan 12.3): ao escribir non se volve descargar o catálogo
  const { search: _search, ...serverFilters } = filters
  const searchQ = normalizeText(filters.search)
  const matchesSearch = g => !searchQ || normalizeText(g.name).includes(searchQ)
  const { games: catalogGames, loading: catalogLoading, refetch } = useGames(serverFilters)
  const games = searchQ ? catalogGames.filter(matchesSearch) : catalogGames
  const {
    collection, loading: collectionLoading, refetch: refetchCollection,
    addToCollection, removeFromCollection, setVisibility,
    incrementPlayed, decrementPlayed,
    hasGame, getEntry, updateMany, removeMany,
  } = useCollection(user?.id)

  const canEdit = !!user
  const [showQuick, setShowQuick] = useState(false)
  const ratingStats = useRatingStats()
  // Lista «Quero xogar» (Plan 10.1): filtro no catálogo
  const { wishedIds } = useMyPlayWishes(user?.id)
  const [onlyWished, setOnlyWished] = useState(false)
  useEffect(() => { if (onlyWished && !wishedIds.size) setOnlyWished(false) }, [wishedIds.size]) // eslint-disable-line react-hooks/exhaustive-deps

  // En modo colección, partimos das entradas propias e aplicamos os mesmos filtros de xogo + estado
  const baseCollectionGames = collection
    .filter(entry => statusFilter === 'all' || (statusFilter === 'loaned' ? !!entry.loaned_to : entry.status === statusFilter))
    .filter(entry => !placeFilter || (placeFilter === '__none'
      ? ['owned', 'favorite'].includes(entry.status) && !entry.loaned_to && !locationOf(entry)
      : sameLocation(locationOf(entry), placeFilter)))
    .map(entry => ({ ...entry.games, _entry: entry }))
    .filter(g => {
      if (!g) return false
      if (!matchesSearch(g)) return false
      if (filters.players && (g.min_players > filters.players || g.max_players < filters.players)) return false
      if (filters.maxDuration && g.min_duration > filters.maxDuration) return false
      if (filters.category && !g.category_ids?.includes(Number(filters.category))) return false
      if (filters.mechanic && !g.mechanic_ids?.includes(Number(filters.mechanic))) return false
      return true
    })
  // Plan 43.1: que lle falta a cada xogo (explicacións: só os ids, cando se está na colección)
  const guideIds = useGuideIds(collection.map(e => e.game_id || e.games?.id), mode === 'collection')
  const missingByGame = new Map(baseCollectionGames.map(g => [g.id, missingOf(g, guideIds)]))
  const missingCount = f => baseCollectionGames.filter(g => matchesMissing(missingByGame.get(g.id), f)).length
  const collectionGames = missingFilter
    ? baseCollectionGames.filter(g => matchesMissing(missingByGame.get(g.id), missingFilter))
    : baseCollectionGames

  // Ubicacións dos xogos que están na casa (non prestados)
  const places = usedLocations(collection.filter(locationOf).map(e => ({ location: locationOf(e) })))
  const placesNone = places.length ? collection.filter(e => ['owned', 'favorite'].includes(e.status) && !e.loaned_to && !locationOf(e)).length : 0
  useEffect(() => {
    if (placeFilter && placeFilter !== '__none' && !places.some(l => sameLocation(l.name, placeFilter))) setPlaceFilter('')
    if (placeFilter === '__none' && !placesNone) setPlaceFilter('')
  }, [places.length, placesNone]) // eslint-disable-line react-hooks/exhaustive-deps

  // Orde: nome, media Xōgun, duración ou engadidos recentemente
  const typicalMins = g => g.min_duration && g.max_duration ? (g.min_duration + g.max_duration) / 2 : (g.min_duration || g.max_duration || 9999)
  const addedAt = g => new Date(g._entry?.created_at || g.created_at || 0).getTime()
  const byName = (a, b) => a.name?.localeCompare(b.name, 'gl') || 0
  const SORTERS = {
    name:   byName,
    rating: (a, b) => (ratingStats[b.id]?.avg || 0) - (ratingStats[a.id]?.avg || 0) || byName(a, b),
    short:  (a, b) => typicalMins(a) - typicalMins(b) || byName(a, b),
    recent: (a, b) => addedAt(b) - addedAt(a) || byName(a, b),
    // Plan 24.1: «Quero ter» por prioridade (sen prioridade ao final) e despois polo prezo
    priority: (a, b) => (a._entry?.wish_priority || 9) - (b._entry?.wish_priority || 9)
      || (a._entry?.wish_price ?? 1e9) - (b._entry?.wish_price ?? 1e9) || byName(a, b),
  }
  const sortKey = sortBy === 'priority' && mode !== 'collection' ? 'name' : sortBy
  const sortList = list => [...list].sort(SORTERS[sortKey] || byName)

  const sortedGames = sortList(mode === 'catalog' ? (onlyWished ? games.filter(g => wishedIds.has(g.id)) : games) : collectionGames)
  // Plan 27.2: na colección, as expansións van dentro do seu xogo base (se o base tamén está á vista).
  // Ao buscar ou seleccionar vense soltas, para atopalas e poder escollelas.
  const [looseExp, setLooseExp] = useState(() => { try { return localStorage.getItem('xogun.looseExpansions') === '1' } catch { return false } })
  const toggleLooseExp = () => setLooseExp(v => { try { localStorage.setItem('xogun.looseExpansions', v ? '0' : '1') } catch { /* nada */ } return !v })
  const canGroupExp = mode === 'collection' && !searchQ && !selecting && !missingFilter
  const grouped = canGroupExp ? groupExpansions(sortedGames) : null
  const hiddenExp = grouped ? sortedGames.length - grouped.list.length : 0
  const displayedGames = grouped && !looseExp ? grouped.list : sortedGames
  const expCount = id => (grouped && !looseExp ? grouped.byBase.get(id)?.length || 0 : 0)
  const loading = mode === 'catalog' ? catalogLoading : collectionLoading

  // Reinicia a paxinación cando cambia o que se está a ver
  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [mode, statusFilter, placeFilter, missingFilter, filters, view, sortBy, onlyWished])

  const visibleGames = displayedGames.slice(0, visibleCount)
  // Só contan os escollidos que seguen á vista (se cambia o filtro, os ocultos non se tocan)
  const selectedIds = selecting ? displayedGames.filter(g => selected.has(g.id)).map(g => g.id) : []

  // En modo selección, cada xogo tápase cunha capa que o marca/desmarca (sen abrir a ficha nin os menús)
  const selectable = (game, child, rounded = 'rounded-xl') => {
    if (!selecting) return child
    const on = selected.has(game.id)
    return (
      <div key={game.id} className="relative grid">
        {child}
        <button type="button" onClick={() => toggleSelected(game.id)} aria-pressed={on}
          aria-label={on ? tx("Desmarcar {0}", game.name) : tx("Escoller {0}", game.name)}
          className={`absolute inset-0 z-10 ${rounded} border-2 transition-colors ${on ? 'border-xogun-accent bg-xogun-accent/15' : 'border-transparent bg-black/10 hover:bg-black/0'}`}>
          <span className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center border-2 shadow ${on ? 'bg-xogun-accent border-xogun-accent text-xogun-bg' : 'bg-black/50 border-white/70'}`}>
            {on && <Check size={14} strokeWidth={3} />}
          </span>
        </button>
      </div>
    )
  }
  const hasMore = displayedGames.length > visibleCount

  function pickRandom() {
    if (!displayedGames.length) { toast.info(tx("Non hai xogos entre os que escoller")); return }
    const g = displayedGames[Math.floor(Math.random() * displayedGames.length)]
    setDetailGame(g)
  }

  async function handleSetStatus(game, statusId) {
    if (!user) { toast.info(tx("Necesitas iniciar sesión para xestionar a túa colección")); return }
    if (statusId === null) {
      const { error } = await removeFromCollection(game.id)
      if (error) toast.error(tx("Non se puido quitar o xogo da colección"))
    } else {
      const { error } = await addToCollection(game.id, statusId, profile?.collection_visibility)
      if (error) toast.error(tx("Non se puido gardar o cambio — téntao de novo"))
    }
  }

  async function handleSetVisibility(game, visibility) {
    await setVisibility(game.id, visibility)
  }

  async function handleIncrementPlayed(game) {
    const { error } = await incrementPlayed(game.id)
    if (error) toast.error(tx("Non se puido actualizar o contador"))
  }

  async function handleDecrementPlayed(game) {
    const { error } = await decrementPlayed(game.id)
    if (error) toast.error(tx("Non se puido actualizar o contador"))
  }

  function handleEdit(game, toGuide = false) {
    setDetailGame(null)
    setFocusGuide(!!toGuide)
    setEditGame(game)
    setShowForm(true)
  }

  function handleExportCSV() {
    if (collection.length === 0) { toast.info(tx("A túa colección está baleira")); return }
    exportCollectionToCSV(collection)
  }

  const countByStatus = (s) => collection.filter(e => e.status === s).length

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h1 className="section-title">{tx("Xogos")}</h1>
          <p className="section-subtitle">
            {mode === 'catalog' ? tx("{0} xogos no catálogo", games.length) : mode === 'collection' ? tx("{0} na túa colección", collection.length) : tx("Listas persoais")}
          </p>
        </div>
        {mode !== 'lists' && (
          <div className="flex gap-2 items-center flex-wrap">
            <div className="flex rounded-lg overflow-hidden border border-xogun-border">
              <button onClick={() => setView('dense')} title={tx("Mosaico compacto")} aria-label={tx("Mosaico compacto")} aria-pressed={view === 'dense'} className={`p-2 transition-colors ${view === 'dense' ? 'bg-xogun-accent text-xogun-bg' : 'bg-xogun-card text-xogun-muted hover:text-xogun-text'}`}>
                <Grid3x3 size={15} />
              </button>
              <button onClick={() => setView('grid')} title={tx("Tarxetas")} aria-label={tx("Tarxetas")} aria-pressed={view === 'grid'} className={`p-2 transition-colors ${view === 'grid' ? 'bg-xogun-accent text-xogun-bg' : 'bg-xogun-card text-xogun-muted hover:text-xogun-text'}`}>
                <LayoutGrid size={15} />
              </button>
              <button onClick={() => setView('list')} title={tx("Lista")} aria-label={tx("Lista")} aria-pressed={view === 'list'} className={`p-2 transition-colors ${view === 'list' ? 'bg-xogun-accent text-xogun-bg' : 'bg-xogun-card text-xogun-muted hover:text-xogun-text'}`}>
                <List size={15} />
              </button>
            </div>
            <button onClick={pickRandom} className="btn-ghost flex items-center gap-1.5 text-xs">
              <Shuffle size={13} /> {tx("Aleatorio")}
            </button>
            <button onClick={() => setShowCompare(true)} className="btn-ghost flex items-center gap-1.5 text-xs">
              <GitCompare size={13} /> {tx("Comparar")}
            </button>
            {mode === 'collection' && collection.length > 0 && (
              <button onClick={() => (selecting ? exitSelecting() : setSelecting(true))} aria-pressed={selecting}
                className={`flex items-center gap-1.5 text-xs ${selecting ? 'btn-primary' : 'btn-ghost'}`}>
                <CheckSquare size={13} /> {selecting ? tx("Rematar selección") : tx("Seleccionar")}
              </button>
            )}
            {mode === 'collection' && (
              <button onClick={handleExportCSV} className="btn-ghost flex items-center gap-1.5 text-xs">
                <Download size={13} /> {tx("Exportar CSV")}
              </button>
            )}
            {user && <button onClick={() => setShowImport(true)} className="btn-secondary text-xs">{tx("Importar BGG")}</button>}
            <button onClick={() => setShowQuick(true)} className="btn-primary flex items-center gap-1.5 text-xs">
              <Plus size={13} /> {tx("Engadir xogo")}
            </button>
          </div>
        )}
      </div>

      {/* Mode selector */}
      {user && (
        <div className="flex gap-2 mb-4 flex-wrap">
          <button onClick={() => { setMode('catalog'); setStatusFilter('all') }}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${mode === 'catalog' ? 'bg-xogun-accent text-xogun-bg' : 'bg-xogun-card border border-xogun-border text-xogun-muted hover:text-xogun-text'}`}>
            <Library size={14} /> {tx("Todo o catálogo")}
          </button>
          <button onClick={() => setMode('collection')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${mode === 'collection' ? 'bg-xogun-accent text-xogun-bg' : 'bg-xogun-card border border-xogun-border text-xogun-muted hover:text-xogun-text'}`}>
            <BookOpen size={14} /> {tx("A miña colección")}
          </button>
          <button onClick={() => setMode('lists')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${mode === 'lists' ? 'bg-xogun-accent text-xogun-bg' : 'bg-xogun-card border border-xogun-border text-xogun-muted hover:text-xogun-text'}`}>
            <ListChecks size={14} /> {tx("As miñas listas")}
          </button>
        </div>
      )}

      {mode === 'lists' ? (
        <GameListsPanel userId={user.id} />
      ) : (
        <>
          {/* Status filter (only in collection mode) */}
          {mode === 'collection' && (
            <div className="flex gap-2 flex-wrap mb-4">
              <button onClick={() => setStatusFilter('all')}
                className={`badge transition-colors ${statusFilter === 'all' ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
                {tx("Todos (")}{collection.length})
              </button>
              {COLLECTION_STATUSES.map(s => (
                <button key={s.id} onClick={() => setStatusFilter(s.id)}
                  className={`badge transition-colors ${statusFilter === s.id ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
                  {s.emoji} {s.label} ({countByStatus(s.id)})
                </button>
              ))}
              {collection.some(e => e.loaned_to) && (
                <button onClick={() => setStatusFilter('loaned')}
                  className={`badge transition-colors ${statusFilter === 'loaned' ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
                  {tx("📦 Prestados (")}{collection.filter(e => e.loaned_to).length})
                </button>
              )}
            </div>
          )}

          {mode === 'collection' && places.length > 0 && (
            <div className="flex gap-2 flex-wrap mb-4 items-center" role="group" aria-label={tx("Onde o gardo")}>
              <span className="text-[11px] text-xogun-muted">📍 {tx("Onde:")}</span>
              {places.map(l => {
                const on = sameLocation(placeFilter, l.name)
                return (
                  <button key={l.name} onClick={() => setPlaceFilter(on ? '' : l.name)} aria-pressed={on}
                    className={`badge transition-colors ${on ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
                    {l.name} ({l.n})
                  </button>
                )
              })}
              {placesNone > 0 && (
                <button onClick={() => setPlaceFilter(placeFilter === '__none' ? '' : '__none')} aria-pressed={placeFilter === '__none'}
                  className={`badge transition-colors ${placeFilter === '__none' ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
                  {tx("Sen dicir")} ({placesNone})
                </button>
              )}
            </div>
          )}

          {mode === 'collection' && (missingFilter || missingCount('any') > 0) && (
            <div className="flex gap-2 flex-wrap mb-4 items-center" role="group" aria-label={tx("Faltan datos")}>
              <button onClick={() => setMissingFilter(missingFilter ? '' : 'any')} aria-pressed={!!missingFilter}
                className={`badge transition-colors ${missingFilter ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
                🛠️ {tx("Faltan datos")} ({missingCount('any')})
              </button>
              {missingFilter && [
                ['cover', tx("Sen portada")],
                ['info', tx("Sen xogadores ou duración")],
                ...(guideIds ? [['guide', tx("Sen explicación nin vídeo")]] : []),
              ].map(([k, label]) => {
                const n = missingCount(k)
                if (!n && missingFilter !== k) return null
                const on = missingFilter === k
                return (
                  <button key={k} onClick={() => setMissingFilter(on ? 'any' : k)} aria-pressed={on}
                    className={`badge transition-colors ${on ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
                    {label} ({n})
                  </button>
                )
              })}
            </div>
          )}

          {mode === 'catalog' && wishedIds.size > 0 && (
            <div className="flex gap-2 flex-wrap mb-4">
              <button onClick={() => setOnlyWished(v => !v)} aria-pressed={onlyWished}
                className={`badge transition-colors ${onlyWished ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
                🎯 {tx("Quero xogar")} ({wishedIds.size})
              </button>
            </div>
          )}

          {mode === 'collection' && statusFilter === 'wishlist' && (
            <WishlistSummary entries={collection.filter(e => e.status === 'wishlist')} />
          )}

          <GameFilters filters={filters} onChange={setFilters} />

          {hiddenExp > 0 && (
            <p className="text-xs text-xogun-muted -mt-2 mb-3 flex flex-wrap items-center gap-x-2">
              <span>🧩 {looseExp
                ? (hiddenExp === 1 ? tx("1 expansión á vista como xogo solto") : tx("{0} expansións á vista como xogos soltos", hiddenExp))
                : (hiddenExp === 1 ? tx("1 expansión vai dentro do seu xogo base") : tx("{0} expansións van dentro do seu xogo base", hiddenExp))}</span>
              <button type="button" onClick={toggleLooseExp} className="text-xogun-accent hover:underline py-1">
                {looseExp ? tx("Agrupalas") : tx("Velas soltas")}
              </button>
            </p>
          )}

          <div className="flex items-center justify-end gap-2 -mt-2 mb-4">
            <label htmlFor="sort-games" className="text-xogun-muted text-xs">{tx("Ordenar por")}</label>
            <select id="sort-games" className="input w-auto py-1.5 text-sm" value={sortKey} onChange={e => setSortBy(e.target.value)}>
              <option value="name">{tx("Nome")}</option>
              <option value="rating">{tx("Mellor valorados en Xōgun")}</option>
              <option value="short">{tx("Máis curtos primeiro")}</option>
              <option value="recent">{tx("Engadidos recentemente")}</option>
              {mode === 'collection' && <option value="priority">{tx("Quero ter: prioridade e prezo")}</option>}
            </select>
          </div>

          {loading ? (
            <div className="text-center text-xogun-muted py-20">{tx("Cargando...")}</div>
          ) : displayedGames.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-xogun-muted mb-3">
                {mode === 'collection' && collection.length === 0
                  ? tx("A túa colección está baleira. Cambia a \"Todo o catálogo\" para engadir xogos.")
                  : tx("Non hai xogos para esa busca")}
              </p>
              {mode === 'catalog' && (
                <button onClick={() => setShowQuick(true)} className="btn-primary">{tx("Engadir o primeiro xogo")}</button>
              )}
            </div>
          ) : mode === 'collection' && missingFilter && !selecting ? (
            <>
              <MissingDataList games={visibleGames} guideIds={guideIds} filter={missingFilter}
                isAdmin={!!profile?.is_admin} onOpen={setDetailGame} onComplete={handleEdit} />
              {hasMore && (
                <div className="flex justify-center mt-6">
                  <button onClick={() => setVisibleCount(c => c + PAGE_SIZE)} className="btn-secondary flex items-center gap-1.5 text-xs">
                    <ChevronDown size={13} /> {tx("Cargar máis (")}{displayedGames.length - visibleCount} {tx("restantes)")}
                  </button>
                </div>
              )}
            </>
          ) : view === 'grid' || view === 'dense' ? (
            <>
              <div className={view === 'dense'
                ? 'grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7 xl:grid-cols-8 gap-2'
                : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4'}>
                {visibleGames.map(game => selectable(game,
                  <GameCard key={game.id} game={game} rating={ratingStats[game.id]}
                    userEntry={hasGame(game.id) ? getEntry(game.id) : null}
                    onSetStatus={handleSetStatus}
                    onSetVisibility={handleSetVisibility}
                    onIncrementPlayed={mode === 'collection' ? handleIncrementPlayed : null}
                    onDecrementPlayed={mode === 'collection' ? handleDecrementPlayed : null}
                    onEdit={handleEdit}
                    onOpenDetail={setDetailGame}
                    canEdit={canEdit}
                    expansionCount={expCount(game.id)}
                    dense={view === 'dense'} />, view === 'dense' ? 'rounded-lg' : 'rounded-xl'
                ))}
              </div>
              {hasMore && (
                <div className="flex justify-center mt-6">
                  <button onClick={() => setVisibleCount(c => c + PAGE_SIZE)} className="btn-secondary flex items-center gap-1.5 text-xs">
                    <ChevronDown size={13} /> {tx("Cargar máis (")}{displayedGames.length - visibleCount} {tx("restantes)")}
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="space-y-2">
                {visibleGames.map(game => selectable(game,
                  <GameListRow key={game.id} game={game} rating={ratingStats[game.id]}
                    userEntry={hasGame(game.id) ? getEntry(game.id) : null}
                    onSetStatus={handleSetStatus}
                    onSetVisibility={handleSetVisibility}
                    onIncrementPlayed={mode === 'collection' ? handleIncrementPlayed : null}
                    onDecrementPlayed={mode === 'collection' ? handleDecrementPlayed : null}
                    onEdit={handleEdit}
                    onClick={setDetailGame}
                    expansionCount={expCount(game.id)}
                    canEdit={canEdit} />, 'rounded-xl'
                ))}
              </div>
              {hasMore && (
                <div className="flex justify-center mt-6">
                  <button onClick={() => setVisibleCount(c => c + PAGE_SIZE)} className="btn-secondary flex items-center gap-1.5 text-xs">
                    <ChevronDown size={13} /> {tx("Cargar máis (")}{displayedGames.length - visibleCount} {tx("restantes)")}
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {selecting && mode === 'collection' && (
        <>
          <div className="h-36" aria-hidden="true" />
          <BulkSelectBar userId={user?.id} selectedIds={selectedIds} totalShown={displayedGames.length}
            onSelectAll={() => setSelected(new Set(displayedGames.map(g => g.id)))}
            onClear={() => setSelected(new Set())}
            onDone={exitSelecting}
            updateMany={updateMany} removeMany={removeMany} />
        </>
      )}

      {detailGame && (
        <GameDetail game={detailGame} onClose={() => setDetailGame(null)} onEdit={handleEdit} canEdit={canEdit} />
      )}

      <Suspense fallback={
        <div className="modal-backdrop" role="status" aria-live="polite">
          <span className="w-7 h-7 rounded-full border-2 border-xogun-border border-t-xogun-accent animate-spin" aria-hidden="true" />
          <span className="sr-only">{tx("Cargando…")}</span>
        </div>
      }>
      {showForm && (
        <GameForm
          game={editGame}
          onClose={() => { setShowForm(false); setEditGame(null); setFocusGuide(false) }}
          onSaved={() => { forgetGuideId(editGame?.id); refetch(); if (mode === 'collection') refetchCollection() }}
          focusGuide={focusGuide}
        />
      )}
      {showQuick && (
        <QuickAddGame
          onClose={() => setShowQuick(false)}
          onSaved={refetch}
          onManual={() => { setShowQuick(false); setEditGame(null); setShowForm(true) }}
          user={user} profile={profile} isAdmin={!!profile?.is_admin}
          addToCollection={addToCollection} hasGame={hasGame} toast={toast} />
      )}
      {showCompare && <GameCompareModal onClose={() => setShowCompare(false)} />}
      {showImport && <BggImport onClose={() => setShowImport(false)} onImported={refetch} userId={user?.id} isAdmin={!!profile?.is_admin} />}
      </Suspense>
    </div>
  )
}
