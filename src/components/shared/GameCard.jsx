import { useState } from 'react'
import { Users, Clock, Star, Plus, Check, Edit2, ChevronDown, Eye, Repeat } from 'lucide-react'
import { useAppConfig } from '../../contexts/AppConfigContext'
import { COLLECTION_STATUSES, VISIBILITY_OPTIONS } from '../../hooks/useCollection'
import ImagePreview from './ImagePreview'
import { tx } from '../../i18n'
import { clickableProps } from '../../lib/clickable'
import { WishBadge } from '../collection/WishDetails'
import { locationOf } from '../collection/GameLocation'
import { copyNoteOf } from '../collection/CopyNote'

export default function GameCard({ game, rating, userEntry, onSetStatus, onSetVisibility, onEdit, onOpenDetail, onIncrementPlayed, onDecrementPlayed, canEdit, compact = false, dense = false, expansionCount = 0 }) {
  const { isFieldVisible } = useAppConfig()
  const image = game.images?.[0]
  const [menuOpen, setMenuOpen] = useState(false)
  const [visMenuOpen, setVisMenuOpen] = useState(false)
  const currentStatus = userEntry ? COLLECTION_STATUSES.find(s => s.id === userEntry.status) : null
  const currentVisibility = userEntry ? VISIBILITY_OPTIONS.find(v => v.id === (userEntry.visibility || 'friends')) : null

  function selectStatus(statusId) {
    onSetStatus?.(game, statusId)
    setMenuOpen(false)
    setVisMenuOpen(false)
  }

  function selectVisibility(vis) {
    onSetVisibility?.(game, vis)
    setVisMenuOpen(false)
  }

  // Mosaico compacto: portada cadrada e nome; o estado vese no selo e cámbiase na ficha
  if (dense) {
    const players = game.min_players || game.max_players
      ? (game.min_players === game.max_players ? game.min_players : `${game.min_players}–${game.max_players}`) : null
    return (
      <button type="button" onClick={() => onOpenDetail?.(game)}
        className="text-left rounded-lg overflow-hidden bg-xogun-card border border-xogun-border hover:border-xogun-accent transition-colors flex flex-col animate-fade-in">
        <div className="aspect-square bg-xogun-surface relative flex items-center justify-center w-full">
          {image ? <ImagePreview src={image} alt={game.name} fill fallbackIcon="🎲" /> : <span className="text-2xl">🎲</span>}
          {currentStatus && (
            <span className="absolute top-1 left-1 text-[10px] leading-none px-1 py-0.5 rounded-full"
              style={{ backgroundColor: currentStatus.color + 'dd', color: '#181206' }}>{currentStatus.emoji}</span>
          )}
          {rating?.avg > 0 && (
            <span className="absolute top-1 right-1 text-[10px] leading-none px-1 py-0.5 rounded bg-black/65 text-xogun-gold flex items-center gap-0.5">
              <Star size={8} />{rating.avg.toFixed(1)}
            </span>
          )}
          {userEntry?.loaned_to && <span className="absolute bottom-1 left-1 text-[10px] leading-none px-1 py-0.5 rounded bg-black/70">📦</span>}
          {userEntry?.status === 'wishlist' && <WishBadge entry={userEntry} />}
          {expansionCount > 0 && (
            <span className="absolute bottom-1 right-1 text-[10px] leading-none px-1 py-0.5 rounded bg-black/70 text-xogun-accent"
              title={tx("{0} expansións", expansionCount)}>
              🧩{expansionCount}<span className="sr-only"> {tx("expansións")}</span>
            </span>
          )}
        </div>
        <div className="px-1.5 pt-1 pb-1.5 w-full">
          <p className="text-[11px] leading-tight line-clamp-2 text-xogun-text min-h-[2.2em]">{game.name}</p>
          {(players || game.min_duration) && (
            <p className="text-[10px] text-xogun-muted mt-0.5 truncate">
              {players ? `${players} 👤` : ''}{players && game.min_duration ? ' · ' : ''}{game.min_duration ? `${game.min_duration}'` : ''}
            </p>
          )}
        </div>
      </button>
    )
  }

  return (
    <div {...clickableProps(() => onOpenDetail?.(game))}
      className="card-hover flex flex-col group animate-fade-in relative p-2.5 sm:p-4">
      {/* Cover */}
      <div className={`rounded-lg overflow-hidden bg-xogun-surface flex items-center justify-center mb-2 sm:mb-3 flex-shrink-0 relative ${compact ? 'h-28' : 'aspect-[4/3]'}`}>
        {image
          ? <ImagePreview src={image} alt={game.name} fill fallbackIcon="🎲" />
          : <span className="text-4xl">🎲</span>
        }
        {currentStatus && (
          <span className="absolute top-1.5 left-1.5 text-xs px-1.5 py-0.5 rounded-full backdrop-blur-sm"
            style={{ backgroundColor: currentStatus.color + 'cc', color: '#181206' }}>
            {currentStatus.emoji}
          </span>
        )}
        {userEntry?.loaned_to && (
          <span className="absolute bottom-1.5 left-1.5 right-1.5 text-[10px] px-1.5 py-0.5 rounded-md bg-black/70 text-white truncate"
            title={tx("Prestado a {0}", userEntry.loaned_to)}>
            📦 {userEntry.loaned_to}
          </span>
        )}
        {userEntry?.status === 'wishlist' && <WishBadge entry={userEntry} />}
        {canEdit && onEdit && (
          <button onClick={e => { e.stopPropagation(); onEdit(game) }} aria-label={tx("Editar xogo")}
            className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-black/60 backdrop-blur-sm flex items-center justify-center
                       md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity text-white hover:bg-black/80">
            <Edit2 size={13} />
          </button>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <h3 className="font-display text-sm leading-tight mb-1 line-clamp-2 text-xogun-text">{game.name}</h3>
        {expansionCount > 0 && (
          <p className="text-[11px] text-xogun-accent mb-1">🧩 {expansionCount === 1 ? tx("+1 expansión") : tx("+{0} expansións", expansionCount)}</p>
        )}
        {locationOf(userEntry) && (
          <p className="text-[11px] text-xogun-muted mb-1 truncate" title={tx("Onde o gardo")}>📍 {locationOf(userEntry)}</p>
        )}
        {copyNoteOf(userEntry) && (
          <p className="text-[11px] text-xogun-muted mb-1 truncate" title={tx("A miña copia")}><span aria-hidden="true">🧾</span><span className="sr-only">{tx("A miña copia")}: </span> {copyNoteOf(userEntry)}</p>
        )}
        {game.year_published && <p className="text-xogun-muted text-xs mb-1">{game.year_published}</p>}

        <div className="flex items-center gap-2 flex-wrap text-xogun-muted text-xs mt-1">
          {isFieldVisible('min_players') && (game.min_players || game.max_players) && (
            <span className="flex items-center gap-0.5">
              <Users size={10} />
              {game.min_players === game.max_players ? game.min_players : `${game.min_players}–${game.max_players}`}
            </span>
          )}
          {isFieldVisible('min_duration') && game.min_duration && (
            <span className="flex items-center gap-0.5">
              <Clock size={10} />
              {game.max_duration && game.max_duration !== game.min_duration
                ? `${game.min_duration}–${game.max_duration}'`
                : `${game.min_duration}'`}
            </span>
          )}
          {rating?.avg > 0 && (
            <span className="flex items-center gap-0.5 ml-auto text-xogun-accent" title={rating.count === 1 ? tx("1 valoración en Xōgun") : tx("{0} valoracións en Xōgun", rating.count)}>
              <Star size={10} />{rating.avg.toFixed(1)}
            </span>
          )}
        </div>
      </div>

      {/* Contador de veces xogado */}
      {userEntry && onIncrementPlayed && (
        <div className="flex items-center justify-center gap-2 mt-2" onClick={e => e.stopPropagation()}>
          <button onClick={() => onDecrementPlayed?.(game)} disabled={!userEntry.times_played} aria-label={tx("Restar unha partida")}
            className="w-5 h-5 relative after:absolute after:-inset-2 after:content-[''] rounded-full border border-xogun-border text-xogun-muted hover:border-xogun-accent hover:text-xogun-accent flex items-center justify-center text-xs leading-none transition-colors disabled:opacity-25 disabled:hover:border-xogun-border disabled:hover:text-xogun-muted">
            −
          </button>
          <span className="text-xogun-muted text-[11px] flex items-center gap-1 min-w-[28px] justify-center">
            <Repeat size={10} /> {userEntry.times_played || 0}
          </span>
          <button onClick={() => onIncrementPlayed?.(game)} aria-label={tx("Sumar unha partida")}
            className="w-5 h-5 relative after:absolute after:-inset-2 after:content-[''] rounded-full border border-xogun-border text-xogun-muted hover:border-xogun-accent hover:text-xogun-accent flex items-center justify-center text-xs leading-none transition-colors">
            +
          </button>
        </div>
      )}

      {/* Status selector */}
      {onSetStatus && (
        <div className="relative mt-3">
          <button onClick={e => { e.stopPropagation(); setMenuOpen(o => !o) }}
            className={`w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all
              md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100
              ${currentStatus ? 'bg-xogun-accent/20 text-xogun-accent border border-xogun-accent/30' : 'btn-secondary'}`}>
            {currentStatus ? <>{currentStatus.emoji} {currentStatus.label}</> : <><Plus size={11} /> {tx("Engadir")}</>}
            <ChevronDown size={11} />
          </button>

          {menuOpen && (
            <div onClick={e => e.stopPropagation()}
              className="absolute bottom-full left-0 right-0 mb-1 bg-xogun-card border border-xogun-border rounded-lg overflow-hidden shadow-xl z-20 animate-fade-in">
              {COLLECTION_STATUSES.map(s => (
                <button key={s.id} onClick={() => selectStatus(s.id)}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-xs text-left hover:bg-xogun-surface transition-colors ${userEntry?.status === s.id ? 'text-xogun-accent' : 'text-xogun-text'}`}>
                  {s.emoji} {s.label}
                  {userEntry?.status === s.id && <Check size={11} className="ml-auto" />}
                </button>
              ))}
              {userEntry && onSetVisibility && (
                <div className="border-t border-xogun-border relative">
                  <button onClick={e => { e.stopPropagation(); setVisMenuOpen(o => !o) }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left hover:bg-xogun-surface text-xogun-muted transition-colors">
                    <Eye size={11} /> {tx("Visibilidade:")} {currentVisibility?.emoji} {currentVisibility?.label}
                  </button>
                  {visMenuOpen && (
                    <div className="border-t border-xogun-border">
                      {VISIBILITY_OPTIONS.map(v => (
                        <button key={v.id} onClick={() => selectVisibility(v.id)}
                          className={`w-full flex items-center gap-2 px-3 py-2 text-xs text-left hover:bg-xogun-surface transition-colors ${userEntry.visibility === v.id ? 'text-xogun-accent' : 'text-xogun-text'}`}>
                          {v.emoji} {v.label}
                          {userEntry.visibility === v.id && <Check size={11} className="ml-auto" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {userEntry && (
                <button onClick={() => selectStatus(null)}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left hover:bg-xogun-surface text-xogun-red transition-colors border-t border-xogun-border">
                  {tx("Quitar da colección")}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
