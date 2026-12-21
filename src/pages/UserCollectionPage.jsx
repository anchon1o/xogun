import { useState, useEffect, useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { ChevronLeft, Lock } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useCollection } from '../hooks/useCollection'
import { useRatingStats } from '../hooks/useGameRating'
import { UserAvatar } from '../hooks/useAvatars'
import { displayName } from '../hooks/useGroups'
import { normalizeText, GAME_LIST_COLUMNS } from '../hooks/useGames'
import ImagePreview from '../components/shared/ImagePreview'
import SearchInput from '../components/shared/SearchInput'
import GameDetail from '../components/collection/GameDetail'
import AlsoHaveButton from '../components/shared/AlsoHaveButton'
import QuickBorrowButton from '../components/collection/QuickBorrowButton'
import { useLoanRequests } from '../hooks/useLoanRequests'
import { useToast } from '../contexts/ToastContext'
import { tx } from '../i18n'

const TABS = [
  { id: 'owned',    label: tx("Ten") },
  { id: 'wishlist', label: tx("Quere") },
  { id: 'favorite', label: tx("Favoritos") },
]

// Colección doutra persoa (só o que esa persoa deixa ver)
export default function UserCollectionPage() {
  const { userId } = useParams()
  const { user, profile } = useAuth()
  const toast = useToast()
  const { getEntry, addToCollection } = useCollection(user?.id)
  const ownsToo = id => getEntry(id)?.status === 'owned'
  const ratingStats = useRatingStats()
  const loan = useLoanRequests(user?.id)
  const [person, setPerson] = useState(null)
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('owned')
  const [query, setQuery] = useState('')
  const [detail, setDetail] = useState(null)

  useEffect(() => {
    let cancel = false
    setLoading(true)
    Promise.all([
      supabase.from('profiles').select('id, display_name, email, avatar_id, avatar_color, bio, city').eq('id', userId).single(),
      supabase.from('user_games').select(`status, personal_rating, times_played, loaned_to, games(${GAME_LIST_COLUMNS})`).eq('user_id', userId),
    ]).then(([p, e]) => {
      if (cancel) return
      setPerson(p.data)
      setEntries((e.data || []).filter(x => x.games))
      setLoading(false)
    })
    return () => { cancel = true }
  }, [userId])

  const list = useMemo(() => {
    const q = normalizeText(query)
    return entries
      .filter(e => e.status === tab)
      .filter(e => !q || normalizeText(e.games.name).includes(q))
      .sort((a, b) => a.games.name.localeCompare(b.games.name, 'gl'))
  }, [entries, tab, query])

  const shared = entries.filter(e => e.status === 'owned' && ownsToo(e.games.id)).length

  if (loading) return <p className="text-xogun-muted text-sm">{tx("Cargando…")}</p>
  if (!person) return <p className="text-xogun-muted text-sm">{tx("Non se atopou esta persoa.")}</p>

  return (
    <div className="space-y-5">
      <button onClick={() => window.history.back()} className="btn-ghost text-xs inline-flex items-center gap-1"><ChevronLeft size={14} /> {tx("Volver")}</button>

      <div className="flex items-center gap-4">
        <UserAvatar profile={person} size={64} />
        <div>
          <h1 className="font-display text-2xl text-xogun-accent">{displayName(person)}</h1>
          <p className="text-xogun-muted text-sm">
            {entries.filter(e => e.status === 'owned').length} {tx("xogos ·")} {shared} {tx("en común contigo")}
          </p>
          {person.city && <p className="text-xogun-muted text-xs">{person.city}</p>}
        </div>
      </div>

      <div className="flex gap-2 flex-wrap items-center">
        <div className="flex rounded-lg overflow-hidden border border-xogun-border text-sm">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 ${tab === t.id ? 'bg-xogun-accent text-xogun-bg' : 'text-xogun-muted'}`}>
              {t.label} ({entries.filter(e => e.status === t.id).length})
            </button>
          ))}
        </div>
        <SearchInput className="flex-1 min-w-[160px]" placeholder={tx("Buscar")} label={tx("Buscar nesta colección")}
          value={query} onChange={setQuery} />
      </div>

      {entries.length === 0 ? (
        <div className="card text-center py-8 text-xogun-muted text-sm flex flex-col items-center gap-2">
          <Lock size={20} /> {tx("Esta colección é privada ou aínda está baleira.")}
        </div>
      ) : list.length === 0 ? (
        <p className="text-xogun-muted text-sm">{tx("Nada nesta lista.")}</p>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
          {list.map(e => {
            const g = e.games, r = ratingStats[g.id]
            return (
              <div key={g.id} className="relative">
              <button onClick={() => setDetail(g)} className="card-hover text-left p-1.5 w-full">
                <div className="aspect-square rounded-md overflow-hidden bg-xogun-surface mb-2 relative">
                  <ImagePreview src={g.images?.[0]} alt={g.name} fill fallbackIcon="🎲" />
                  {ownsToo(g.id) && <span className="absolute top-1 left-1 text-[10px] px-1 py-0.5 rounded bg-xogun-accent text-xogun-bg">{tx("Ti tamén")}</span>}
                  {e.loaned_to && <span className="absolute bottom-1 left-1 text-[10px] px-1.5 py-0.5 rounded bg-black/70 text-white">📦</span>}
                </div>
                <p className="text-[11px] font-medium leading-tight line-clamp-2 min-h-[2.2em]">{g.name}</p>
                <p className="text-[10px] text-xogun-muted mt-0.5 truncate">
                  {e.personal_rating ? tx("A súa nota: {0}", e.personal_rating) : r?.avg ? tx("★ {0} en Xōgun", r.avg.toFixed(1)) : ' '}
                </p>
              </button>
              {user && <AlsoHaveButton game={g} entry={getEntry(g.id)} addToCollection={addToCollection}
                visibility={profile?.collection_visibility} toast={toast} className="top-2.5 right-2.5" />}
              {user && user.id !== userId && tab === 'owned' && !ownsToo(g.id) && (
                <QuickBorrowButton game={g} loan={loan} userId={user.id} myName={profile?.display_name}
                  owners={[{ profiles: person, loaned_to: e.loaned_to }]} className="top-[2.9rem] right-2.5" />
              )}
              </div>
            )
          })}
        </div>
      )}

      {detail && <GameDetail game={detail} onClose={() => setDetail(null)} canEdit={false} />}
    </div>
  )
}
