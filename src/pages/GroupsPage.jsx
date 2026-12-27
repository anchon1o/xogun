import { useState, useMemo, useEffect } from 'react'
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom'
import { Plus, LogIn, Copy, Share2, Users, ChevronLeft, RefreshCw, LogOut, Shield, X, Sparkles, Library } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useGroups, useSharedLibrary, displayName } from '../hooks/useGroups'
import { useCollection } from '../hooks/useCollection'
import AlsoHaveButton from '../components/shared/AlsoHaveButton'
import QuickBorrowButton from '../components/collection/QuickBorrowButton'
import { useLoanRequests } from '../hooks/useLoanRequests'
import { useRatingStats } from '../hooks/useGameRating'
import { UserAvatar } from '../hooks/useAvatars'
import { confirmDialog } from '../components/shared/ConfirmHost'
import ImagePreview from '../components/shared/ImagePreview'
import GameDetail from '../components/collection/GameDetail'
import GroupProposals from '../components/groups/GroupProposals'
import GroupTopRated from '../components/groups/GroupTopRated'
import GroupSessionHistory from '../components/groups/GroupSessionHistory'
import GroupUnplayed from '../components/groups/GroupUnplayed'
import GroupYear from '../components/groups/GroupYear'
import GroupChallenge from '../components/groups/GroupChallenge'
import GroupAvailability from '../components/groups/GroupAvailability'
import { tx } from '../i18n'
import { shareOrCopy, canNativeShare } from '../lib/share'
import SearchInput from '../components/shared/SearchInput'

const EMOJIS = ['🎲', '♟️', '🃏', '🐉', '🍻', '🏡', '🎉', '🧩', '⚔️', '🌊']

function inviteText(g) {
  return tx("Únete ao grupo «{0}» en Xōgun: entra en {1}/grupos e pon o código {2}", g.name, window.location.origin, g.code)
}

async function copy(text, toast, ok = tx("Copiado"), title) {
  const r = await shareOrCopy(text, { title })
  if (r === 'copied') toast.success(ok)
  else if (r === 'failed') toast.error(tx("Non se puido copiar"))
}

// ── Lista de grupos + crear / entrar ──────────────────────────────────────────
function GroupList({ groups, loading, onCreate, onJoin }) {
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🎲')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="section-title flex items-center gap-2"><Users size={20} /> {tx("Grupos")}</h1>
        <p className="section-subtitle">{tx("Xuntádevos cos colegas para ver o que tedes entre todos e decidir a que xogar.")}</p>
      </div>

      {loading ? <p className="text-xogun-muted text-sm">{tx("Cargando…")}</p> : groups.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-3">
          {groups.map(g => (
            <Link key={g.id} to={`/grupos/${g.id}`} className="card-hover flex items-center gap-3">
              <span className="text-3xl" aria-hidden="true">{g.emoji || '🎲'}</span>
              <div className="flex-1 min-w-0">
                <p className="font-display text-lg truncate">{g.name}</p>
                <p className="text-xogun-muted text-xs">{g.members.length === 1 ? tx("1 persoa") : tx("{0} persoas", g.members.length)}</p>
              </div>
              <div className="flex -space-x-2">
                {g.members.slice(0, 4).map(m => <UserAvatar key={m.id} profile={m} size={28} className="ring-2 ring-xogun-card rounded-full" />)}
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <form className="card space-y-3" onSubmit={async e => {
          e.preventDefault(); if (!code.trim()) return
          setBusy(true); const ok = await onJoin(code.trim()); setBusy(false); if (ok) setCode('')
        }}>
          <p className="font-medium flex items-center gap-2"><LogIn size={16} className="text-xogun-accent" /> {tx("Entrar cun código")}</p>
          <p className="text-xogun-muted text-xs">{tx("Pídello a alguén do grupo. Son 6 letras.")}</p>
          <div className="flex gap-2">
            <input className="input flex-1 uppercase tracking-[0.3em] font-mono text-center text-lg"
              value={code} onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} placeholder="ABC234"
              autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go"
              aria-label={tx("Código do grupo")} />
            <button className="btn-primary" disabled={busy || code.trim().length < 6}>{tx("Entrar")}</button>
          </div>
        </form>

        <form className="card space-y-3" onSubmit={async e => {
          e.preventDefault(); if (name.trim().length < 2) return
          setBusy(true); await onCreate(name.trim(), emoji); setBusy(false); setName('')
        }}>
          <p className="font-medium flex items-center gap-2"><Plus size={16} className="text-xogun-accent" /> {tx("Crear un grupo")}</p>
          <div className="flex flex-wrap gap-1">
            {EMOJIS.map(em => (
              <button type="button" key={em} onClick={() => setEmoji(em)} aria-pressed={emoji === em} aria-label={tx("Icona {0}", em)}
                className={`w-9 h-9 rounded-lg text-lg ${emoji === em ? 'bg-xogun-accent/20 ring-1 ring-xogun-accent' : 'hover:bg-xogun-surface'}`}>{em}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <input className="input flex-1" value={name} maxLength={50} onChange={e => setName(e.target.value)} placeholder={tx("Os do xoves, Casa rural…")}
              enterKeyHint="done" aria-label={tx("Nome do grupo")} />
            <button className="btn-secondary" disabled={busy || name.trim().length < 2}>{tx("Crear")}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// No móbil a ludoteca e a xente poden ser moi longas (Plan 14.5)
const LIBRARY_PAGE = 24
const SHOWN_MEMBERS = 6

// ── Detalle dun grupo ─────────────────────────────────────────────────────────
function GroupDetail({ group, userId, actions }) {
  const toast = useToast()
  const navigate = useNavigate()
  const ratingStats = useRatingStats()
  const { hasGame, getEntry, addToCollection } = useCollection(userId)
  const { profile } = useAuth()
  const memberIds = useMemo(() => group.members.map(m => m.id), [group.members])
  const { entries, loading } = useSharedLibrary(memberIds)
  const loan = useLoanRequests(userId)
  const [query, setQuery] = useState('')
  const [players, setPlayers] = useState('')
  const [onlyMissing, setOnlyMissing] = useState(false)
  const [onlyUnowned, setOnlyUnowned] = useState(false)
  const [tab, setTab] = useState('owned')
  const [detail, setDetail] = useState(null)
  const [params] = useSearchParams()
  const [libLimit, setLibLimit] = useState(LIBRARY_PAGE)
  const [allMembers, setAllMembers] = useState(false)
  useEffect(() => { setLibLimit(LIBRARY_PAGE) }, [tab, query, players, onlyMissing, onlyUnowned])

  const nameOf = id => displayName(group.members.find(m => m.id === id))

  // Quen do grupo ten cada xogo como «Teño» (para «Os que queremos»: non mercar o que xa hai)
  const ownersByGame = useMemo(() => {
    const map = {}
    for (const e of entries) if (e.status === 'owned') (map[e.games.id] ||= []).push(e.user_id)
    return map
  }, [entries])

  // Un xogo unha soa vez, con quen o ten / quen o quere
  const library = useMemo(() => {
    const map = {}
    for (const e of entries.filter(e => e.status === tab)) {
      const g = e.games
      if (!map[g.id]) map[g.id] = { game: g, people: [], loaned: [] }
      map[g.id].people.push(e.user_id)
      if (e.loaned_to) map[g.id].loaned.push(e.user_id)
    }
    const q = query.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    const n = Number(players) || 0
    return Object.values(map)
      .filter(it => !q || it.game.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q))
      .filter(it => !n || ((!it.game.min_players || it.game.min_players <= n) && (!it.game.max_players || it.game.max_players >= n)))
      .filter(it => !onlyMissing || !hasGame(it.game.id))
      .map(it => tab === 'wishlist' ? { ...it, owners: ownersByGame[it.game.id] || [] } : it)
      .filter(it => tab !== 'wishlist' || !onlyUnowned || !it.owners.length)
      .sort((a, b) => b.people.length - a.people.length
        || (tab === 'wishlist' ? (a.owners.length ? 1 : 0) - (b.owners.length ? 1 : 0) : 0)
        || a.game.name.localeCompare(b.game.name, 'gl'))
  }, [entries, tab, query, players, onlyMissing, onlyUnowned, hasGame, ownersByGame])

  // Resumo de «Os que queremos»: cantos xa os ten alguén e cantos quere máis dunha persoa
  const wishSummary = useMemo(() => {
    if (tab !== 'wishlist') return null
    const wanted = {}
    for (const e of entries) if (e.status === 'wishlist') (wanted[e.games.id] ||= new Set()).add(e.user_id)
    const ids = Object.keys(wanted)
    return {
      owned: ids.filter(id => ownersByGame[id]?.length).length,
      shared: ids.filter(id => wanted[id].size > 1).length,
    }
  }, [entries, tab, ownersByGame])

  const ownedCount = new Set(entries.filter(e => e.status === 'owned').map(e => e.games.id)).size
  const me = group.members.find(m => m.id === userId)

  return (
    <div className="space-y-6">
      <button onClick={() => navigate('/grupos')} className="btn-ghost text-xs flex items-center gap-1"><ChevronLeft size={14} /> {tx("Grupos")}</button>

      <div className="flex items-start gap-4 flex-wrap">
        <span className="text-5xl" aria-hidden="true">{group.emoji || '🎲'}</span>
        <div className="flex-1 min-w-[200px]">
          <h1 className="font-display text-3xl text-xogun-accent">{group.name}</h1>
          <p className="text-xogun-muted text-sm">{group.members.length === 1 ? tx("1 persoa") : tx("{0} persoas", group.members.length)} · {ownedCount === 1 ? tx("1 xogo entre todos") : tx("{0} xogos entre todos", ownedCount)}</p>
        </div>
        <Link to={`/que-xogamos?grupo=${group.id}`} className="btn-primary flex items-center gap-1.5"><Sparkles size={15} /> {tx("Que xogamos?")}</Link>
      </div>

      {/* Convidar */}
      <div className="card flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px]">
          <p className="text-xs text-xogun-muted">{tx("Código para entrar")}</p>
          <p className="font-mono text-2xl tracking-[0.3em] text-xogun-accent">{group.code}</p>
        </div>
        <button onClick={() => copy(inviteText(group), toast, tx("Convite copiado: pégao no grupo de WhatsApp"), group.name)} className="btn-secondary text-xs flex items-center gap-1.5">
          {canNativeShare()
            ? <><Share2 size={13} /> {tx("Compartir convite")}</>
            : <><Copy size={13} /> {tx("Copiar convite")}</>}
        </button>
        {group.isAdmin && (
          <button onClick={async () => {
            if (!(await confirmDialog(tx("Cambiar o código? O anterior deixará de valer."), { confirmLabel: tx("Cambiar") }))) return
            const { error } = await actions.regenerateCode(group.id)
            if (error) toast.error(error.message); else toast.success(tx("Código novo"))
          }} className="btn-ghost text-xs flex items-center gap-1.5"><RefreshCw size={13} /> {tx("Novo código")}</button>
        )}
      </div>

      {/* Plan 55.1: días que pode cada un */}
      <GroupAvailability group={group} userId={userId} focus={params.get('cando') === '1'} />

      {/* Propostas de «Que xogamos?» e votos */}
      <GroupProposals group={group} userId={userId} highlightId={params.get('proposta')} onOpenGame={setDetail} />

      {/* Plan 50.1: reto do mes */}
      <GroupChallenge group={group} />

      {/* Plan 49.2: o ano do grupo */}
      <GroupYear group={group} />

      {/* Plan 26.1: quedadas pasadas co seu resumo */}
      <GroupSessionHistory groupId={group.id} userId={userId} />

      {/* Membros */}
      <section className="space-y-2">
        <h2 className="font-display text-lg text-xogun-accent">{tx("Xente")} <span className="text-xs text-xogun-muted font-sans">({group.members.length})</span></h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {(allMembers ? group.members : group.members.slice(0, SHOWN_MEMBERS + (group.members.length === SHOWN_MEMBERS + 1 ? 1 : 0))).map(m => (
            <div key={m.id} className="card flex items-center gap-3 py-2.5">
              <UserAvatar profile={m} size={34} />
              <Link to={m.id === userId ? '/catalogo' : `/coleccion/${m.id}`} className="flex-1 min-w-0 hover:text-xogun-accent">
                <p className="text-sm font-medium truncate">{displayName(m)}{m.id === userId && tx(" (ti)")}</p>
                <p className="text-xogun-muted text-[11px] flex items-center gap-1">
                  {m.role === 'admin' && <><Shield size={10} /> {tx("admin ·")}</>} {tx("ver colección")}
                </p>
              </Link>
              {group.isAdmin && m.id !== userId && (
                <button aria-label={tx("Quitar a {0}", displayName(m))} className="btn-ghost p-2 hover:text-xogun-red" onClick={async () => {
                  if (!(await confirmDialog(tx("Quitar a {0} do grupo?", displayName(m)), { confirmLabel: tx("Quitar"), danger: true }))) return
                  const { error } = await actions.removeMember(group.id, m.id)
                  if (error) toast.error(error.message)
                }}><X size={14} /></button>
              )}
            </div>
          ))}
        </div>
        {group.members.length > SHOWN_MEMBERS + 1 && (
          <button type="button" onClick={() => setAllMembers(v => !v)} aria-expanded={allMembers} className="text-sm text-xogun-accent py-1">
            {allMembers ? tx("Ver menos") : tx("Ver todos ({0})", group.members.length)}
          </button>
        )}
      </section>

      {/* Plan 23.2: os mellor valorados polos do grupo */}
      <GroupTopRated memberIds={memberIds} nameOf={nameOf} ownersByGame={ownersByGame} onOpenGame={setDetail} />

      <GroupUnplayed members={group.members} entries={entries} nameOf={nameOf} onOpenGame={setDetail} />

      {/* Ludoteca do grupo */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="font-display text-lg text-xogun-accent flex items-center gap-2"><Library size={16} /> {tx("Ludoteca do grupo")}</h2>
          <div className="flex rounded-lg overflow-hidden border border-xogun-border text-xs">
            <button onClick={() => setTab('owned')} aria-pressed={tab === 'owned'} className={`px-3 py-1.5 ${tab === 'owned' ? 'bg-xogun-accent text-xogun-bg' : 'text-xogun-muted'}`}>{tx("Os que temos")}</button>
            <button onClick={() => setTab('wishlist')} aria-pressed={tab === 'wishlist'} className={`px-3 py-1.5 ${tab === 'wishlist' ? 'bg-xogun-accent text-xogun-bg' : 'text-xogun-muted'}`}>{tx("Os que queremos")}</button>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <SearchInput className="flex-1 min-w-[180px]" placeholder={tx("Buscar")} label={tx("Buscar na ludoteca")} value={query} onChange={setQuery} />
          <input className="input w-28" type="number" inputMode="numeric" min={1} placeholder={tx("Xogadores")} aria-label={tx("Xogadores")} value={players} onChange={e => setPlayers(e.target.value)} />
          <button onClick={() => setOnlyMissing(v => !v)} aria-pressed={onlyMissing}
            className={`px-3 rounded-lg border text-xs ${onlyMissing ? 'border-xogun-accent bg-xogun-accent/15' : 'border-xogun-border text-xogun-muted'}`}>
            {tx("Só os que eu non teño")}
          </button>
          {tab === 'wishlist' && (
            <button onClick={() => setOnlyUnowned(v => !v)} aria-pressed={onlyUnowned}
              className={`px-3 py-1.5 rounded-lg border text-xs ${onlyUnowned ? 'border-xogun-accent bg-xogun-accent/15' : 'border-xogun-border text-xogun-muted'}`}>
              {tx("Ninguén do grupo o ten")}
            </button>
          )}
        </div>
        {tab === 'wishlist' && (
          <p className="text-xs text-xogun-muted">
            {tx("Antes de mercar un xogo, mira se outra persoa do grupo xa o ten ou tamén o quere.")}
            {wishSummary && (wishSummary.owned > 0 || wishSummary.shared > 0) && (
              <span className="block mt-0.5 text-xogun-text">
                {[
                  wishSummary.owned > 0 && (wishSummary.owned === 1 ? tx("1 xa o ten alguén do grupo") : tx("{0} xa os ten alguén do grupo", wishSummary.owned)),
                  wishSummary.shared > 0 && (wishSummary.shared === 1 ? tx("1 quéreno varias persoas") : tx("{0} quéreno varias persoas", wishSummary.shared)),
                ].filter(Boolean).join(' · ')}
              </span>
            )}
          </p>
        )}

        {loading ? <p className="text-xogun-muted text-sm">{tx("Cargando…")}</p> : library.length === 0 ? (
          <p className="text-xogun-muted text-sm">{tx("Nada por aquí")}{query || players || onlyMissing ? tx(" con eses filtros") : ''}.</p>
        ) : (
          <>
          <p className="text-[11px] text-xogun-muted -mt-1">{library.length === 1 ? tx("1 xogo") : tx("{0} xogos", library.length)}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {library.slice(0, libLimit).map(it => {
              const r = ratingStats[it.game.id]
              return (
                <div key={it.game.id} className="relative flex">
                <button onClick={() => setDetail(it.game)} className="card-hover text-left p-2 flex flex-col w-full">
                  <div className="aspect-[4/3] rounded-md overflow-hidden bg-xogun-surface mb-2 relative">
                    <ImagePreview src={it.game.images?.[0]} alt={it.game.name} fill fallbackIcon="🎲" />
                    {r?.avg > 0 && <span className="absolute top-1 right-1 text-[10px] px-1.5 py-0.5 rounded bg-black/70 text-xogun-accent">★ {r.avg.toFixed(1)}</span>}
                  </div>
                  <p className="text-sm font-medium leading-tight line-clamp-2">{it.game.name}</p>
                  <p className="text-[11px] text-xogun-muted mt-auto pt-1 truncate">
                    {tab === 'wishlist' && <span aria-hidden="true">⭐ </span>}
                    {it.people.map(id => nameOf(id) + (it.loaned.includes(id) ? ' 📦' : '')).join(', ')}
                  </p>
                  {tab === 'wishlist' && it.people.length > 1 && (
                    <p className="text-[11px] text-xogun-text truncate">{tx("Quéreno {0} persoas", it.people.length)}</p>
                  )}
                  {tab === 'wishlist' && it.owners?.length > 0 && (
                    <p className="text-[11px] text-xogun-accent truncate">✓ {tx("Xa o ten: {0}", it.owners.map(nameOf).join(', '))}</p>
                  )}
                </button>
                {!it.people.includes(userId) && (
                  <AlsoHaveButton game={it.game} entry={getEntry(it.game.id)} addToCollection={addToCollection}
                    visibility={profile?.collection_visibility} toast={toast} className="top-3 left-3" />
                )}
                {tab === 'owned' && !it.people.includes(userId) && getEntry(it.game.id)?.status !== 'owned' && (
                  <QuickBorrowButton game={it.game} loan={loan} userId={userId} myName={profile?.display_name}
                    owners={it.people.map(id => ({ profiles: group.members.find(m => m.id === id), loaned_to: it.loaned.includes(id) ? '·' : null })).filter(o => o.profiles)}
                    className="top-[3.25rem] left-3" />
                )}
                </div>
              )
            })}
          </div>
          {library.length > libLimit && (
            <button type="button" onClick={() => setLibLimit(n => n + LIBRARY_PAGE * 2)}
              className="btn-secondary w-full text-sm">
              {tx("Ver máis ({0})", library.length - libLimit)}
            </button>
          )}
          </>
        )}
      </section>

      <div className="flex justify-end gap-2 pt-4 border-t border-xogun-border">
        {group.isAdmin && (
          <button className="btn-ghost text-xs hover:text-xogun-red" onClick={async () => {
            if (!(await confirmDialog(tx("Eliminar o grupo «{0}» para todos? As coleccións non se tocan.", group.name), { confirmLabel: tx("Eliminar"), danger: true }))) return
            const { error } = await actions.deleteGroup(group.id)
            if (error) toast.error(error.message); else navigate('/grupos')
          }}>{tx("Eliminar grupo")}</button>
        )}
        {me && (
          <button className="btn-secondary text-xs flex items-center gap-1.5" onClick={async () => {
            if (!(await confirmDialog(tx("Saír de «{0}»?", group.name), { confirmLabel: tx("Saír") }))) return
            const { error } = await actions.leaveGroup(group.id)
            if (error) toast.error(error.message); else navigate('/grupos')
          }}><LogOut size={13} /> {tx("Saír do grupo")}</button>
        )}
      </div>

      {detail && <GameDetail game={detail} onClose={() => setDetail(null)} canEdit={false} />}
    </div>
  )
}

export default function GroupsPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const g = useGroups(user?.id)

  async function onCreate(name, emoji) {
    const { data, error } = await g.createGroup(name, emoji)
    if (error) toast.error(error.message)
    else { toast.success(tx("Grupo creado. Código: {0}", data.code)); navigate(`/grupos/${data.id}`) }
  }
  async function onJoin(code) {
    const { data, error } = await g.joinGroup(code)
    if (error) { toast.error(/Non existe/.test(error.message) ? tx("Ese código non existe") : error.message); return false }
    toast.success(tx("Entraches en «{0}»", data.name)); navigate(`/grupos/${data.id}`); return true
  }

  if (id) {
    const group = g.groups.find(x => x.id === id)
    if (g.loading) return <p className="text-xogun-muted text-sm">{tx("Cargando…")}</p>
    if (!group) return <p className="text-xogun-muted text-sm">{tx("Non estás neste grupo.")} <Link className="underline" to="/grupos">{tx("Volver")}</Link></p>
    return <GroupDetail group={group} userId={user?.id} actions={g} />
  }
  return <GroupList groups={g.groups} loading={g.loading} onCreate={onCreate} onJoin={onJoin} />
}
