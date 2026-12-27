import { useState, useEffect } from 'react'
import { rememberRecentGame } from '../../lib/recentGames'
import { sizeLabel, sleeveName, sleeveLabel } from '../../lib/sleeves'
import { Link, useNavigate } from 'react-router-dom'
import { X, ChevronLeft, ChevronRight, Users, Clock, Star, Edit2, Gauge, Baby, ThumbsUp, Globe, Link as LinkIcon, Palette, Trophy, CalendarDays, Timer, Medal, Repeat } from 'lucide-react'
import { useCatalogMeta } from '../../hooks/useCatalogMeta'
import { useFullGame } from '../../hooks/useGames'
import { useGameRating } from '../../hooks/useGameRating'
import { useGameOwners } from '../../hooks/useGameOwners'
import { useGameStats } from '../../hooks/useGameStats'
import LastTimePlayed, { findMyLastPlay } from '../matches/LastTimePlayed'
import QuickLogMatch from '../matches/QuickLogMatch'
import WhoCanExplain from './WhoCanExplain'
import { hasExplainer } from './explainer'
import { hasVideo } from '../../lib/missingGuides'
import HouseRules from './HouseRules'
import RuleQuestions from './RuleQuestions'
import { useCollection, COLLECTION_STATUSES } from '../../hooks/useCollection'
import WishDetails from './WishDetails'
import GameLocation from './GameLocation'
import CopyNote, { copyNoteOf } from './CopyNote'
import TryBeforeBuy from './TryBeforeBuy'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { UserAvatar } from '../../hooks/useAvatars'
import ImagePreview from '../shared/ImagePreview'
import CoverUploadButton from '../shared/CoverUploadButton'
import { confirmDialog } from '../shared/ConfirmHost'
import { supabase } from '../../lib/supabase'
import QuickGuide from './QuickGuide'
import GameBarcodes from './GameBarcodes'
import PendingSuggestions from './PendingSuggestions'
import GameRecommendations from './GameRecommendations'
import ExpansionLink, { ExpansionOfChip, GameExpansions } from './ExpansionLink'
import LoanHistory, { loanAge } from './LoanHistory'
import PlayWishButton from './PlayWishButton'
import BorrowGame from './BorrowGame'
import { useLoanHistory, daysSince, LONG_LOAN_DAYS } from '../../hooks/useLoanHistory'
import useEscapeKey from '../../hooks/useEscapeKey'
import { MatchPhotoStrip } from '../matches/MatchPhoto'
import { ExpansionUsage } from '../matches/MatchExpansions'
import PlayerCountStats from '../matches/PlayerCountStats'
import { tx, locale } from '../../i18n'

const LANGUAGE_LABELS = { gl: tx("Galego"), es: tx("Castelán"), en: tx("Inglés"), pt: tx("Portugués"), fr: tx("Francés") }
const TABS = [
  { id: 'play',    label: tx("Xogar") },
  { id: 'ratings', label: tx("Notas") },
  { id: 'matches', label: tx("Partidas") },
  { id: 'info',    label: tx("Info") },
]

function playersText(g) {
  if (!g.min_players && !g.max_players) return null
  return g.min_players === g.max_players || !g.max_players ? `${g.min_players}` : `${g.min_players || 1}–${g.max_players}`
}
function durationText(g) {
  if (!g.min_duration && !g.max_duration) return null
  return g.max_duration && g.max_duration !== g.min_duration ? `${g.min_duration || '?'}–${g.max_duration}′` : `${g.min_duration || g.max_duration}′`
}
function shortDate(d) { return d ? new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) : '—' }

function Fact({ icon: Icon, label, value, accent }) {
  if (!value) return null
  return (
    <div className="rounded-xl bg-xogun-surface border border-xogun-border px-2 py-2.5 text-center">
      <Icon size={16} className={`mx-auto mb-1 ${accent ? 'text-xogun-accent' : 'text-xogun-muted'}`} />
      <p className={`font-display text-base leading-none ${accent ? 'text-xogun-accent' : 'text-xogun-text'}`}>{value}</p>
      <p className="text-[10px] text-xogun-muted mt-1">{label}</p>
    </div>
  )
}

// Envoltorio: permite abrir un xogo recomendado dentro da mesma ficha;
// «Volver» regresa ao anterior e, no primeiro, pecha.
export default function GameDetail({ game, onClose, ...rest }) {
  const [trail, setTrail] = useState([])
  if (!game) return null
  const shown = trail[trail.length - 1] || game
  return (
    <GameDetailView key={shown.id} {...rest} game={shown}
      onClose={trail.length ? () => setTrail(t => t.slice(0, -1)) : onClose}
      onOpenGame={g => setTrail(t => [...t, g])} />
  )
}

function GameDetailView({ game: listGame, onClose, onEdit, canEdit, onOpenGame }) {
  // Plan 14.2: as listas traen o xogo sen descrición nin explicacións; complétase aquí
  const { game, loading: loadingFull } = useFullGame(listGame)
  const { categories, mechanics } = useCatalogMeta()
  const { user, profile } = useAuth()
  const toast = useToast()
  const isAdmin = !!profile?.is_admin
  const { avg, count, mine, ratings, rate, clear } = useGameRating(game?.id, user?.id)
  const { collection, getEntry, hasGame, addToCollection, removeFromCollection, lendGame, updateEntry, incrementPlayed, decrementPlayed } = useCollection(user?.id)
  const { owners } = useGameOwners(game?.id)
  const { stats } = useGameStats(game?.id)
  const navigate = useNavigate()
  const { loans } = useLoanHistory(user?.id, game?.id)
  const [tab, setTab] = useState('play')
  const [hoverRating, setHoverRating] = useState(0)
  const [cover, setCover] = useState(game?.images?.[0] || null)
  const [lendName, setLendName] = useState('')
  const [busy, setBusy] = useState(false)
  const [, setTick] = useState(0)

  // Bloquear o scroll do fondo e pechar con Escape (só a xanela de máis arriba:
  // coa explicación ou unha confirmación abertas, Escape pecha só esa)
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])
  useEscapeKey(() => onClose?.())
  // Plan 47.2: lembrar a ficha para os atallos «Vistos hai pouco»
  useEffect(() => { rememberRecentGame(listGame) }, [listGame?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!game) return null

  const entry = hasGame(game.id) ? getEntry(game.id) : null
  const myRating = mine?.rating || 0
  const others = ratings.filter(r => r.user_id !== user?.id)
  const ownersOthers = owners.filter(o => o.profiles?.id !== user?.id && o.status === 'owned')
  const wishersOthers = owners.filter(o => o.profiles?.id !== user?.id && o.status === 'wishlist')
  const gameCategories = (game.category_ids || []).map(id => categories.find(c => c.id === id)).filter(Boolean)
  const gameMechanics = (game.mechanic_ids || []).map(id => mechanics.find(m => m.id === id)).filter(Boolean)
  const edit = canEdit && onEdit && !loadingFull ? () => onEdit(game) : null

  async function setStatus(status) {
    if (!user) return toast.info(tx("Inicia sesión para engadilo á túa colección"))
    if (entry?.status === status) return
    setBusy(true)
    const { error } = await addToCollection(game.id, status, entry?.visibility || profile?.collection_visibility)
    setBusy(false)
    if (error) toast.error(tx("Non se puido gardar"))
  }

  async function removeEntry() {
    if (!(await confirmDialog(tx("Quitar «{0}» da túa colección?", game.name), { confirmLabel: tx("Quitar"), danger: true }))) return
    const { error } = await removeFromCollection(game.id)
    if (error) toast.error(tx("Non se puido quitar"))
  }

  async function setRating(value) {
    if (!user) return toast.info(tx("Inicia sesión para valorar"))
    const { error } = value === myRating ? await clear() : await rate(value)
    if (error) toast.error(tx("Non se puido gardar a nota"))
  }

  async function saveCover(url) {
    const images = [url, ...(game.images || []).filter(u => u !== url)]
    const { error } = await supabase.from('games').update({ images }).eq('id', game.id)
    if (error) return toast.error(tx("Non se puido gardar a foto"))
    game.images = images
    setCover(url)
  }

  async function lend(e) {
    e.preventDefault()
    if (!lendName.trim()) return
    const { error } = await lendGame(game.id, lendName)
    if (error) toast.error(tx("Non se puido gardar o préstamo"))
    else { toast.success(tx("Prestado a {0}", lendName.trim())); setLendName('') }
  }

  // ── Columna da esquerda: portada, datos e a miña copia ──
  // No móbil: miniatura + título + datos en etiquetas (sen ocos); no ordenador, portada grande.
  const facts = [
    { icon: Users, value: playersText(game), title: tx("Xogadores") },
    { icon: Clock, value: durationText(game), title: tx("Duración") },
    { icon: Star, value: avg ? `${avg.toFixed(1)}${count ? ` (${count})` : ''}` : null, title: tx("Media Xōgun"), accent: true },
    { icon: Baby, value: game.age ? `${game.age}+` : null, title: tx("Idade") },
    { icon: Gauge, value: game.complexity ? `${Number(game.complexity).toFixed(1)}/5` : null, title: tx("Complexidade") },
    { icon: ThumbsUp, value: game.recommended_players ? game.recommended_players.replace(/^mellor con /, 'ideal ') : null, title: tx("Mellor número") },
  ].filter(f => f.value)
  const chips = (
    <div className="flex flex-wrap gap-1.5">
      {facts.map(f => (
        <span key={f.title} title={f.title}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs ${f.accent ? 'border-xogun-accent/40 text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-text bg-xogun-surface'}`}>
          <f.icon size={12} className={f.accent ? '' : 'text-xogun-muted'} />{f.value}
        </span>
      ))}
    </div>
  )

  const aside = (
    <div className="space-y-4">
      <div className="flex gap-3 md:block pt-3 md:pt-0">
        <div className="relative w-28 h-28 flex-shrink-0 rounded-xl md:w-full md:h-auto md:aspect-square md:rounded-2xl overflow-hidden bg-xogun-surface">
          {cover
            ? <ImagePreview src={cover} alt={game.name} fill fallbackIcon="🎲" />
            : <div className="w-full h-full flex items-center justify-center text-4xl md:text-6xl">🎲</div>}
          {isAdmin && (
            <div className="absolute top-1.5 right-1.5 md:top-3 md:right-3">
              <CoverUploadButton gameKey={game.bgg_id || game.id} onUploaded={saveCover} label=""
                className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-black/60 text-white flex items-center justify-center" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 md:hidden">
          <h2 className="font-display text-xl leading-tight text-xogun-text">{game.name}</h2>
          {(game.year_published || game.designer) && (
            <p className="text-[11px] text-xogun-muted mt-0.5 line-clamp-1">{[game.year_published, game.designer].filter(Boolean).join(' · ')}</p>
          )}
          <div className="mt-2">{chips}</div>
        </div>
      </div>
      <div className="hidden md:block">{chips}</div>

      {/* Plan 44.1: suxestións pendentes desta ficha (admin: revisalas aquí) */}
      {user && (
        <PendingSuggestions game={game} userId={user.id} isAdmin={isAdmin} toast={toast}
          onApplied={(field, value) => {
            game[field] = value
            if (field === 'images') setCover(value?.[0] || null)
            setTick(t => t + 1)
          }} />
      )}

      {/* A miña colección */}
      {user && (
        <div className="space-y-2">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-xogun-surface border border-xogun-border">
            {COLLECTION_STATUSES.map(s => (
              <button key={s.id} onClick={() => setStatus(s.id)} disabled={busy}
                className={`rounded-lg py-1.5 text-center transition-colors flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${entry?.status === s.id ? 'bg-xogun-accent/20 text-xogun-text' : 'text-xogun-muted hover:text-xogun-text'}`}>
                <span className="text-base leading-none">{s.emoji}</span>
                <span className="text-[11px] leading-none">{s.label}</span>
              </button>
            ))}
          </div>
          {entry && (
            <div className="flex items-center justify-between text-xs text-xogun-muted">
              <span className="flex items-center gap-2">
                <Repeat size={12} /> {tx("Xogado")}
                <button onClick={() => decrementPlayed(game.id)} disabled={!entry.times_played} className="w-7 h-7 rounded-full border border-xogun-border disabled:opacity-30" aria-label={tx("Unha vez menos")}>−</button>
                <b className="text-xogun-text w-4 text-center">{entry.times_played || 0}</b>
                <button onClick={() => incrementPlayed(game.id)} className="w-7 h-7 rounded-full border border-xogun-border" aria-label={tx("Unha vez máis")}>+</button>
              </span>
              <button onClick={removeEntry} className="hover:text-xogun-red">{tx("Quitar")}</button>
            </div>
          )}
          {entry?.status === 'owned' && (
            entry.loaned_to ? (
              <div className="rounded-xl bg-xogun-surface border border-xogun-border px-3 py-2 flex items-center gap-2 text-sm">
                <span aria-hidden="true">📦</span>
                <span className="flex-1">{tx("Prestado a")} <b>{entry.loaned_to}</b>{' '}
                  <span className={`text-xs ${daysSince(entry.loaned_at) > LONG_LOAN_DAYS ? 'text-xogun-red' : 'text-xogun-muted'}`} title={shortDate(entry.loaned_at)}>· {loanAge(entry.loaned_at)}</span></span>
                <button className="btn-ghost text-xs" onClick={async () => {
                  const { error } = await lendGame(game.id, null)
                  if (error) return
                  toast.success(tx("Devolto"))
                  // Plan 30.2: lembrar revisar a copia se hai algo apuntado
                  const note = copyNoteOf(entry)
                  if (note) toast.info(tx("Revisa que volve igual: {0}", note), 7000)
                }}>{tx("Devolto")}</button>
              </div>
            ) : (
              <form onSubmit={lend} className="flex gap-2">
                <input className="input flex-1 text-sm" placeholder={tx("📦 Prestalo a…")} maxLength={60} value={lendName} onChange={e => setLendName(e.target.value)}
                  list={loans.length ? 'xogun-loan-names' : undefined} aria-label={tx("Prestalo a…")} />
                {loans.length > 0 && (
                  <datalist id="xogun-loan-names">
                    {[...new Set(loans.map(l => l.loaned_to))].map(n => <option key={n} value={n} />)}
                  </datalist>
                )}
                {lendName.trim() && <button className="btn-secondary text-xs">{tx("Prestar")}</button>}
              </form>
            )
          )}
          {['owned', 'favorite'].includes(entry?.status) && (
            <GameLocation entry={entry} collection={collection} onSave={async updates => {
              const { error } = await updateEntry(game.id, updates)
              if (error) toast.error(tx("Non se puido gardar"))
            }} />
          )}
          {['owned', 'favorite'].includes(entry?.status) && (
            <CopyNote entry={entry} onSave={async updates => {
              const { error } = await updateEntry(game.id, updates)
              if (error) toast.error(tx("Non se puido gardar"))
            }} />
          )}
          {entry?.status === 'wishlist' && (
            <WishDetails entry={entry} onSave={async updates => {
              const { error } = await updateEntry(game.id, updates)
              if (error) toast.error(tx("Non se puido gardar"))
            }} />
          )}
          {entry && <LoanHistory loans={loans} />}
          <PlayWishButton game={game} userId={user.id} />
        </div>
      )}

      {ownersOthers.length > 0 && (
        <div>
          <p className="text-[11px] text-xogun-muted mb-1.5">{tx("Téñeno tamén")}</p>
          <div className="flex flex-wrap gap-1.5">
            {ownersOthers.map(o => (
              <Link key={o.profiles.id} to={`/coleccion/${o.profiles.id}`} onClick={onClose}
                className="flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-xogun-surface border border-xogun-border text-xs hover:border-xogun-accent">
                <UserAvatar profile={o.profiles} size={20} /> {o.profiles.display_name || tx("Usuario")}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Plan 20.1: pedir prestado a quen o ten (se ti non o tes) */}
      {/* Plan 24.2: «Próbao antes de mercalo» (en «Quero ter» e alguén o ten) */}
      {user && entry?.status === 'wishlist' && (
        <TryBeforeBuy game={game} userId={user.id} canBorrow
          ownerNames={ownersOthers.map(o => o.profiles.display_name || tx("Usuario"))} />
      )}

      {user && !['owned', 'favorite'].includes(entry?.status) && (
        <div id="borrow-game" className="scroll-mt-20">
          <BorrowGame game={game} owners={ownersOthers} userId={user.id} myName={profile?.display_name} />
        </div>
      )}

      {/* Plan 19.1: quen máis o quere mercar (para non repetir compras) */}
      {wishersOthers.length > 0 && (
        <div>
          <p className="text-[11px] text-xogun-muted mb-1.5">⭐ {tx("Queren telo tamén")}</p>
          <div className="flex flex-wrap gap-1.5">
            {wishersOthers.map(o => (
              <Link key={o.profiles.id} to={`/coleccion/${o.profiles.id}`} onClick={onClose}
                className="flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-xogun-surface border border-xogun-border text-xs hover:border-xogun-accent">
                <UserAvatar profile={o.profiles} size={20} /> {o.profiles.display_name || tx("Usuario")}
              </Link>
            ))}
          </div>
        </div>
      )}

    </div>
  )

  // ── Pestanas ──
  const tabPlay = (
    <>
      {game.base_game_id && <div className="mb-3"><ExpansionOfChip game={game} onOpenGame={onOpenGame} /></div>}
      {!game.base_game_id && user && (
        <GameExpansions game={game} onOpenGame={onOpenGame}
          isMine={id => hasGame(id) && ['owned', 'favorite'].includes(getEntry(id)?.status)} />
      )}
      {user && stats?.plays && (
        <LastTimePlayed plays={stats.plays} userId={user.id} myName={profile?.display_name} gameId={game.id} onClose={onClose} />
      )}
      {/* Plan 52.1: apuntar unha partida xa rematada sen pasar polo Marcador */}
      {user && (
        <QuickLogMatch game={game} userId={user.id} onClose={onClose}
          myName={profile?.display_name || profile?.email?.replace('@xogun.app', '')}
          avgDuration={stats?.avgDuration} />
      )}
      {user && (
        <WhoCanExplain gameId={game.id} userId={user.id} onClose={onClose}
          game={game} myName={profile?.display_name || profile?.email?.replace('@xogun.app', '')}
          missingGuide={!loadingFull && !hasExplainer(game) && !hasVideo(game)}
          ownerIds={new Set(owners.filter(o => ['owned', 'favorite'].includes(o.status)).map(o => o.profiles.id))}
          iPlayed={(entry?.times_played > 0) || !!findMyLastPlay(stats?.plays, user.id, profile?.display_name)} />
      )}
      {user && <HouseRules gameId={game.id} userId={user.id} />}
      {user && <RuleQuestions gameId={game.id} userId={user.id} />}
      {loadingFull
        ? <div className="flex items-center justify-center py-8" role="status" aria-live="polite">
            <span className="w-5 h-5 rounded-full border-2 border-xogun-border border-t-xogun-accent animate-spin" aria-hidden="true" />
            <span className="sr-only">{tx("Cargando…")}</span>
          </div>
        : <QuickGuide game={game} onEdit={edit} />}
      <GameRecommendations game={game} onOpen={onOpenGame}
        isMine={id => hasGame(id) && getEntry(id)?.status === 'owned'} />
    </>
  )

  const tabRatings = (
    <div className="space-y-4">
      <div className="card text-center space-y-3">
        <div>
          <p className="font-display text-4xl text-xogun-accent">{avg ? avg.toFixed(1) : '—'}</p>
          <p className="text-xs text-xogun-muted">{tx("Media Xōgun ·")} {count} nota{count !== 1 ? 's' : ''}</p>
        </div>
        {user && (
          <div>
            <p className="text-xs text-xogun-muted mb-2">{myRating ? tx("A túa nota: {0}/10 (toca a mesma estrela para quitala)", myRating) : tx("Dálle a túa nota, aínda que non o teñas")}</p>
            <div className="flex justify-center gap-0.5" onMouseLeave={() => setHoverRating(0)}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map(v => (
                <button key={v} onClick={() => setRating(v)} onMouseEnter={() => setHoverRating(v)} aria-label={`${v} de 10`}
                  className="p-0.5 transition-transform hover:scale-110">
                  <Star size={24} className={(hoverRating || myRating) >= v ? 'text-xogun-accent' : 'text-xogun-border'}
                    fill={(hoverRating || myRating) >= v ? 'currentColor' : 'none'} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {others.length > 0 && (
        <div className="space-y-1.5">
          {others.map(r => (
            <div key={r.user_id} className="flex items-center gap-3 px-1">
              <UserAvatar profile={r.profiles} size={28} />
              <span className="text-sm flex-1 truncate">{r.profiles?.display_name || r.profiles?.email?.replace('@xogun.app', '') || tx("Usuario")}</span>
              <div className="w-24 h-1.5 rounded-full bg-xogun-surface overflow-hidden"><div className="h-full bg-xogun-accent" style={{ width: `${r.rating * 10}%` }} /></div>
              <span className="font-display text-xogun-accent w-6 text-right">{r.rating}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )

  const maxWins = Math.max(1, ...(stats?.ranking || []).map(r => r.wins))
  const tabMatches = !stats ? <p className="text-xogun-muted text-sm">{tx("Cargando…")}</p> : stats.total === 0 ? (
    <div className="card text-center py-6 space-y-2">
      <Trophy size={20} className="mx-auto text-xogun-muted" />
      <p className="text-sm text-xogun-muted">{tx("Aínda non hai partidas rexistradas deste xogo.")}</p>
      <Link to="/ferramentas" onClick={onClose} className="btn-secondary text-xs inline-block">{tx("Xogar co marcador")}</Link>
    </div>
  ) : (
    <div className="space-y-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(105px,1fr))] gap-2">
        <Fact icon={Trophy} label={tx("partidas")} value={stats.total} accent />
        <Fact icon={CalendarDays} label={tx("última")} value={new Date(stats.last).toLocaleDateString(locale, { day: 'numeric', month: 'short' })} />
        <Fact icon={Timer} label={tx("duración media")} value={stats.avgDuration ? `${stats.avgDuration}′` : null} />
        <Fact icon={Medal} label={stats.record ? tx("récord · {0}", stats.record.name) : tx("récord")} value={stats.record?.points ?? null} />
      </div>
      <MatchPhotoStrip photos={stats.photos} gameName={game.name} formatDate={shortDate}
        onOpenMatch={id => { onClose?.(); navigate(`/partidas?xogo=${game.id}&partida=${id}`) }} />
      <PlayerCountStats game={game} byPlayers={stats.byPlayers} />
      <ExpansionUsage usage={stats.expansions} baseOnly={stats.baseOnly} baseName={game.name} formatDate={shortDate} />
      {stats.ranking.length > 0 && (
        <div className="space-y-2">
          <p className="label mb-0">{tx("Quen gaña máis")}</p>
          {stats.ranking.slice(0, 8).map((r, i) => (
            <div key={r.name} className="flex items-center gap-3">
              <span className="w-5 text-xs text-xogun-muted text-right">{i + 1}</span>
              <span className="text-sm w-24 truncate">{r.name}</span>
              <div className="flex-1 h-2 rounded-full bg-xogun-surface overflow-hidden"><div className="h-full bg-xogun-accent" style={{ width: `${(r.wins / maxWins) * 100}%` }} /></div>
              <span className="text-xs text-xogun-muted w-20 text-right">{r.wins}/{r.played} · {r.rate}%</span>
            </div>
          ))}
        </div>
      )}
      <div className="space-y-1">
        <p className="label mb-0">{tx("Últimas partidas")}</p>
        {stats.recent.map(m => (
          <Link key={m.id} to={`/partidas?xogo=${game.id}&partida=${m.id}`} onClick={onClose}
            className="flex items-center justify-between gap-2 text-sm py-2 border-b border-xogun-border last:border-0 hover:text-xogun-accent">
            <span className="text-xogun-muted">{shortDate(m.date)}</span>
            <span className="flex items-center gap-1 min-w-0"><span className="truncate">🏆 {m.winners.join(', ') || '—'}</span> <span className="text-xogun-muted text-xs flex-shrink-0">· {tx("{0} xog.", m.players)}</span><ChevronRight size={14} className="text-xogun-muted flex-shrink-0" /></span>
          </Link>
        ))}
        <Link to={`/partidas?xogo=${game.id}`} onClick={onClose} className="btn-secondary text-xs inline-flex items-center gap-1 mt-2">
          {tx("Ver todas en Partidas")} <ChevronRight size={13} />
        </Link>
      </div>
    </div>
  )

  const tabInfo = (
    <div className="space-y-4">
      {game.description && <p className="text-sm leading-relaxed text-xogun-text whitespace-pre-line">{game.description}</p>}
      {(gameCategories.length > 0 || gameMechanics.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {gameCategories.map(c => <span key={c.id} className="badge border-xogun-border text-xogun-muted">{c.emoji} {c.name}</span>)}
          {gameMechanics.map(m => <span key={m.id} className="badge border-xogun-accent/30 text-xogun-accent">{m.name}</span>)}
        </div>
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        {game.designer && <><dt className="text-xogun-muted">{tx("Deseño")}</dt><dd>{game.designer}</dd></>}
        {game.artists && <><dt className="text-xogun-muted flex items-center gap-1"><Palette size={12} /> {tx("Ilustración")}</dt><dd>{game.artists}</dd></>}
        {game.publisher && <><dt className="text-xogun-muted">{tx("Editorial")}</dt><dd>{game.publisher}</dd></>}
        {game.year_published && <><dt className="text-xogun-muted">{tx("Ano")}</dt><dd>{game.year_published}</dd></>}
        {game.recommended_players && <><dt className="text-xogun-muted">{tx("Xogadores")}</dt><dd>{game.recommended_players}</dd></>}
        {game.sleeves?.length > 0 && <><dt className="text-xogun-muted">{tx("Fundas")}</dt><dd className="space-y-0.5">
          {game.sleeves.map((s, i) => (
            <p key={i}>{s.count} × {sizeLabel(s)}{sleeveName(s.w, s.h) ? <span className="text-xogun-muted"> · {sleeveName(s.w, s.h)}</span> : null}{s.label ? <span className="text-xogun-muted"> — {sleeveLabel(s)}</span> : null}</p>
          ))}
        </dd></>}
        {game.languages?.length > 0 && <><dt className="text-xogun-muted flex items-center gap-1"><Globe size={12} /> {tx("Idiomas")}</dt><dd>{game.languages.map(l => LANGUAGE_LABELS[l] || l).join(', ')}</dd></>}
      </dl>
      <ExpansionLink game={game} user={user} isAdmin={isAdmin} toast={toast} onOpenGame={onOpenGame} />
      <GameBarcodes game={game} user={user} isAdmin={isAdmin} toast={toast} />
      {game.bgg_id && (
        <a href={`https://boardgamegeek.com/boardgame/${game.bgg_id}`} target="_blank" rel="noopener noreferrer"
          className="text-xogun-accent text-xs inline-flex items-center gap-1 hover:underline">
          <LinkIcon size={12} /> {tx("Ver en BoardGameGeek")}
        </a>
      )}
      {edit && <button onClick={edit} className="btn-secondary text-xs flex items-center gap-1.5"><Edit2 size={13} /> {tx("Editar ficha")}</button>}
    </div>
  )

  const content = { play: tabPlay, ratings: tabRatings, matches: tabMatches, info: tabInfo }[tab]

  return (
    <div className="fixed inset-0 z-50 md:bg-black/70 md:backdrop-blur-sm md:flex md:items-center md:justify-center md:p-6" onClick={onClose}>
      <div onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={game.name}
        className="h-full w-full md:h-auto md:max-h-[92vh] md:max-w-5xl md:rounded-2xl bg-xogun-bg md:border md:border-xogun-border overflow-y-auto overscroll-contain">

        {/* Barra superior */}
        <div className="sticky top-0 z-20 bg-xogun-bg/95 backdrop-blur border-b border-xogun-border flex items-center gap-2 px-2 md:px-4 h-14">
          <button onClick={onClose} className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-xogun-surface" aria-label={tx("Volver")}>
            <ChevronLeft size={22} className="md:hidden" /><X size={20} className="hidden md:block" />
          </button>
          <p className="font-display text-base truncate flex-1 md:text-lg">{game.name}</p>
          {edit && <button onClick={edit} className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-xogun-surface" aria-label={tx("Editar")}><Edit2 size={17} /></button>}
          {isAdmin && !cover && <CoverUploadButton gameKey={game.bgg_id || game.id} onUploaded={saveCover} label="" className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-xogun-surface" />}
        </div>

        <div className="px-4 pb-10 md:p-6 md:grid md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[340px_minmax(0,1fr)] md:gap-8">
          <aside className="md:sticky md:top-20 md:self-start">
            <div className="hidden md:block mb-3">
              <h2 className="font-display text-2xl text-xogun-accent leading-tight">{game.name}</h2>
              {game.year_published && <p className="text-xs text-xogun-muted">{game.year_published}{game.designer ? ` · ${game.designer}` : ''}</p>}
            </div>
            {aside}
          </aside>

          <section className="mt-4 md:mt-0 min-w-0">
            <div className="sticky top-14 z-10 bg-xogun-bg -mx-4 px-4 md:mx-0 md:px-0 pb-3 pt-1">
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-xogun-surface border border-xogun-border">
                {TABS.map(t => (
                  <button key={t.id} onClick={() => setTab(t.id)}
                    className={`py-2 rounded-lg text-sm transition-colors ${tab === t.id ? 'bg-xogun-accent text-xogun-bg font-medium' : 'text-xogun-muted'}`}>
                    {t.label}{t.id === 'matches' && stats?.total ? ` · ${stats.total}` : ''}
                  </button>
                ))}
              </div>
            </div>
            {content}
          </section>
        </div>
      </div>
    </div>
  )
}
