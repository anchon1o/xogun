import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, Library, Users, UsersRound, Swords, Compass, Clock } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { normalizeText } from '../../hooks/useGames'
import { useAuth } from '../../contexts/AuthContext'
import useEscapeKey from '../../hooks/useEscapeKey'
import SearchInput from '../shared/SearchInput'
import { gameLink, collectionLink } from '../../lib/links'
import { useRecentGames, clearRecentGames } from '../../lib/recentGames'
import { tx, locale } from '../../i18n'

/**
 * Plan 47.1 · Busca global (lupa da cabeceira): xogos do catálogo, persoas, os meus
 * grupos, as miñas partidas e páxinas da app nun só sitio. Os xogos, grupos e partidas
 * cárganse unha vez ao abrir (cache en memoria mentres a app está aberta) e fíltranse no
 * cliente sen acentos; as persoas búscanse na BD con pausa. Sen texto amósanse as
 * últimas fichas abertas (47.2) e atallos ás páxinas.
 */
const MAX_GAMES = 8
const MAX_OTHER = 5
const cache = { games: null, groups: null, matches: null, user: null }

function pages(isAdmin) {
  return [
    { to: '/catalogo?ver=coleccion', label: tx("A miña colección"), extra: 'coleccion' },
    { to: '/catalogo', label: tx("Catálogo de xogos"), extra: 'xogos catalogo' },
    { to: '/que-xogamos', label: tx("Que xogamos?"), extra: 'plan quedada' },
    { to: '/ferramentas', label: tx("Ferramentas"), extra: 'marcador temporizador dados turnos' },
    { to: '/partidas', label: tx("Partidas"), extra: 'clasificacion torneos historial' },
    { to: '/calendario', label: tx("Calendario"), extra: 'sesions quedadas' },
    { to: '/grupos', label: tx("Grupos"), extra: '' },
    { to: '/amigos', label: tx("Amigos"), extra: 'amizades' },
    { to: '/estatisticas', label: tx("Estatísticas"), extra: 'rivais numeros' },
    { to: '/fundas', label: tx("Fundas"), extra: 'sleeves' },
    { to: '/perfil', label: tx("O meu perfil"), extra: 'perfil conta avatar' },
    ...(isAdmin ? [{ to: '/admin', label: tx("Administración"), extra: 'admin usuarios' }] : []),
  ]
}

// Puntuación dun nome: empeza polo texto 0, unha palabra empeza 1, contén 2, non -1
function rank(name, q) {
  const n = normalizeText(name)
  if (!q || !n.includes(q)) return -1
  if (n.startsWith(q)) return 0
  if (n.split(/[\s:·\-–(]+/).some(w => w.startsWith(q))) return 1
  return 2
}

function matchDateOf(m) {
  return m.finished_at || m.started_at || m.created_at
}

async function loadAll(userId) {
  if (cache.user !== userId) Object.assign(cache, { games: null, groups: null, matches: null, user: userId })
  const jobs = []
  if (!cache.games) jobs.push(supabase.from('games')
    .select('id, name, images, min_players, max_players, min_duration, max_duration, base_game_id')
    .eq('approved', true).order('name')
    .then(({ data, error }) => { if (!error) cache.games = data || [] }))
  if (!cache.groups) jobs.push(supabase.from('groups').select('id, name, emoji, group_members(user_id)')
    .then(({ data, error }) => { if (!error) cache.groups = (data || []).filter(g => (g.group_members || []).some(m => m.user_id === userId)) }))
  if (!cache.matches) jobs.push((async () => {
    const { data: mine } = await supabase.from('match_players').select('match_id').eq('user_id', userId).limit(500)
    const ids = [...new Set((mine || []).map(r => r.match_id))]
    let q = supabase.from('matches')
      .select('id, game_id, game_name, status, started_at, finished_at, created_at, notes, games(name), match_players(guest_name, profiles(display_name))')
      .eq('status', 'finished').order('created_at', { ascending: false }).limit(400)
    q = ids.length ? q.or(`created_by.eq.${userId},id.in.(${ids.slice(0, 300).join(',')})`) : q.eq('created_by', userId)
    const { data, error } = await q
    if (!error) cache.matches = data || []
  })())
  await Promise.all(jobs)
}

export default function GlobalSearch({ onClose }) {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const recent = useRecentGames()
  const [text, setText] = useState('')
  const [ready, setReady] = useState(!!cache.games && cache.user === user?.id)
  const [people, setPeople] = useState({ q: '', list: [], loading: false })
  const reqRef = useRef(0)
  const q = normalizeText(text)

  useEscapeKey(onClose)

  useEffect(() => {
    if (!user) return
    let alive = true
    loadAll(user.id).finally(() => { if (alive) setReady(true) })
    return () => { alive = false }
  }, [user])

  // Persoas: na BD, con pausa e descartando respostas vellas
  useEffect(() => {
    const term = text.trim()
    if (term.length < 2 || !user) { setPeople({ q: '', list: [], loading: false }); return }
    setPeople(p => ({ ...p, loading: true }))
    const id = ++reqRef.current
    const t = setTimeout(async () => {
      const { data } = await supabase.from('profiles')
        .select('id, display_name')
        .ilike('display_name', `%${term.replace(/[%_]/g, '')}%`)
        .neq('id', user.id).limit(MAX_OTHER)
      if (id === reqRef.current) setPeople({ q: term, list: data || [], loading: false })
    }, 300)
    return () => clearTimeout(t)
  }, [text, user])

  const results = useMemo(() => {
    if (!q) return null
    const games = (cache.games || [])
      .map(g => ({ g, r: rank(g.name, q) })).filter(x => x.r >= 0)
      .sort((a, b) => a.r - b.r || (a.g.base_game_id ? 1 : 0) - (b.g.base_game_id ? 1 : 0) || a.g.name.localeCompare(b.g.name))
    const groups = (cache.groups || []).filter(g => rank(g.name, q) >= 0).slice(0, MAX_OTHER)
    const matches = (cache.matches || []).filter(m => {
      const names = (m.match_players || []).map(p => p.profiles?.display_name || p.guest_name || '').join(' ')
      return normalizeText(`${m.games?.name || m.game_name || ''} ${names} ${m.notes || ''}`).includes(q)
    })
    const pageList = pages(!!profile?.is_admin).filter(p => normalizeText(`${p.label} ${p.extra}`).includes(q)).slice(0, 3)
    return { games: games.slice(0, MAX_GAMES).map(x => x.g), moreGames: Math.max(0, games.length - MAX_GAMES), groups, matches: matches.slice(0, MAX_OTHER), moreMatches: Math.max(0, matches.length - MAX_OTHER), pageList }
  }, [q, ready, profile?.is_admin])

  function go(to) {
    onClose()
    navigate(to)
  }

  const peopleList = people.q && normalizeText(people.q) === q ? people.list : []
  const nothing = results && ready && !people.loading
    && !results.games.length && !results.groups.length && !results.matches.length && !results.pageList.length && !peopleList.length

  const rowCls = 'w-full flex items-center gap-3 px-2 py-2 rounded-lg text-left hover:bg-xogun-surface focus-visible:bg-xogun-surface transition-colors'

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-start justify-center sm:p-4 sm:pt-16 overscroll-contain"
      role="dialog" aria-modal="true" aria-label={tx("Buscar en Xōgun")}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-xogun-card border border-xogun-border w-full h-full sm:h-auto sm:max-h-[80vh] sm:max-w-lg sm:rounded-2xl flex flex-col overflow-hidden">
        <div className="flex items-center gap-2 p-3 border-b border-xogun-border" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
          <SearchInput value={text} onChange={setText} autoFocus className="flex-1"
            placeholder={tx("Xogos, persoas, grupos, partidas…")} label={tx("Buscar en Xōgun")} />
          <button type="button" onClick={onClose} aria-label={tx("Pechar")}
            className="w-10 h-10 flex items-center justify-center rounded-full text-xogun-muted hover:text-xogun-text flex-shrink-0">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-4">
          {!results && (
            <>
              {recent.length > 0 && (
                <section>
                  <div className="flex items-center justify-between mb-1">
                    <h2 className="text-xs text-xogun-muted flex items-center gap-1.5"><Clock size={12} aria-hidden="true" /> {tx("Vistos hai pouco")}</h2>
                    <button type="button" onClick={clearRecentGames} className="text-[11px] text-xogun-muted hover:text-xogun-text py-1">{tx("Borrar")}</button>
                  </div>
                  <ul>
                    {recent.slice(0, 6).map(g => (
                      <li key={g.id}>
                        <button type="button" className={rowCls} onClick={() => go(gameLink(g.id))}>
                          <Thumb src={g.image} />
                          <span className="text-sm truncate">{g.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <section>
                <h2 className="text-xs text-xogun-muted flex items-center gap-1.5 mb-1"><Compass size={12} aria-hidden="true" /> {tx("Ir a")}</h2>
                <ul className="flex flex-wrap gap-1.5">
                  {pages(!!profile?.is_admin).map(p => (
                    <li key={p.to}>
                      <button type="button" onClick={() => go(p.to)}
                        className="text-xs px-3 py-1.5 rounded-full border border-xogun-border text-xogun-muted hover:text-xogun-text hover:border-xogun-accent transition-colors">
                        {p.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}

          {results && (
            <>
              {results.games.length > 0 && (
                <Section icon={Library} title={tx("Xogos")}>
                  {results.games.map(g => (
                    <li key={g.id}>
                      <button type="button" className={rowCls} onClick={() => go(gameLink(g.id))}>
                        <Thumb src={g.images?.[0]} />
                        <span className="min-w-0">
                          <span className="block text-sm truncate">{g.name}</span>
                          <span className="block text-[11px] text-xogun-muted truncate">{gameMeta(g)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                  {results.moreGames > 0 && (
                    <li className="text-[11px] text-xogun-muted px-2 pt-1">
                      {results.moreGames === 1 ? tx("e 1 máis: escribe algo máis do nome") : tx("e {0} máis: escribe algo máis do nome", results.moreGames)}
                    </li>
                  )}
                </Section>
              )}

              {peopleList.length > 0 && (
                <Section icon={Users} title={tx("Persoas")}>
                  {peopleList.map(p => (
                    <li key={p.id}>
                      <button type="button" className={rowCls} onClick={() => go(collectionLink(p.id))}>
                        <span className="w-9 h-9 rounded-full bg-xogun-surface border border-xogun-border flex items-center justify-center text-sm text-xogun-accent flex-shrink-0" aria-hidden="true">
                          {(p.display_name || '?').slice(0, 1).toUpperCase()}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm truncate">{p.display_name}</span>
                          <span className="block text-[11px] text-xogun-muted">{tx("Ver a súa colección")}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </Section>
              )}

              {results.groups.length > 0 && (
                <Section icon={UsersRound} title={tx("Os meus grupos")}>
                  {results.groups.map(g => (
                    <li key={g.id}>
                      <button type="button" className={rowCls} onClick={() => go(`/grupos/${g.id}`)}>
                        <span className="w-9 h-9 rounded-lg bg-xogun-surface border border-xogun-border flex items-center justify-center text-lg flex-shrink-0" aria-hidden="true">{g.emoji || '🎲'}</span>
                        <span className="min-w-0">
                          <span className="block text-sm truncate">{g.name}</span>
                          <span className="block text-[11px] text-xogun-muted">
                            {(g.group_members || []).length === 1 ? tx("1 persoa") : tx("{0} persoas", (g.group_members || []).length)}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </Section>
              )}

              {results.matches.length > 0 && (
                <Section icon={Swords} title={tx("As miñas partidas")}>
                  {results.matches.map(m => (
                    <li key={m.id}>
                      <button type="button" className={rowCls} onClick={() => go(`/partidas?partida=${m.id}`)}>
                        <span className="w-9 h-9 rounded-lg bg-xogun-surface border border-xogun-border flex items-center justify-center flex-shrink-0" aria-hidden="true">
                          <Swords size={15} className="text-xogun-muted" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm truncate">
                            {m.games?.name || m.game_name || tx("Sen xogo")}
                            <span className="text-xogun-muted"> · {new Date(matchDateOf(m)).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                          </span>
                          <span className="block text-[11px] text-xogun-muted truncate">
                            {(m.match_players || []).map(p => p.profiles?.display_name || p.guest_name).filter(Boolean).join(', ')}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                  {results.moreMatches > 0 && (
                    <li className="px-2 pt-1">
                      <button type="button" onClick={() => go('/partidas')} className="text-[11px] text-xogun-accent py-1">
                        {tx("Ver todas en Partidas (+{0})", results.moreMatches)}
                      </button>
                    </li>
                  )}
                </Section>
              )}

              {results.pageList.length > 0 && (
                <Section icon={Compass} title={tx("Páxinas")}>
                  {results.pageList.map(p => (
                    <li key={p.to}>
                      <button type="button" className={rowCls} onClick={() => go(p.to)}>
                        <span className="text-sm">{p.label}</span>
                      </button>
                    </li>
                  ))}
                </Section>
              )}

              {(!ready || people.loading) && (
                <p className="text-xs text-xogun-muted flex items-center gap-2 px-2" role="status">
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-xogun-border border-t-xogun-accent animate-spin" aria-hidden="true" />
                  {tx("Buscando…")}
                </p>
              )}
              {nothing && (
                <p className="text-sm text-xogun-muted text-center py-6">{tx("Non hai nada con «{0}»", text.trim())}</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function gameMeta(g) {
  const bits = []
  if (g.base_game_id) bits.push(tx("Expansión"))
  if (g.min_players) bits.push(g.max_players && g.max_players !== g.min_players ? tx("{0}–{1} xog.", g.min_players, g.max_players) : tx("{0} xog.", g.min_players))
  const mins = g.max_duration || g.min_duration
  if (mins) bits.push(`${mins} min`)
  return bits.join(' · ')
}

function Section({ icon: Icon, title, children }) {
  return (
    <section>
      <h2 className="text-xs text-xogun-muted flex items-center gap-1.5 mb-1"><Icon size={12} aria-hidden="true" /> {title}</h2>
      <ul>{children}</ul>
    </section>
  )
}

function Thumb({ src }) {
  return (
    <span className="w-9 h-9 rounded-md overflow-hidden bg-xogun-surface border border-xogun-border flex items-center justify-center flex-shrink-0">
      {src ? <img src={src} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" /> : <span aria-hidden="true">🎲</span>}
    </span>
  )
}
