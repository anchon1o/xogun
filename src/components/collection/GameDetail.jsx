import { useState } from 'react'
import { X, Users, Clock, Star, ExternalLink, Youtube, FileText, Edit2, Gauge, Palette, Globe, Link as LinkIcon } from 'lucide-react'
import { useCatalogMeta } from '../../hooks/useCatalogMeta'
import { useGameRating } from '../../hooks/useGameRating'
import { useGameOwners } from '../../hooks/useGameOwners'
import { useCollection, COLLECTION_STATUSES } from '../../hooks/useCollection'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { UserAvatar } from '../../hooks/useAvatars'
import ImagePreview from '../shared/ImagePreview'
import CoverUploadButton from '../shared/CoverUploadButton'
import QuickGuide from './QuickGuide'
import { supabase } from '../../lib/supabase'

const LANGUAGE_LABELS = { gl: 'Galego', es: 'Castelán', en: 'Inglés', pt: 'Portugués', fr: 'Francés' }

const VIDEO_TYPE_LABELS = {
  tutorial: 'Tutorial',
  gameplay: 'Gameplay',
  review: 'Reseña',
  quick: 'Partida rápida',
}

function getYouTubeThumbnail(url) {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/)
  return match?.[1] ? `https://img.youtube.com/vi/${match[1]}/mqdefault.jpg` : null
}

export default function GameDetail({ game, onClose, onEdit, canEdit }) {
  const { categories, mechanics } = useCatalogMeta()
  const { user, profile } = useAuth()
  const isAdmin = !!profile?.is_admin
  const toast = useToast()
  const { avg: communityAvg, count: ratingCount, mine, ratings, rate, clear } = useGameRating(game?.id, user?.id)
  const { getEntry, hasGame, updateEntry, lendGame } = useCollection(user?.id)
  const { owners, loading: ownersLoading } = useGameOwners(game?.id)
  const [hoverRating, setHoverRating] = useState(0)
  const [newCover, setNewCover] = useState(null)
  const [lendName, setLendName] = useState('')
  const [lending, setLending] = useState(false)

  if (!game) return null

  const myEntry = hasGame(game.id) ? getEntry(game.id) : null
  const myRating = mine?.rating || 0
  const cover = newCover || game.images?.[0]
  const others = ratings.filter(r => r.user_id !== user?.id)

  async function setRating(value) {
    if (!user) { toast.info('Necesitas iniciar sesión para puntuar xogos'); return }
    // Tocar a mesma nota quítaa
    const { error } = value === myRating ? await clear() : await rate(value)
    if (error) toast.error('Non se puido gardar a valoración')
  }

  async function saveCover(url) {
    const images = [url, ...(game.images || [])]
    const { error } = await supabase.from('games').update({ images }).eq('id', game.id)
    if (error) { toast.error('Non se puido gardar a foto no xogo'); return }
    game.images = images
    setNewCover(url)
  }

  const gameCategories = (game.category_ids || []).map(id => categories.find(c => c.id === id)).filter(Boolean)
  const gameMechanics = (game.mechanic_ids || []).map(id => mechanics.find(m => m.id === id)).filter(Boolean)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal max-w-2xl" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="font-display text-lg text-xogun-accent">{game.name}</h2>
          <div className="flex items-center gap-2">
            {canEdit && (
              <button onClick={() => onEdit?.(game)} className="btn-ghost p-1.5"><Edit2 size={15} /></button>
            )}
            <button onClick={onClose}><X size={18} className="text-xogun-muted" /></button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* Header con imaxe */}
          <div className="flex gap-4">
            {cover ? (
              <ImagePreview src={cover} alt={game.name} size={112} className="rounded-lg flex-shrink-0" fallbackIcon="🎲" />
            ) : isAdmin && (
              <div className="w-28 h-28 rounded-lg border border-dashed border-xogun-border flex flex-col items-center justify-center gap-2 flex-shrink-0 p-2">
                <span className="text-2xl">🎲</span>
                <CoverUploadButton gameKey={game.bgg_id || game.id} onUploaded={saveCover} label="Foto" className="btn-ghost text-xs" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              {game.year_published && <p className="text-xogun-muted text-sm">{game.year_published}</p>}
              <div className="flex flex-wrap gap-3 text-sm text-xogun-muted mt-1">
                {(game.min_players || game.max_players) && (
                  <span className="flex items-center gap-1">
                    <Users size={13} />
                    {game.min_players === game.max_players ? game.min_players : `${game.min_players}–${game.max_players}`} xogadores
                  </span>
                )}
                {game.min_duration && (
                  <span className="flex items-center gap-1">
                    <Clock size={13} />
                    {game.max_duration && game.max_duration !== game.min_duration ? `${game.min_duration}–${game.max_duration}` : game.min_duration} min
                  </span>
                )}
                {communityAvg && (
                  <span className="flex items-center gap-1 text-xogun-accent">
                    <Star size={13} />{communityAvg}
                  </span>
                )}
              </div>
              {(game.publisher || game.designer) && (
                <p className="text-xogun-muted text-xs mt-2">
                  {game.publisher && <>Editorial: {game.publisher}</>}
                  {game.publisher && game.designer && ' · '}
                  {game.designer && <>Deseño: {game.designer}</>}
                </p>
              )}
              {game.artists && (
                <p className="text-xogun-muted text-xs mt-0.5 flex items-center gap-1">
                  <Palette size={11} /> Ilustración: {game.artists}
                </p>
              )}
              {game.bgg_id && (
                <a href={`https://boardgamegeek.com/boardgame/${game.bgg_id}`} target="_blank" rel="noopener noreferrer"
                  className="text-xogun-accent text-xs mt-1.5 inline-flex items-center gap-1 hover:underline">
                  <LinkIcon size={11} /> Ver en BoardGameGeek · Powered by BGG
                </a>
              )}
            </div>
          </div>

          {/* Datos adicionais: idade, complexidade, xogadores recomendados, idiomas */}
          {(game.age || game.complexity || game.recommended_players || game.languages?.length > 0) && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {game.age && (
                <div className="card py-2 text-center">
                  <p className="text-xogun-muted text-[10px] uppercase tracking-wider">Idade</p>
                  <p className="font-display text-lg text-xogun-text">{game.age}+</p>
                </div>
              )}
              {game.complexity && (
                <div className="card py-2 text-center">
                  <p className="text-xogun-muted text-[10px] uppercase tracking-wider flex items-center justify-center gap-1"><Gauge size={10} /> Complexidade</p>
                  <div className="flex items-center justify-center gap-0.5 mt-1">
                    {[1, 2, 3, 4, 5].map(n => (
                      <span key={n} className="w-1.5 h-4 rounded-sm"
                        style={{ backgroundColor: n <= Math.round(game.complexity) ? 'var(--xogun-accent)' : 'var(--xogun-border)' }} />
                    ))}
                  </div>
                </div>
              )}
              {game.recommended_players && (
                <div className="card py-2 text-center">
                  <p className="text-xogun-muted text-[10px] uppercase tracking-wider">Recomendado</p>
                  <p className="font-display text-sm text-xogun-text mt-0.5">{game.recommended_players}</p>
                </div>
              )}
              {game.languages?.length > 0 && (
                <div className="card py-2 text-center">
                  <p className="text-xogun-muted text-[10px] uppercase tracking-wider flex items-center justify-center gap-1"><Globe size={10} /> Idiomas</p>
                  <p className="text-xs text-xogun-text mt-1">{game.languages.map(l => LANGUAGE_LABELS[l] || l).join(', ')}</p>
                </div>
              )}
            </div>
          )}

          {game.description && (
            <p className="text-sm text-xogun-text leading-relaxed">{game.description}</p>
          )}

          {/* Puntuacións */}
          <div className="card flex flex-wrap items-center gap-5">
            <div className="text-center">
              <p className="text-xogun-muted text-[10px] uppercase tracking-wider mb-0.5">Media Xōgun</p>
              <p className="font-display text-lg text-xogun-accent flex items-center gap-1 justify-center">
                {communityAvg ? <><Star size={13} />{communityAvg}</> : <span className="text-xogun-muted text-sm">—</span>}
              </p>
              {ratingCount > 0 && <p className="text-xogun-muted text-[10px]">{ratingCount} valoración{ratingCount !== 1 ? 's' : ''}</p>}
            </div>
            <div className="flex-1 min-w-[140px]">
              <p className="text-xogun-muted text-[10px] uppercase tracking-wider mb-1">A miña valoración</p>
              {user ? (
                <div className="flex gap-0.5">
                  {Array.from({ length: 10 }, (_, i) => i + 1).map(v => (
                    <button key={v} onClick={() => setRating(v)}
                      onMouseEnter={() => setHoverRating(v)} onMouseLeave={() => setHoverRating(0)}
                      className="transition-transform hover:scale-110">
                      <Star size={16}
                        className={(hoverRating || myRating) >= v ? 'text-xogun-accent' : 'text-xogun-border'}
                        fill={(hoverRating || myRating) >= v ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xogun-muted text-xs">Inicia sesión para puntuar</p>
              )}
              {myRating > 0 && (
                <p className="text-xogun-muted text-[10px] mt-1">A túa nota: {myRating}/10 · toca a mesma estrela para quitala</p>
              )}
            </div>
            {others.length > 0 && (
              <div className="w-full flex flex-wrap gap-1.5 pt-2 border-t border-xogun-border">
                {others.map(r => (
                  <span key={r.user_id} className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-xogun-surface border border-xogun-border text-xs">
                    {r.profiles?.display_name || r.profiles?.email?.replace('@xogun.app', '') || 'Usuario'}
                    <span className="text-xogun-accent font-medium">{r.rating}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Guía rápida, manual e vídeo de como se xoga */}
          <QuickGuide game={game} onEdit={canEdit ? () => onEdit?.(game) : null} />

          {/* Categorías e mecánicas */}
          {(gameCategories.length > 0 || gameMechanics.length > 0) && (
            <div className="flex flex-wrap gap-1.5">
              {gameCategories.map(c => (
                <span key={c.id} className="badge border-xogun-border text-xogun-muted">{c.emoji} {c.name}</span>
              ))}
              {gameMechanics.map(m => (
                <span key={m.id} className="badge border-xogun-accent/30 text-xogun-accent">{m.name}</span>
              ))}
            </div>
          )}

          {/* Préstamo da miña copia */}
          {myEntry?.status === 'owned' && (
            <div className="card flex flex-wrap items-center gap-2">
              <span className="text-lg" aria-hidden="true">📦</span>
              {myEntry.loaned_to ? (
                <>
                  <p className="text-sm flex-1 min-w-[160px]">
                    Prestado a <b>{myEntry.loaned_to}</b>
                    {myEntry.loaned_at && <span className="text-xogun-muted"> desde o {new Date(myEntry.loaned_at).toLocaleDateString('gl')}</span>}
                  </p>
                  <button className="btn-secondary text-xs" disabled={lending}
                    onClick={async () => { setLending(true); const { error } = await lendGame(game.id, null); setLending(false); if (error) toast.error('Non se puido gardar'); else toast.success('Marcado como devolto') }}>
                    Xa mo devolveu
                  </button>
                </>
              ) : (
                <form className="flex flex-1 gap-2 min-w-[220px]" onSubmit={async e => {
                  e.preventDefault()
                  if (!lendName.trim()) return
                  setLending(true)
                  const { error } = await lendGame(game.id, lendName)
                  setLending(false)
                  if (error) toast.error('Non se puido gardar o préstamo')
                  else { toast.success(`Prestado a ${lendName.trim()}`); setLendName('') }
                }}>
                  <input className="input flex-1 text-sm" placeholder="Prestalo a…" value={lendName} maxLength={60}
                    onChange={e => setLendName(e.target.value)} />
                  <button type="submit" className="btn-secondary text-xs" disabled={lending || !lendName.trim()}>Prestar</button>
                </form>
              )}
            </div>
          )}

          {/* Quen o ten */}
          {!ownersLoading && owners.length > 0 && (
            <div>
              <p className="label mb-2 flex items-center gap-1.5"><Users size={11} /> Quen o ten</p>
              <div className="flex flex-wrap gap-2">
                {owners.map((o, i) => {
                  const statusInfo = COLLECTION_STATUSES.find(s => s.id === o.status)
                  return (
                    <div key={o.profiles?.id || i} className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-xogun-surface border border-xogun-border">
                      <UserAvatar profile={o.profiles} size={20} />
                      <span className="text-xs">{o.profiles?.display_name || 'Usuario'}</span>
                      <span className="text-xs" title={statusInfo?.label}>{statusInfo?.emoji}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Vídeos */}
          {game.videos?.length > 0 && (
            <div>
              <p className="label mb-2">Vídeos</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {game.videos.map((v, i) => {
                  const thumb = getYouTubeThumbnail(v.url)
                  return (
                    <a key={i} href={v.url} target="_blank" rel="noopener noreferrer"
                      className="card p-0 overflow-hidden hover:border-xogun-accent transition-colors group">
                      <div className="aspect-video bg-xogun-surface relative flex items-center justify-center">
                        {thumb ? <img src={thumb} alt={v.title} className="w-full h-full object-cover" /> : <Youtube size={24} className="text-xogun-muted" />}
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                          <Youtube size={20} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                      <div className="p-2">
                        <p className="text-xs font-medium truncate">{v.title}</p>
                        <span className="badge border-xogun-border text-xogun-muted text-[9px] mt-1">{VIDEO_TYPE_LABELS[v.type] || v.type}</span>
                      </div>
                    </a>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
