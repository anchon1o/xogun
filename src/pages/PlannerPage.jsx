import { useState, useEffect, useMemo, useRef, Suspense } from 'react'
import { groupExpansions } from '../lib/expansions'
import { Users, Clock, Sparkles, Shuffle, ListPlus, Copy, Share2, Check, Gauge, Star, Split, Tag, X, Send, Moon, BookOpen } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useFriendships } from '../hooks/useFriendships'
import { useGroups, displayName } from '../hooks/useGroups'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useRatingStats } from '../hooks/useGameRating'
import { useCatalogMeta } from '../hooks/useCatalogMeta'
import { fetchPlayWishes } from '../hooks/usePlayWishes'
import { sendProposal } from '../hooks/useGroupProposals'
import { nextDays, fetchAvailability, summarizeDays, bestDays, dayLong, isDayKey } from '../lib/availability'
import ImagePreview from '../components/shared/ImagePreview'
import GameDetail from '../components/collection/GameDetail'
import useEscapeKey from '../hooks/useEscapeKey'
import { tx, locale } from '../i18n'
import { shareOrCopy, canNativeShare } from '../lib/share'
import { cleanLocation } from '../components/collection/GameLocation'
import { usePastSessions, pastSessionGameIds } from '../hooks/usePastSessions'
import SurprisePick from '../components/planner/SurprisePick'
import { setNight, loadNight } from '../lib/nightPlan'
import { confirmDialog } from '../components/shared/ConfirmHost'
import { buildPlayedBy, fetchFinishedWithPlayers } from '../lib/explainers'
import { fetchGuideIds, hasVideo } from '../lib/missingGuides'
import { isFullGame, fetchFullGame } from '../hooks/useGames'
import { hasExplainer, localizeGuide } from '../components/collection/explainer'
import lazyPage from '../lib/lazyPage'
import { loadRecentPlans, rememberPlan, forgetRecentPlans, onRecentPlansChanged, planKey } from '../lib/plannerRecent'
const ExplainerPlayer = lazyPage(() => import('../components/collection/ExplainerPlayer'))
const GameForm = lazyPage(() => import('../components/collection/GameForm'))

// ── Opcións do plan ──────────────────────────────────────────────────────────
const TIME_OPTIONS = [
  { mins: 30,  label: tx("Media hora"),   hint: tx("unha partida rápida") },
  { mins: 90,  label: tx("Un par de horas"), hint: tx("despois de cear") },
  { mins: 240, label: tx("Unha tarde"),   hint: tx("unhas 4 horas") },
  { mins: 480, label: tx("Todo o día"),   hint: tx("excursión, casa rural") },
]
const WEIGHT_OPTIONS = [
  { id: 'any',    label: tx("Calquera") },
  { id: 'light',  label: tx("Lixeiros"),  test: c => c < 2 },
  { id: 'medium', label: tx("Medios"),    test: c => c >= 2 && c <= 3 },
  { id: 'heavy',  label: tx("Densos"),    test: c => c > 3 },
]
const PREFS_KEY = 'xogun.planner'

function loadPrefs() {
  try { return JSON.parse(localStorage.getItem(PREFS_KEY) || 'null') || {} } catch { return {} }
}

// Duración típica dun xogo (media entre mínimo e máximo)
function gameMins(g) {
  if (g.min_duration && g.max_duration) return Math.round((g.min_duration + g.max_duration) / 2)
  return g.min_duration || g.max_duration || null
}
function fitsPlayers(g, n) {
  return (!g.min_players || g.min_players <= n) && (!g.max_players || g.max_players >= n)
}
function playersLabel(g) {
  if (!g.min_players && !g.max_players) return '?'
  if (g.min_players === g.max_players) return `${g.min_players}`
  return `${g.min_players || '?'}–${g.max_players || '?'}`
}
function fmtMins(m) {
  if (!m) return '?'
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60), r = m % 60
  return r ? `${h} h ${r} min` : `${h} h`
}

// Etiquetas dun xogo: categorías ('c:ID') e mecánicas ('m:ID') pasadas a etiqueta.
// Unha categoría e unha mecánica co mesmo nome (Cooperativo, Deducción, Rol) son a mesma etiqueta.
function gameTagKeys(g, tagInfo) {
  if (!tagInfo) return []
  const keys = [
    ...(g.category_ids || []).map(id => tagInfo.byId[`c:${id}`]),
    ...(g.mechanic_ids || []).map(id => tagInfo.byId[`m:${id}`]),
  ].filter(Boolean)
  return [...new Set(keys)]
}

// Programa para unha sesión longa: un xogo "principal" e outros máis curtos ata encher o tempo.
// Elixe con algo de azar ponderado pola nota para que "Outra proposta" dea variedade.
function buildProgram(candidates, totalMins, seed) {
  const timed = candidates.filter(c => c.mins)
  if (!timed.length) return []
  let rnd = seed
  const random = () => { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280 }
  const pickWeighted = list => {
    const weights = list.map(c => Math.pow(c.score, 2))
    let r = random() * weights.reduce((a, b) => a + b, 0)
    for (let i = 0; i < list.length; i++) { r -= weights[i]; if (r <= 0) return list[i] }
    return list[list.length - 1]
  }
  const program = []
  // Deixa un 20 % para explicar regras, recoller e descansar
  let left = Math.round(totalMins * 0.8)
  const big = timed.filter(c => c.mins >= totalMins * 0.25 && c.mins <= totalMins * 0.6)
  if (big.length && totalMins >= 180) { const g = pickWeighted(big); program.push(g); left -= g.mins }
  let pool = timed.filter(c => !program.includes(c) && c.mins <= left)
  while (pool.length && program.length < 8) {
    const g = pickWeighted(pool)
    program.push(g); left -= g.mins
    pool = pool.filter(c => c !== g && c.mins <= left)
  }
  return program
}

function GameRow({ item, selected, onToggle, onOpen, extra, tagInfo, activeTags, onExplain }) {
  const g = item.game
  // Ata 3 etiquetas: primeiro as do filtro activo, despois categorías e mecánicas
  const keys = gameTagKeys(g, tagInfo)
  const tags = [...keys.filter(k => activeTags?.has(k)), ...keys.filter(k => !activeTags?.has(k))].slice(0, 3)
  return (
    <div className={`card flex items-center gap-3 ${selected ? 'border-xogun-accent' : ''}`}>
      <button onClick={() => onToggle(g.id)} aria-label={selected ? tx("Quitar da selección") : tx("Engadir á selección")}
        className={`w-6 h-6 rounded-md border flex items-center justify-center flex-shrink-0 ${selected ? 'bg-xogun-accent border-xogun-accent text-xogun-bg' : 'border-xogun-border'}`}>
        {selected && <Check size={14} />}
      </button>
      <button onClick={() => onOpen(g)} className="flex items-center gap-3 flex-1 min-w-0 text-left">
        <ImagePreview src={g.images?.[0]} alt={g.name} size={44} className="rounded-md flex-shrink-0" fallbackIcon="🎲" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate">{g.name}</p>
          <p className="text-xogun-muted text-xs flex flex-wrap gap-x-3 gap-y-0.5">
            <span className="flex items-center gap-1"><Users size={11} />{playersLabel(g)}</span>
            <span className="flex items-center gap-1"><Clock size={11} />{fmtMins(item.mins)}</span>
            {g.complexity && <span className="flex items-center gap-1"><Gauge size={11} />{Number(g.complexity).toFixed(1)}</span>}
            {item.rating && <span className="flex items-center gap-1 text-xogun-accent"><Star size={11} />{item.rating.avg.toFixed(1)}</span>}
            {item.fresh && <span className="text-emerald-400" title={tx("Ninguén de vós o xogou aínda")}>✨ {tx("Sen estrear")}</span>}
          </p>
          {item.bringers?.length > 0 && (
            <p className="text-[11px] text-xogun-green truncate">📦 {tx("Xa o leva á quedada: {0}", item.bringers.join(', '))}</p>
          )}
          {item.explainers?.length > 0 && !item.fresh && (
            <p className="text-[11px] text-xogun-text/80 truncate" title={tx("Xa o xogou e pode explicalo")}>🗣️ {tx("Pode explicalo: {0}", item.explainers.join(', '))}</p>
          )}
          {item.fresh && item.hasGuide && onExplain && (
            <p className="text-[11px] text-emerald-400/90 truncate">📖 {tx("Ninguén o xogou: ten explicación curta para lela antes")}</p>
          )}
          {item.wishers?.length > 0 && (
            <p className="text-[11px] text-xogun-accent truncate">🎯 {tx("Queren xogalo:")} {item.wishers.join(', ')}</p>
          )}
          {tags.length > 0 && (
            <p className="flex flex-wrap gap-1 mt-0.5">
              {tags.map(k => (
                <span key={k} className={`text-[10px] px-1.5 py-px rounded-full border ${activeTags?.has(k) ? 'border-xogun-accent/60 text-xogun-accent' : 'border-xogun-border text-xogun-muted'}`}>
                  {tagInfo[k].emoji ? `${tagInfo[k].emoji} ` : ''}{tagInfo[k].name}
                </span>
              ))}
            </p>
          )}
          {item.expansions?.length > 0 && (
            <p className="text-[11px] text-xogun-muted truncate">🧩 {item.expansions.length === 1 ? tx("Expansión:") : tx("Expansións:")} {item.expansions.map(e => {
              const short = e.name.replace(`${g.name}:`, '').trim() || e.name
              // Se a leva alguén que non leva o base, dise quen
              const extra = e.owners.filter(o => !item.owners.includes(o))
              return extra.length ? `${short} (${extra.join(', ')})` : short
            }).join(', ')}</p>
          )}
          <p className="text-xogun-muted text-[11px] truncate">{tx("Lévao:")} {item.owners.join(', ')}</p>
        </div>
      </button>
      {item.fresh && item.hasGuide && onExplain && (
        <button onClick={() => onExplain(g)} aria-label={tx("Ver como se xoga {0}", g.name)} title={tx("Como se xoga")}
          className="w-9 h-9 rounded-lg border border-emerald-400/40 text-emerald-400 flex items-center justify-center flex-shrink-0 hover:bg-emerald-400/10">
          <BookOpen size={16} aria-hidden="true" />
        </button>
      )}
      {extra}
    </div>
  )
}

// Plan 55.2: días nos que pode máis xente do grupo (group_availability), para escoller cun toque
function BestDaysHint({ group, value, onPick }) {
  const [best, setBest] = useState(null)
  useEffect(() => {
    let cancel = false
    setBest(null)
    if (!group) return
    const days = nextDays()
    fetchAvailability(group.id, days).then(res => {
      if (cancel || !res.available) return
      setBest(bestDays(summarizeDays(res.rows, days, group.members.map(m => m.id))))
    })
    return () => { cancel = true }
  }, [group?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!best?.length) return null
  return (
    <div className="mt-2 space-y-1">
      <p className="text-xs text-xogun-muted">{tx("Días nos que pode máis xente («Cando quedamos?»):")}</p>
      <div className="flex flex-wrap gap-1.5">
        {best.map(s => (
          <button type="button" key={s.day} onClick={() => onPick(value === s.day ? '' : s.day)} aria-pressed={value === s.day}
            className={`px-2.5 py-1 rounded-lg border text-xs ${value === s.day ? 'border-xogun-accent bg-xogun-accent/15 text-xogun-text' : 'border-xogun-border text-xogun-muted'}`}>
            <span className="first-letter:uppercase inline-block">{dayLong(s.day)}</span> · {s.yes.length === group.members.length ? tx("todos") : `${s.yes.length}/${group.members.length}`}
          </button>
        ))}
      </div>
    </div>
  )
}

// Mandar os xogos escollidos a un grupo para que voten (táboa group_proposals, sql/cousas-15)
function SendToGroupModal({ groups, defaultGroupId, defaultTitle, defaultPlayOn = '', items, onClose, onSend }) {
  const [groupId, setGroupId] = useState(defaultGroupId || groups[0]?.id)
  const [title, setTitle] = useState(defaultTitle)
  const [playOn, setPlayOn] = useState(defaultPlayOn)
  const [busy, setBusy] = useState(false)
  useEscapeKey(() => { if (!busy) onClose() })
  const group = groups.find(g => g.id === groupId)
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <form className="modal max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()} onSubmit={async e => {
        e.preventDefault(); if (!group || !title.trim()) return
        setBusy(true); await onSend({ group, title: title.trim(), playOn }); setBusy(false)
      }}>
        <div className="modal-header">
          <h2 className="font-display text-lg flex items-center gap-2"><Send size={16} /> {tx("Mandar ao grupo")}</h2>
          <button type="button" onClick={onClose} className="btn-ghost p-2" aria-label={tx("Pechar")}><X size={16} /></button>
        </div>
        <div className="p-4 space-y-4">
          <p className="text-xogun-muted text-xs">{tx("Cada persoa do grupo recibe un aviso e vota (👍) os xogos que lle apetecen. Os votos vense na páxina do grupo.")}</p>
          <div>
            <p className="label">{tx("Grupo")}</p>
            <div className="flex flex-wrap gap-2">
              {groups.map(g => (
                <button type="button" key={g.id} onClick={() => setGroupId(g.id)} aria-pressed={g.id === groupId}
                  className={`px-3 py-1.5 rounded-lg border text-sm ${g.id === groupId ? 'border-xogun-accent bg-xogun-accent/15' : 'border-xogun-border text-xogun-muted'}`}>
                  {g.emoji} {g.name} · {g.members.length}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="prop-title">{tx("Título")}</label>
            <input id="prop-title" className="input" value={title} maxLength={120} onChange={e => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="prop-day">{tx("Día da quedada (opcional)")}</label>
            <input id="prop-day" className="input" type="date" value={playOn} onChange={e => setPlayOn(e.target.value)} />
            <BestDaysHint group={group} value={playOn} onPick={setPlayOn} />
          </div>
          <div>
            <p className="label">{items.length === 1 ? tx("1 xogo") : tx("{0} xogos", items.length)}</p>
            <p className="text-sm text-xogun-muted">{items.map(it => it.game.name).join(' · ')}</p>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" onClick={onClose} className="btn-ghost">{tx("Cancelar")}</button>
          <button className="btn-primary flex items-center gap-1.5 disabled:opacity-50" disabled={busy || !group || !title.trim()}>
            <Send size={14} /> {busy ? tx("Mandando…") : tx("Mandar")}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function PlannerPage() {
  const { user, profile } = useAuth()
  const toast = useToast()
  const { friends } = useFriendships(user?.id)
  const { groups } = useGroups(user?.id)
  const [params] = useSearchParams()
  const ratingStats = useRatingStats()
  const { categories, mechanics } = useCatalogMeta()
  const saved = loadPrefs()

  const [people, setPeople]       = useState(saved.people || 4)
  const [mins, setMins]           = useState(saved.mins || 90)
  const [weight, setWeight]       = useState(saved.weight || 'any')
  const [ownerIds, setOwnerIds]   = useState(() => new Set(saved.ownerIds?.length ? saved.ownerIds : user ? [user.id] : []))
  const [games, setGames]         = useState([])
  const [ownership, setOwnership] = useState([])
  const [loading, setLoading]     = useState(true)
  const [selected, setSelected]   = useState(new Set())
  const [seed, setSeed]           = useState(1)
  const [detail, setDetail]       = useState(null)
  const [saving, setSaving]       = useState(false)
  const [onlyFresh, setOnlyFresh] = useState(false)
  const [playedIds, setPlayedIds] = useState(new Set())
  // Plan 38.1: veces xogado dos escollidos e partidas rematadas cos xogadores (quen o explica)
  const [playRows, setPlayRows] = useState([])
  const [finished, setFinished] = useState([])
  const [wishes, setWishes]       = useState({})
  const [onlyWished, setOnlyWished] = useState(false)
  // Plan 39.2: só xogos que alguén dos que van xa xogou; explicación curta dos «Sen estrear»
  const [onlyExplained, setOnlyExplained] = useState(false)
  const [guideIds, setGuideIds] = useState(() => new Set())
  const guideCache = useRef(new Map())
  const [player, setPlayer] = useState(null)
  // Plan 40.1: escollidos sen explicación nin vídeo → escribila alí mesmo (formulario da ficha)
  const [, setGuideTick] = useState(0)
  const [writing, setWriting] = useState(null)
  const [tagFilter, setTagFilter] = useState(() => new Set(Array.isArray(saved.tags) ? saved.tags : []))
  const [showAllTags, setShowAllTags] = useState(false)
  const [sending, setSending] = useState(false)
  const [surprise, setSurprise] = useState(false)
  // Plan 29.2: onde gardo os meus xogos (user_games.location; sen a columna, baleiro)
  const [myPlaces, setMyPlaces] = useState({})
  useEffect(() => {
    if (!user) return
    let cancel = false
    supabase.from('user_games').select('game_id, location, loaned_to, status').eq('user_id', user.id).not('location', 'is', null)
      .then(({ data, error }) => {
        if (cancel || error) return
        const map = {}
        for (const r of data || []) {
          const loc = cleanLocation(r.location)
          if (loc && !r.loaned_to && ['owned', 'favorite'].includes(r.status)) map[r.game_id] = loc
        }
        setMyPlaces(map)
      })
    return () => { cancel = true }
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // Plan 18.2: próximas quedadas (Calendario) e quen leva cada xogo (session_bring)
  const [sessions, setSessions] = useState([]) // [{ id, planned_at, title, going: [{id, name}] }]
  const [sessionId, setSessionId] = useState(null)
  const [bring, setBring] = useState({})       // { match_id: { game_id: [user_id] } }
  const navigate = useNavigate()
  // Plan 51.1: últimos plans (atallos dun toque), gardados neste dispositivo
  const [recentPlans, setRecentPlans] = useState(() => (user ? loadRecentPlans(user.id) : []))
  const [planNames, setPlanNames] = useState({}) // nomes do plan aplicado (persoas que xa non están no círculo)
  useEffect(() => {
    if (!user) return
    setRecentPlans(loadRecentPlans(user.id))
    return onRecentPlansChanged(() => setRecentPlans(loadRecentPlans(user.id)))
  }, [user?.id])

  useEffect(() => {
    if (!user) return
    let alive = true
    ;(async () => {
      try {
        const now = Date.now()
        const { data: ms, error } = await supabase.from('matches')
          .select('id, planned_at, game_name, created_by, games(name)')
          .eq('status', 'planned')
          .gte('planned_at', new Date(now - 4 * 36e5).toISOString())
          .lte('planned_at', new Date(now + 21 * 864e5).toISOString())
          .order('planned_at').limit(20)
        if (error || !ms?.length) return
        const ids = ms.map(m => m.id)
        const [{ data: inv }, { data: br }, { data: creators }] = await Promise.all([
          supabase.from('session_invites').select('match_id, user_id, rsvp, profiles(display_name)').in('match_id', ids),
          supabase.from('session_bring').select('match_id, game_id, user_id').in('match_id', ids),
          supabase.from('profiles').select('id, display_name').in('id', [...new Set(ms.map(m => m.created_by))]),
        ])
        if (!alive) return
        const list = ms
          // Só as quedadas nas que estou (creei ou convidáronme)
          .filter(m => m.created_by === user.id || (inv || []).some(i => i.match_id === m.id && i.user_id === user.id))
          .map(m => {
            const going = [{ id: m.created_by, name: (creators || []).find(c => c.id === m.created_by)?.display_name || tx("Alguén") }]
            for (const i of (inv || []).filter(i => i.match_id === m.id && i.rsvp !== 'not_going'))
              if (!going.some(x => x.id === i.user_id)) going.push({ id: i.user_id, name: i.profiles?.display_name || tx("Usuario") })
            return { id: m.id, planned_at: m.planned_at, title: m.game_name || m.games?.name || tx("Sesión de xogo"), going }
          })
        const byMatch = {}
        for (const r of br || []) ((byMatch[r.match_id] ||= {})[r.game_id] ||= []).push(r.user_id)
        setSessions(list)
        setBring(byMatch)
      } catch { /* sen quedadas */ }
    })()
    return () => { alive = false }
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const activeSession = sessions.find(x => x.id === sessionId) || null
  // Plan 32.2: repetir unha quedada pasada (mesma xente e os xogos daquel día marcados)
  const pastSessions = usePastSessions(user?.id)
  const [pastId, setPastId] = useState(null)
  const activePast = pastSessions.find(x => x.id === pastId) || null
  function pickPast(x) {
    if (pastId === x.id) { setPastId(null); setSelected(new Set()); return }
    setPastId(x.id)
    setSessionId(null)
    setOwnerIds(new Set(x.going.map(p => p.id)))
    setPeople(x.going.length)
    setSelected(new Set(pastSessionGameIds(x, games)))
  }
  function pickSession(x) {
    if (sessionId === x.id) { setSessionId(null); return }
    setSessionId(x.id)
    setPastId(null)
    setOwnerIds(new Set(x.going.map(p => p.id)))
    setPeople(x.going.length)
  }

  // Xente que pode levar xogos: eu + amizades + compañeiros de grupo
  const members = useMemo(() => {
    const list = user ? [{ id: user.id, name: profile?.display_name || 'Eu', me: true }] : []
    const add = (id, name) => { if (id && !list.some(m => m.id === id)) list.push({ id, name }) }
    for (const g of groups) for (const m of g.members) add(m.id, displayName(m))
    for (const f of friends) {
      const other = f.requester === user?.id ? f.addressee_profile : f.requester_profile
      if (other) add(other.id, other.display_name || tx("Amizade"))
    }
    // Quen vai á quedada escollida, aínda que non sexa amizade nin do grupo (Plan 18.2)
    for (const p of activeSession?.going || []) add(p.id, p.name)
    for (const p of activePast?.going || []) add(p.id, p.name)
    // Persoas dun plan recente que xa non están no círculo (Plan 51.1)
    for (const [id, name] of Object.entries(planNames)) add(id, name)
    return list
  }, [friends, groups, user, profile, activeSession, activePast, planNames])

  function selectGroup(g) { setOwnerIds(new Set(g.members.map(m => m.id))) }
  const groupSelected = g => g.members.length > 0 && g.members.every(m => ownerIds.has(m.id)) && ownerIds.size === g.members.length

  // Chegar desde un grupo (/que-xogamos?grupo=…): usar os seus membros.
  // Plan 56.1: desde «Os mellores días» (&dia=AAAA-MM-DD&xente=id,id) só a xente que pode e o día xa posto.
  const fromGroup = params.get('grupo')
  const xenteParam = params.get('xente') || ''
  const [proposeDay, setProposeDay] = useState(() => (isDayKey(params.get('dia')) ? params.get('dia') : null))
  useEffect(() => {
    const g = groups.find(x => x.id === fromGroup)
    if (!g) return
    const wanted = xenteParam.split(',').filter(Boolean)
    const ids = wanted.length ? g.members.map(m => m.id).filter(id => wanted.includes(id)) : []
    const list = ids.length ? ids : g.members.map(m => m.id)
    setOwnerIds(new Set(list)); setPeople(list.length)
  }, [fromGroup, xenteParam, groups.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const proposeGroup = proposeDay ? groups.find(x => x.id === fromGroup) : null

  useEffect(() => {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ people, mins, weight, ownerIds: [...ownerIds], tags: [...tagFilter] })) } catch { /* nada */ }
  }, [people, mins, weight, ownerIds, tagFilter])

  useEffect(() => {
    if (!ownerIds.size) { setOwnership([]); setLoading(false); return }
    let cancel = false
    setLoading(true)
    Promise.all([
      games.length ? Promise.resolve({ data: games }) : supabase.from('games')
        .select('*')
        .eq('approved', true),
      supabase.from('user_games').select('user_id, game_id, loaned_to, status, times_played').in('user_id', [...ownerIds]),
      // Partidas rematadas que vexo (as miñas e nas que xoguei): contan como xa xogado
      fetchFinishedWithPlayers(),
      // «Quero xogar» dos escollidos (sql/cousas-14; se falta a táboa, baleiro)
      fetchPlayWishes([...ownerIds]),
    ]).then(([g, o, m, w]) => {
      if (cancel) return
      if (!games.length) setGames(g.data || [])
      const rows = o.data || []
      setOwnership(rows.filter(r => r.status === 'owned'))
      // «Sen estrear»: ninguén dos escollidos o marcou como xogado nin hai partida rexistrada
      setPlayedIds(new Set([
        ...rows.filter(r => r.times_played > 0).map(r => r.game_id),
        ...(m || []).map(r => r.game_id),
      ]))
      setPlayRows(rows.filter(r => r.times_played > 0))
      setFinished(m || [])
      setWishes(w || {})
      setLoading(false)
    })
    return () => { cancel = true }
  }, [ownerIds]) // eslint-disable-line react-hooks/exhaustive-deps

  // Nomes das etiquetas (categorías e mecánicas activas)
  const tagInfo = useMemo(() => {
    const info = { byId: {} }
    const add = (id, name, emoji) => {
      const k = name.trim().toLowerCase()
      if (!info[k]) info[k] = { name, emoji }
      else if (!info[k].emoji && emoji) info[k].emoji = emoji
      info.byId[id] = k
    }
    for (const c of categories) add(`c:${c.id}`, c.name, c.emoji)
    for (const m of mechanics) add(`m:${m.id}`, m.name, null)
    return info
  }, [categories, mechanics])

  // Xogos dispoñibles (de quen vén) con duración, nota e donos
  const baseAvailable = useMemo(() => {
    const byGame = {}
    const nameOf = id => members.find(m => m.id === id)?.name || '?'
    for (const o of ownership.filter(o => !o.loaned_to)) { if (!byGame[o.game_id]) byGame[o.game_id] = []; byGame[o.game_id].push(nameOf(o.user_id)) }
    // Xogos que alguén xa marcou «Eu levo este» na quedada escollida: van primeiro
    const brought = (activeSession && bring[activeSession.id]) || {}
    for (const gid of Object.keys(brought)) if (!byGame[gid]) byGame[gid] = brought[gid].map(nameOf)
    const weightTest = WEIGHT_OPTIONS.find(w => w.id === weight)?.test
    // Plan 38.1: quen dos que van xa o xogou (pode explicalo)
    const goingPeople = members.filter(m => ownerIds.has(m.id))
    const playedBy = buildPlayedBy(playRows, finished, goingPeople)
    const scoreOf = it => (it.rating?.avg || 6) + it.wishers.length * 1.5 + (it.bringers.length ? 3 : 0)
    const items = games
      .filter(g => byGame[g.id])
      .map(g => {
        const rating = ratingStats[g.id]
        // Quen dos escollidos o marcou en «Quero xogar»: van primeiro e saen máis no programa
        const wishers = (wishes[g.id] || []).filter(id => ownerIds.has(id)).map(nameOf)
        const bringers = (brought[g.id] || []).map(nameOf)
        const explainers = (playedBy[g.id] || []).map(nameOf)
        return { game: g, mins: gameMins(g), owners: byGame[g.id], rating, wishers, bringers, explainers, fresh: !playedIds.has(g.id), hasGuide: guideIds.has(g.id) }
      })
    // Plan 27.2: as expansións cuxo base tamén vén non saen soltas: van dentro do base
    // (quen as quere xogar ou as leva conta para o base)
    const { list: grouped, byBase } = groupExpansions(items, it => it.game)
    return grouped
      .map(it => {
        const exps = byBase.get(it.game.id) || []
        if (!exps.length) return { ...it, score: scoreOf(it) }
        const uniq = arr => [...new Set(arr)]
        const merged = {
          ...it,
          expansions: exps.map(e => ({ name: e.game.name, owners: e.owners })),
          wishers: uniq([...it.wishers, ...exps.flatMap(e => e.wishers)]),
          bringers: uniq([...it.bringers, ...exps.flatMap(e => e.bringers)]),
        }
        return { ...merged, score: scoreOf(merged) }
      })
      .filter(it => !weightTest || !it.game.complexity || weightTest(Number(it.game.complexity)))
      .filter(it => !onlyFresh || it.fresh)
      .filter(it => !onlyWished || it.wishers.length)
      .filter(it => !onlyExplained || it.explainers.length)
  }, [games, ownership, members, weight, ratingStats, playedIds, onlyFresh, wishes, ownerIds, onlyWished, onlyExplained, guideIds, activeSession, bring, playRows, finished])
  const anyExplained = useMemo(() => baseAvailable.some(it => it.explainers.length), [baseAvailable])

  // Plan 39.2: que xogos «Sen estrear» teñen explicación curta (as listas non traen guide_*:
  // pregúntase só polo id dos que teñen «Obxectivo»; lémbrase mentres a páxina está aberta)
  const freshKey = useMemo(() => baseAvailable.filter(it => it.fresh).map(it => it.game.id).sort().join(','), [baseAvailable])
  useEffect(() => {
    if (!freshKey) return
    const cache = guideCache.current
    const ids = freshKey.split(',')
    const byId = new Map(games.map(g => [g.id, g]))
    const ask = []
    for (const id of ids) {
      if (cache.has(id)) continue
      const g = byId.get(id)
      if (g && isFullGame(g)) cache.set(id, hasExplainer(g))
      else ask.push(id)
    }
    const publish = () => setGuideIds(prev => {
      const next = new Set([...cache].filter(([, v]) => v).map(([k]) => k))
      return next.size === prev.size && [...next].every(id => prev.has(id)) ? prev : next
    })
    if (!ask.length) { publish(); return }
    let cancel = false
    const chunks = []
    for (let i = 0; i < ask.length; i += 120) chunks.push(ask.slice(i, i + 120))
    Promise.all(chunks.map(c => supabase.from('games').select('id').in('id', c).not('guide_goal', 'is', null)))
      .then(results => {
        if (cancel) return
        if (results.some(r => r.error)) return
        const yes = new Set(results.flatMap(r => (r.data || []).map(x => x.id)))
        for (const id of ask) cache.set(id, yes.has(id))
        publish()
      })
    return () => { cancel = true }
  }, [freshKey, games])

  // Plan 40.1: explicación dos escollidos (mesma caché ca 39.2)
  const selKey = useMemo(() => [...selected].sort().join(','), [selected])
  useEffect(() => {
    if (!selKey) return
    const cache = guideCache.current
    const byId = new Map(games.map(g => [g.id, g]))
    const ask = []
    for (const id of selKey.split(',')) {
      if (cache.has(id)) continue
      const g = byId.get(id)
      if (g && isFullGame(g)) cache.set(id, hasExplainer(g))
      else ask.push(id)
    }
    if (!ask.length) { setGuideTick(t => t + 1); return }
    let cancel = false
    fetchGuideIds(ask).then(yes => {
      if (cancel || !yes) return
      for (const id of ask) cache.set(id, yes.has(id))
      setGuideTick(t => t + 1)
    }).catch(() => {})
    return () => { cancel = true }
  }, [selKey, games])

  // Tras gardar o formulario (un admin publica; os demais mandan suxestión) volve preguntar por ese xogo
  function guideSaved(id) {
    fetchGuideIds([id]).then(yes => {
      if (!yes) return
      guideCache.current.set(id, yes.has(id))
      setGuideIds(prev => {
        if (yes.has(id) === prev.has(id)) return prev
        const n = new Set(prev); yes.has(id) ? n.add(id) : n.delete(id); return n
      })
      setGuideTick(t => t + 1)
    }).catch(() => {})
  }

  async function openExplainer(g) {
    const { data, error } = await fetchFullGame(g)
    const full = localizeGuide(data)
    if (!error && hasExplainer(full)) setPlayer(full)
    else setDetail(g)
  }
  const anyWished = useMemo(() => Object.values(wishes).some(ids => ids.some(id => ownerIds.has(id))), [wishes, ownerIds])

  // Etiquetas presentes nos xogos dispoñibles, das máis frecuentes ás menos.
  // Só se amosan se o catálogo ten categorías/mecánicas (Admin → «Categorías e mecánicas»).
  const tagCounts = useMemo(() => {
    const count = {}
    for (const it of baseAvailable) for (const k of gameTagKeys(it.game, tagInfo)) count[k] = (count[k] || 0) + 1
    return Object.entries(count).sort((a, b) => b[1] - a[1] || tagInfo[a[0]].name.localeCompare(tagInfo[b[0]].name))
  }, [baseAvailable, tagInfo])
  // As etiquetas escollidas que xa non existen non filtran (p. ex. outro catálogo ou etiqueta desactivada)
  const activeTags = useMemo(() => new Set([...tagFilter].filter(k => k !== 'byId' && tagInfo[k])), [tagFilter, tagInfo])
  const available = useMemo(() => {
    if (!activeTags.size) return baseAvailable
    return baseAvailable.filter(it => { const keys = gameTagKeys(it.game, tagInfo); return [...activeTags].every(k => keys.includes(k)) })
  }, [baseAvailable, activeTags, tagInfo])
  function toggleTag(k) {
    setTagFilter(prev => { const s = new Set(prev); s.has(k) ? s.delete(k) : s.add(k); return s })
  }
  const TAGS_SHOWN = 10
  const visibleTags = showAllTags ? tagCounts : [
    ...tagCounts.slice(0, TAGS_SHOWN),
    ...tagCounts.slice(TAGS_SHOWN).filter(([k]) => activeTags.has(k)),
  ]

  const n = Math.max(1, Number(people) || 1)
  const fitsTime = it => !it.mins || it.mins <= mins
  const byScore = (a, b) => (b.bringers?.length ? 1 : 0) - (a.bringers?.length ? 1 : 0) || (b.wishers?.length || 0) - (a.wishers?.length || 0) || b.score - a.score || (a.mins || 999) - (b.mins || 999)
  const together = available.filter(it => fitsPlayers(it.game, n) && fitsTime(it)).sort(byScore)
  const split = n >= 6 ? [Math.ceil(n / 2), Math.floor(n / 2)] : null
  const splitGames = split ? available.filter(it => fitsPlayers(it.game, split[0]) && fitsPlayers(it.game, split[1]) && fitsTime(it) && !together.includes(it)).sort(byScore) : []
  const program = mins >= 180 ? buildProgram(together, mins, seed) : []
  const programMins = program.reduce((a, it) => a + (it.mins || 0), 0)
  const unknownTime = together.filter(it => !it.mins).length

  function toggleOwner(id) {
    setOwnerIds(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s })
  }
  function toggleSelected(id) {
    setSelected(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s })
  }
  function selectProgram() { setSelected(new Set(program.map(it => it.game.id))) }

  // Plan 51.1: cando hai xogos escollidos e o plan leva 3 s sen cambiar, apúntase como recente
  const currentPlanKey = planKey({ people: n, mins, weight, ownerIds: [...ownerIds], tags: [...tagFilter] })
  useEffect(() => {
    if (!user || !selected.size || !ownerIds.size) return
    const t = setTimeout(() => {
      const names = {}
      for (const id of ownerIds) { const m = members.find(x => x.id === id); if (m && !m.me) names[id] = m.name }
      rememberPlan(user.id, { people: n, mins, weight, ownerIds: [...ownerIds], tags: [...tagFilter], names })
    }, 3000)
    return () => clearTimeout(t)
  }, [selected.size > 0, currentPlanKey]) // eslint-disable-line react-hooks/exhaustive-deps
  function applyPlan(p) {
    setSessionId(null)
    setPastId(null)
    setPlanNames(p.names || {})
    setPeople(p.people)
    setMins(p.mins)
    setWeight(p.weight || 'any')
    setOwnerIds(new Set(p.ownerIds))
    setTagFilter(new Set(p.tags || []))
    setSelected(new Set())
  }
  function planOwnersLabel(p) {
    const g = groups.find(g => g.members.length > 0 && g.members.length === p.ownerIds.length && g.members.every(m => p.ownerIds.includes(m.id)))
    if (g) return `${g.emoji || '👥'} ${g.name}`
    const names = p.ownerIds.map(id => id === user?.id ? tx("ti") : (members.find(m => m.id === id)?.name || p.names?.[id] || '?'))
    if (names.length <= 2) return names.join(tx(" e "))
    return tx("{0}, {1} e {2} máis", names[0], names[1], names.length - 2)
  }
  const showRecent = recentPlans.length > 1 || (recentPlans.length === 1 && planKey(recentPlans[0]) !== currentPlanKey)

  const selectedItems = available.filter(it => selected.has(it.game.id))
  // Onde están os xogos escollidos que levo eu, agrupados por ubicación
  const selectedPlaces = useMemo(() => {
    const byPlace = new Map()
    for (const it of selectedItems) {
      const loc = myPlaces[it.game.id]
      if (!loc) continue
      const key = loc.toLowerCase()
      if (!byPlace.has(key)) byPlace.set(key, { name: loc, games: [] })
      byPlace.get(key).games.push(it.game.name)
    }
    return [...byPlace.values()]
  }, [selectedItems.map(it => it.game.id).join(','), myPlaces]) // eslint-disable-line react-hooks/exhaustive-deps
  // Plan 38.1: escollidos que ninguén dos que van xogou aínda (haberá que lelo antes)
  const unexplained = selectedItems.filter(it => !it.explainers?.length).map(it => it.game.name)
  const noGuide = selectedItems.filter(it => guideCache.current.get(it.game.id) === false && !hasVideo(it.game))
  const planLabel = `${TIME_OPTIONS.find(t => t.mins === mins)?.label || fmtMins(mins)} · ${tx("{0} persoas", n)}`

  async function saveAsList() {
    if (!selectedItems.length) return
    setSaving(true)
    const name = `${planLabel} · ${new Date().toLocaleDateString(locale)}`
    const { data: list, error } = await supabase.from('game_lists').insert({ user_id: user.id, name }).select().single()
    if (!error) {
      await supabase.from('game_list_items').insert(selectedItems.map((it, i) => ({
        list_id: list.id, game_id: it.game.id, sort_order: i, note: tx("Lévao: {0}", it.owners.join(', ')),
      })))
      toast.success(tx("Lista «{0}» gardada en Xogos → As miñas listas", name))
    } else toast.error(tx("Non se puido gardar a lista"))
    setSaving(false)
  }

  async function sendToGroup({ group, title, playOn }) {
    const { data, error } = await sendProposal({
      group, userId: user.id, authorName: profile?.display_name || tx("Alguén"), title, playOn,
      items: selectedItems.map(it => ({ game_id: it.game.id, owners: it.owners })),
    })
    if (error) { toast.error(tx("Non se puido mandar a proposta")); return }
    setSending(false)
    toast.success(tx("Proposta mandada a «{0}»", group.name))
    navigate(`/grupos/${group.id}?proposta=${data.id}`)
  }
  const defaultGroupId = groups.find(g => g.id === fromGroup)?.id || groups.find(groupSelected)?.id

  // Plan 34.2: os escollidos, na orde en que se marcaron, pasan á «Orde da noite» de Ferramentas.
  // Xogadores: os que van á quedada escollida (próxima ou repetida), se hai.
  async function sendToNight() {
    const byId = new Map(selectedItems.map(it => [it.game.id, it]))
    const ordered = [...selected].map(id => byId.get(id)).filter(Boolean)
    if (!ordered.length) return
    const prev = loadNight()
    if (prev && prev.games.some(g => !prev.done.includes(g.id)) &&
      !(await confirmDialog(tx("Xa hai unha orde da noite sen rematar. Substituíla?"), { confirmLabel: tx("Substituír"), cancelLabel: tx("Cancelar") }))) return
    const going = (activeSession || activePast)?.going || []
    setNight(ordered.map(it => ({ ...it.game, mins: it.mins })), going.map(p => p.name))
    toast.success(tx("Orde da noite lista en Ferramentas"))
    navigate('/ferramentas')
  }

  async function copyText() {
    const lines = selectedItems.map(it => `• ${it.game.name} (${tx("{0} xog.", playersLabel(it.game))}, ${fmtMins(it.mins)}) — ${tx("leva {0}", it.owners.join(', '))}`)
    const text = `${tx("🎲 Xogos para {0}", planLabel)}\n${lines.join('\n')}`
    const r = await shareOrCopy(text, { title: tx("Que xogamos?") })
    if (r === 'copied') toast.success(tx("Copiado: pégao no grupo"))
    else if (r === 'failed') toast.error(tx("Non se puido copiar"))
  }

  return (
    <div className="space-y-6 pb-24">
      <div>
        <h1 className="section-title flex items-center gap-2"><Sparkles size={20} /> {tx("Que xogamos?")}</h1>
        <p className="section-subtitle">{tx("Di cantos sodes, canto tempo tedes e quen leva xogos. Xōgun propón.")}</p>
      </div>

      {/* Plan 56.1: proposta para un día de «Cando quedamos?» */}
      {proposeGroup && (
        <div className="rounded-xl border border-green-500/40 bg-green-500/5 px-3 py-2.5 flex items-start gap-2">
          <span aria-hidden="true" className="text-lg leading-none mt-0.5">📅</span>
          <div className="min-w-0 flex-1 text-sm">
            <p>
              <span className="first-letter:uppercase inline-block font-medium">{dayLong(proposeDay)}</span>
              <span className="text-xogun-muted"> · {proposeGroup.emoji} {proposeGroup.name}</span>
            </p>
            <p className="text-xs text-xogun-muted mt-0.5">
              {ownerIds.size === 1 ? tx("Contando con 1 persoa: {0}", members.filter(m => ownerIds.has(m.id)).map(m => m.me ? tx("ti") : m.name).join(', '))
                : tx("Contando con {0} persoas: {1}", ownerIds.size, members.filter(m => ownerIds.has(m.id)).map(m => m.me ? tx("ti") : m.name).join(', '))}
            </p>
            <p className="text-xs text-xogun-muted mt-0.5">{tx("Escolle xogos e toca «Mandar ao grupo»: o día xa vai posto.")}</p>
          </div>
          <button type="button" onClick={() => setProposeDay(null)} className="btn-ghost p-1.5 -m-1 flex-shrink-0" aria-label={tx("Quitar o día")}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* ── O plan ── */}
      <div className="card space-y-5">
        {showRecent && (
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="label">{tx("Como as últimas veces")}</p>
              <button type="button" className="text-[11px] text-xogun-muted hover:text-xogun-text underline-offset-2 hover:underline py-1 px-2 -my-1 -mr-2"
                onClick={async () => { if (await confirmDialog(tx("Esquecer os últimos plans deste móbil?"), { confirmLabel: tx("Esquecer"), cancelLabel: tx("Cancelar") })) forgetRecentPlans(user.id) }}>
                {tx("Esquecer")}
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {recentPlans.map(p => {
                const on = planKey(p) === currentPlanKey && !sessionId && !pastId
                const time = TIME_OPTIONS.find(t => t.mins === p.mins)?.label || fmtMins(p.mins)
                const w = p.weight && p.weight !== 'any' ? WEIGHT_OPTIONS.find(x => x.id === p.weight)?.label : null
                const tagNames = (p.tags || []).map(k => tagInfo[k]?.name).filter(Boolean)
                return (
                  <button key={planKey(p)} type="button" onClick={() => applyPlan(p)} aria-pressed={on}
                    className={`flex-shrink-0 max-w-[230px] rounded-lg border px-3 py-2 text-left transition-colors ${on ? 'border-xogun-accent bg-xogun-accent/10' : 'border-xogun-border hover:border-xogun-accent/50'}`}>
                    <span className="block text-sm truncate">
                      {p.people === 1 ? tx("1 persoa") : tx("{0} persoas", p.people)} · {time}
                    </span>
                    <span className="block text-[11px] text-xogun-muted truncate">{planOwnersLabel(p)}</span>
                    {(w || tagNames.length > 0) && (
                      <span className="block text-[11px] text-xogun-accent truncate">{[w, ...tagNames].filter(Boolean).join(' · ')}</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {sessions.length > 0 && (
          <div>
            <p className="label">{tx("Para unha quedada")}</p>
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {sessions.map(x => {
                const on = sessionId === x.id
                const nBring = Object.keys(bring[x.id] || {}).length
                return (
                  <button key={x.id} type="button" onClick={() => pickSession(x)} aria-pressed={on}
                    className={`flex-shrink-0 max-w-[220px] rounded-lg border px-3 py-2 text-left transition-colors ${on ? 'border-xogun-accent bg-xogun-accent/10' : 'border-xogun-border hover:border-xogun-accent/50'}`}>
                    <span className="block text-xs text-xogun-green truncate first-letter:uppercase">
                      {new Date(x.planned_at).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="block text-sm truncate">{x.title}</span>
                    <span className="block text-[11px] text-xogun-muted">
                      {x.going.length === 1 ? tx("1 persoa") : tx("{0} persoas", x.going.length)}
                      {nBring > 0 && ` · 📦 ${nBring === 1 ? tx("1 xogo levado") : tx("{0} xogos levados", nBring)}`}
                    </span>
                  </button>
                )
              })}
            </div>
            {activeSession && (
              <p className="text-[11px] text-xogun-muted mt-1">
                {tx("Contamos con quen vai e cos seus xogos; os que xa leva alguén saen primeiro (📦).")}
              </p>
            )}
          </div>
        )}

        {pastSessions.length > 0 && (
          <div>
            <p className="label">{tx("Repetir unha quedada")}</p>
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {pastSessions.map(x => {
                const on = pastId === x.id
                return (
                  <button key={x.id} type="button" onClick={() => pickPast(x)} aria-pressed={on}
                    className={`flex-shrink-0 max-w-[220px] rounded-lg border px-3 py-2 text-left transition-colors ${on ? 'border-xogun-accent bg-xogun-accent/10' : 'border-xogun-border hover:border-xogun-accent/50'}`}>
                    <span className="block text-xs text-xogun-muted truncate first-letter:uppercase">
                      {new Date(x.planned_at).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })}
                    </span>
                    <span className="block text-sm truncate">{x.title}</span>
                    <span className="block text-[11px] text-xogun-muted">
                      {x.going.length === 1 ? tx("1 persoa") : tx("{0} persoas", x.going.length)}
                      {x.matches > 0 && ` · ${x.matches === 1 ? tx("1 partida") : tx("{0} partidas", x.matches)}`}
                    </span>
                  </button>
                )
              })}
            </div>
            {activePast && (() => {
              const ids = pastSessionGameIds(activePast, games)
              const shown = ids.filter(id => available.some(it => it.game.id === id)).length
              const missing = ids.length - shown
              return (
                <p className="text-[11px] text-xogun-muted mt-1">
                  {ids.length === 0 ? tx("Contamos coa mesma xente; daquela non se gardaron xogos.")
                    : activePast.playedIds.length ? tx("Mesma xente e marcados os xogos que xogastes ({0}).", shown) : tx("Mesma xente e marcados os xogos daquela quedada ({0}).", shown)}
                  {missing > 0 && ` ${missing === 1 ? tx("1 non o leva ninguén agora.") : tx("{0} non os leva ninguén agora.", missing)}`}
                </p>
              )
            })()}
          </div>
        )}

        <div className="grid sm:grid-cols-[auto_1fr] gap-5">
          <div>
            <p className="label">{tx("Cantos sodes?")}</p>
            <div className="flex items-center gap-2">
              <button className="btn-secondary w-11 h-11 text-lg" onClick={() => setPeople(p => Math.max(1, (Number(p) || 1) - 1))} aria-label={tx("Menos")}>−</button>
              <input className="input w-16 text-center text-lg font-display" type="number" inputMode="numeric" min={1} max={30} aria-label={tx("Persoas")}
                value={people} onChange={e => setPeople(e.target.value)} />
              <button className="btn-secondary w-11 h-11 text-lg" onClick={() => setPeople(p => (Number(p) || 0) + 1)} aria-label={tx("Máis")}>+</button>
            </div>
          </div>
          <div>
            <p className="label">{tx("Canto tempo tedes?")}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TIME_OPTIONS.map(t => (
                <button key={t.mins} onClick={() => setMins(t.mins)}
                  className={`rounded-lg border px-3 py-2 text-left transition-colors ${mins === t.mins ? 'border-xogun-accent bg-xogun-accent/10' : 'border-xogun-border hover:border-xogun-accent/50'}`}>
                  <span className="block text-sm font-medium">{t.label}</span>
                  <span className="block text-[11px] text-xogun-muted">{t.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <p className="label">{tx("De quen son os xogos que podedes levar?")}</p>
          {groups.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {groups.map(g => (
                <button key={g.id} onClick={() => selectGroup(g)}
                  className={`px-3 py-1.5 rounded-lg border text-sm ${groupSelected(g) ? 'border-xogun-accent bg-xogun-accent/15' : 'border-xogun-border text-xogun-muted'}`}>
                  {g.emoji} {g.name} · {g.members.length}
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {members.map(m => (
              <button key={m.id} onClick={() => toggleOwner(m.id)}
                className={`px-3 py-1.5 rounded-full border text-sm transition-colors ${ownerIds.has(m.id) ? 'border-xogun-accent bg-xogun-accent/15 text-xogun-text' : 'border-xogun-border text-xogun-muted'}`}>
                {ownerIds.has(m.id) && '✓ '}{m.me ? `${m.name} ${tx("(eu)")}` : m.name}
              </button>
            ))}
          </div>
          {members.length <= 1 && <p className="text-xogun-muted text-xs mt-1">{tx("Crea ou únete a un grupo (menú → Grupos) para contar cos xogos dos colegas.")}</p>}
        </div>

        <div>
          <p className="label">{tx("Que tipo de xogos?")}</p>
          <div className="flex flex-wrap gap-2">
            {WEIGHT_OPTIONS.map(w => (
              <button key={w.id} onClick={() => setWeight(w.id)}
                className={`px-3 py-1.5 rounded-full border text-sm ${weight === w.id ? 'border-xogun-accent bg-xogun-accent/15' : 'border-xogun-border text-xogun-muted'}`}>
                {w.label}
              </button>
            ))}
            <button onClick={() => { setOnlyFresh(v => !v); setOnlyExplained(false) }} aria-pressed={onlyFresh}
              className={`px-3 py-1.5 rounded-full border text-sm ${onlyFresh ? 'border-emerald-400 bg-emerald-400/15 text-xogun-text' : 'border-xogun-border text-xogun-muted'}`}>
              ✨ {tx("Só sen estrear")}
            </button>
            {(anyWished || onlyWished) && (
              <button onClick={() => setOnlyWished(v => !v)} aria-pressed={onlyWished}
                className={`px-3 py-1.5 rounded-full border text-sm ${onlyWished ? 'border-xogun-accent bg-xogun-accent/15 text-xogun-text' : 'border-xogun-border text-xogun-muted'}`}>
                🎯 {tx("Só os que queredes xogar")}
              </button>
            )}
            {(anyExplained || onlyExplained) && (
              <button onClick={() => { setOnlyExplained(v => !v); setOnlyFresh(false) }} aria-pressed={onlyExplained}
                className={`px-3 py-1.5 rounded-full border text-sm ${onlyExplained ? 'border-xogun-accent bg-xogun-accent/15 text-xogun-text' : 'border-xogun-border text-xogun-muted'}`}>
                🗣️ {tx("Que alguén o saiba explicar")}
              </button>
            )}
          </div>
        </div>

        {(tagCounts.length > 0 || activeTags.size > 0) && (
          <div>
            <p className="label flex items-center gap-1.5"><Tag size={12} /> {tx("Categorías e mecánicas")}
              {activeTags.size > 0 && (
                <button onClick={() => setTagFilter(new Set())} className="ml-auto text-xs text-xogun-muted hover:text-xogun-text flex items-center gap-1 normal-case">
                  <X size={12} /> {tx("Quitar")}
                </button>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              {visibleTags.map(([k, c]) => (
                <button key={k} onClick={() => toggleTag(k)} aria-pressed={activeTags.has(k)}
                  className={`px-3 py-1.5 rounded-full border text-sm ${activeTags.has(k) ? 'border-xogun-accent bg-xogun-accent/15 text-xogun-text' : 'border-xogun-border text-xogun-muted'}`}>
                  {activeTags.has(k) && '✓ '}{tagInfo[k].emoji ? `${tagInfo[k].emoji} ` : ''}{tagInfo[k].name} <span className="text-[11px] opacity-70">{c}</span>
                </button>
              ))}
              {tagCounts.length > TAGS_SHOWN && (
                <button onClick={() => setShowAllTags(v => !v)} className="px-3 py-1.5 text-sm text-xogun-accent">
                  {showAllTags ? tx("Ver menos") : tx("Ver todas ({0})", tagCounts.length)}
                </button>
              )}
            </div>
            {activeTags.size > 1 && <p className="text-xogun-muted text-[11px] mt-1">{tx("Amósanse os xogos que teñen todas as escollidas.")}</p>}
          </div>
        )}
      </div>

      {loading ? <p className="text-xogun-muted text-sm">{tx("Buscando xogos…")}</p> : !ownerIds.size ? (
        <p className="text-xogun-muted text-sm">{tx("Escolle polo menos unha persoa que leve xogos.")}</p>
      ) : (
        <>
          {/* ── Programa para sesións longas ── */}
          {program.length > 1 && (
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h2 className="font-display text-lg text-xogun-accent">{tx("Proposta de programa")}</h2>
                  <p className="text-xogun-muted text-xs">{program.length} {tx("xogos · uns")} {fmtMins(programMins)} de {fmtMins(mins)}{tx(", deixando tempo para explicar e descansar")}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setSeed(s => s + 7)} className="btn-ghost text-xs flex items-center gap-1.5"><Shuffle size={13} /> {tx("Outra proposta")}</button>
                  <button onClick={selectProgram} className="btn-secondary text-xs">{tx("Escoller estes")}</button>
                </div>
              </div>
              <div className="space-y-2">
                {program.map((it, i) => (
                  <GameRow key={it.game.id} item={it} selected={selected.has(it.game.id)} onToggle={toggleSelected} onOpen={setDetail} onExplain={openExplainer} tagInfo={tagInfo} activeTags={activeTags}
                    extra={<span className="text-xogun-muted text-xs flex-shrink-0">{i === 0 && mins >= 180 && it.mins >= mins * 0.25 ? tx("Principal") : `${i + 1}.º`}</span>} />
                ))}
              </div>
            </section>
          )}

          {/* ── Todos xuntos ── */}
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-display text-lg text-xogun-accent">{tx("Para xogar os {0} xuntos", n)}</h2>
              {together.length >= 2 && (
                <button onClick={() => setSurprise(true)} className="btn-secondary text-xs flex items-center gap-1.5">
                  <Shuffle size={13} /> {tx("Sorpréndeme")}
                </button>
              )}
            </div>
            {together.length ? (
              <div className="space-y-2">
                {together.map(it => <GameRow key={it.game.id} item={it} selected={selected.has(it.game.id)} onToggle={toggleSelected} onOpen={setDetail} onExplain={openExplainer} tagInfo={tagInfo} activeTags={activeTags} />)}
              </div>
            ) : (
              <p className="text-xogun-muted text-sm">{tx("Ningún xogo encaixa con")} {n} {tx("persoas en")} {fmtMins(mins)}{weight !== 'any' || activeTags.size || onlyFresh || onlyWished || onlyExplained ? tx(" con ese tipo de xogo") : ''}.</p>
            )}
            {unknownTime > 0 && <p className="text-xogun-muted text-[11px]">{unknownTime} {tx("sen duración na ficha: revísaa por se acaso.")}</p>}
          </section>

          {/* ── Dúas mesas ── */}
          {split && splitGames.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-display text-lg text-xogun-accent flex items-center gap-2"><Split size={16} /> {tx("Se vos dividides en dúas mesas (")}{split[0]} e {split[1]})</h2>
              <div className="space-y-2">
                {splitGames.map(it => <GameRow key={it.game.id} item={it} selected={selected.has(it.game.id)} onToggle={toggleSelected} onOpen={setDetail} onExplain={openExplainer} tagInfo={tagInfo} activeTags={activeTags} />)}
              </div>
            </section>
          )}
        </>
      )}

      {/* ── Barra da selección ── */}
      {selectedItems.length > 0 && (
        <div className="fixed bottom-[60px] md:bottom-0 inset-x-0 z-40 bg-xogun-surface border-t border-xogun-border shadow-2xl">
          {selectedPlaces.length > 0 && (
            <p className="max-w-7xl mx-auto px-4 pt-2 text-[11px] text-xogun-muted line-clamp-2"
              title={selectedPlaces.map(p => `${p.name}: ${p.games.join(', ')}`).join(' · ')}>
              📍 {selectedPlaces.length === 1
                ? tx("Os teus están en «{0}»: {1}", selectedPlaces[0].name, selectedPlaces[0].games.join(', '))
                : selectedPlaces.map((p, i) => <span key={p.name}>{i > 0 && ' · '}<b className="text-xogun-text font-medium">{p.name}</b>: {p.games.join(', ')}</span>)}
            </p>
          )}
          {unexplained.length > 0 && (
            <p className="max-w-7xl mx-auto px-4 pt-2 text-[11px] text-xogun-muted line-clamp-2" title={unexplained.join(', ')}>
              🗣️ {tx("Ninguén de vós xogou aínda: {0} · mirade «Como se xoga» na ficha", unexplained.join(', '))}
            </p>
          )}
          {noGuide.length > 0 && (
            <p className="max-w-7xl mx-auto px-4 pt-2 text-[11px] text-xogun-muted line-clamp-2">
              📖 {tx("Sen explicación nin vídeo:")}{' '}
              {noGuide.map((it, i) => (
                <span key={it.game.id}>{i > 0 && ', '}
                  <button type="button" onClick={() => setWriting(it.game)}
                    className="underline decoration-dotted underline-offset-2 text-xogun-text hover:text-xogun-accent"
                    aria-label={tx("Escribir a explicación de {0}", it.game.name)}>{it.game.name}</button>
                </span>
              ))}
              {' · '}{tx("tócao para escribila")}
            </p>
          )}
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-2 flex-wrap">
            <span className="text-sm flex-1 min-w-[120px]">{selectedItems.length === 1 ? tx("1 escollido") : tx("{0} escollidos", selectedItems.length)}</span>
            <button onClick={() => setSelected(new Set())} className="btn-ghost text-xs">{tx("Limpar")}</button>
            <button onClick={copyText} className="btn-secondary text-xs flex items-center gap-1.5">
              {canNativeShare() ? <><Share2 size={13} /> {tx("Compartir")}</> : <><Copy size={13} /> {tx("Copiar")}</>}
            </button>
            {groups.length > 0 && (
              <button onClick={() => setSending(true)} className="btn-secondary text-xs flex items-center gap-1.5"><Send size={13} /> {tx("Mandar ao grupo")}</button>
            )}
            <button onClick={sendToNight} className="btn-secondary text-xs flex items-center gap-1.5"><Moon size={13} /> {tx("Orde da noite")}</button>
            <button onClick={saveAsList} disabled={saving} className="btn-primary text-xs flex items-center gap-1.5 disabled:opacity-50"><ListPlus size={13} /> {tx("Gardar como lista")}</button>
          </div>
        </div>
      )}

      {sending && (
        <SendToGroupModal groups={groups} defaultGroupId={defaultGroupId} defaultTitle={planLabel}
          defaultPlayOn={proposeGroup && (!defaultGroupId || defaultGroupId === proposeGroup.id) ? proposeDay : ''}
          items={selectedItems} onClose={() => setSending(false)} onSend={sendToGroup} />
      )}

      {surprise && (
        <SurprisePick items={together} selected={selected} fmtMins={fmtMins} playersLabel={playersLabel}
          onClose={() => setSurprise(false)} onOpen={setDetail}
          onChoose={id => setSelected(prev => new Set(prev).add(id))} />
      )}

      {detail && <GameDetail game={detail} onClose={() => setDetail(null)} canEdit={false} />}
      {player && (
        <Suspense fallback={null}>
          <ExplainerPlayer game={player} onClose={() => setPlayer(null)} />
        </Suspense>
      )}
      {writing && (
        <Suspense fallback={null}>
          <GameForm game={writing} focusGuide onClose={() => setWriting(null)} onSaved={() => guideSaved(writing.id)} />
        </Suspense>
      )}
    </div>
  )
}
