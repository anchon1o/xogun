import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Moon, RefreshCw, Play, Users, Clock } from 'lucide-react'
import { useGameSession } from '../../contexts/GameSessionContext'
import { confirmDialog } from '../shared/ConfirmHost'
import { tx } from '../../i18n'

// Plan 51.2: «Para esta noite» (Inicio). Unha suxestión rápida da túa colección para
// poucas persoas e pouco tempo, con «Outro» e «Xogar» (abre o Marcador en Ferramentas).
const KEY = 'xogun.tonight'
export const TONIGHT_MAX_MINS = 60
const PEOPLE = [2, 3, 4]

function loadPeople() {
  try { const n = JSON.parse(localStorage.getItem(KEY) || 'null')?.people; return PEOPLE.includes(n) ? n : 2 } catch { return 2 }
}
function savePeople(n) {
  try { localStorage.setItem(KEY, JSON.stringify({ people: n })) } catch { /* nada */ }
}

function gameMins(g) {
  if (g.min_duration && g.max_duration) return Math.round((g.min_duration + g.max_duration) / 2)
  return g.min_duration || g.max_duration || null
}
function fitsPlayers(g, n) {
  return (!g.min_players || g.min_players <= n) && (!g.max_players || g.max_players >= n)
}
function seeded(seed) {
  let s = seed >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return (s + 1) / 4294967297 }
}
function daySeed() {
  const d = new Date()
  return d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate()
}

/**
 * Candidatos: «Teño»/favorito na casa (non prestados), sen expansións, que admitan N
 * persoas e con duración coñecida ≤ 60 min. Orde ao chou do día, con máis peso para
 * os que tes mellor valorados (nota²; sen nota conta 6) e os favoritos.
 */
export function tonightCandidates(collection, people, seed = daySeed()) {
  const rnd = seeded(seed + people * 7919)
  const list = []
  for (const x of collection || []) {
    const g = x.games
    if (!g || !['owned', 'favorite'].includes(x.status) || x.loaned_to || g.base_game_id) continue
    const mins = gameMins(g)
    if (!mins || mins > TONIGHT_MAX_MINS || !fitsPlayers(g, people)) continue
    const rating = Number(x.personal_rating) || 6
    const w = rating * rating * (x.status === 'favorite' ? 1.5 : 1)
    list.push({ entry: x, game: g, mins, key: Math.pow(rnd(), 1 / w) })
  }
  return list.sort((a, b) => b.key - a.key)
}

export default function TonightPick({ collection, myName, onOpen }) {
  const navigate = useNavigate()
  const gameSession = useGameSession()
  const [people, setPeople] = useState(loadPeople)
  const [index, setIndex] = useState(0)
  const list = useMemo(() => tonightCandidates(collection, people), [collection, people])

  if (!list.length) return null
  const pick = list[index % list.length]
  const g = pick.game

  function choosePeople(n) {
    setPeople(n)
    setIndex(0)
    savePeople(n)
  }

  async function play() {
    if (gameSession?.hasActiveSession && !(await confirmDialog(tx("Hai unha sesión aberta en Ferramentas. Empezar esta no seu lugar?"), { confirmLabel: tx("Empezar"), cancelLabel: tx("Cancelar") }))) return
    const names = [myName || tx("Xogador {0}", 1)]
    for (let i = 2; i <= people; i++) names.push(tx("Xogador {0}", i))
    const sid = gameSession.startSession({ id: g.id, name: g.name, images: g.images || [] }, names)
    // Abrir directamente co Marcador (igual ca «Xogar outra vez» en Partidas)
    try { localStorage.setItem('xogun.tools.active', JSON.stringify({ sid, ids: ['scoreboard'] })) } catch { /* sen almacenamento */ }
    navigate('/ferramentas')
  }

  const rating = Number(pick.entry.personal_rating) || null
  const players = g.min_players && g.max_players && g.min_players !== g.max_players ? `${g.min_players}–${g.max_players}` : `${g.min_players || g.max_players || '?'}`

  return (
    <section className="card p-4" aria-labelledby="tonight-title">
      <div className="flex items-start justify-between gap-2 mb-2">
        <h2 id="tonight-title" className="text-sm font-medium flex items-center gap-2">
          <Moon size={14} className="text-xogun-accent" aria-hidden="true" /> {tx("Para esta noite")}
        </h2>
        <div className="flex gap-1" role="group" aria-label={tx("Cantos sodes?")}>
          {PEOPLE.map(n => (
            <button key={n} type="button" onClick={() => choosePeople(n)} aria-pressed={people === n}
              aria-label={tx("{0} persoas", n)}
              className={`min-w-[32px] h-7 px-2 rounded-full border text-xs ${people === n ? 'border-xogun-accent bg-xogun-accent/15 text-xogun-text' : 'border-xogun-border text-xogun-muted'}`}>
              {n}
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-xogun-muted mb-3">
        {tx("Un xogo da túa colección para {0} persoas en menos dunha hora.", people)}
      </p>
      <div className="flex gap-3 items-center">
        <button type="button" onClick={() => onOpen?.(g)}
          className="w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden bg-xogun-surface border border-xogun-border hover:border-xogun-accent transition-colors"
          aria-label={tx("Ver a ficha de {0}", g.name)}>
          {g.images?.[0]
            ? <img src={g.images[0]} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
            : <span className="w-full h-full flex items-center justify-center text-3xl" aria-hidden="true">🎲</span>}
        </button>
        <div className="min-w-0 flex-1">
          <p className="font-medium truncate">{g.name}</p>
          <p className="text-[11px] text-xogun-muted flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
            <span className="flex items-center gap-1"><Users size={11} aria-hidden="true" />{tx("{0} xog.", players)}</span>
            <span className="flex items-center gap-1"><Clock size={11} aria-hidden="true" />{tx("{0} min", pick.mins)}</span>
            {rating && <span>★ {rating}</span>}
            {!(pick.entry.times_played > 0) && <span className="text-emerald-400">✨ {tx("Sen estrear")}</span>}
          </p>
          <div className="flex gap-2 mt-2">
            <button type="button" onClick={play} className="btn-primary text-xs px-3 py-1.5 flex items-center gap-1">
              <Play size={12} aria-hidden="true" /> {tx("Xogar")}
            </button>
            {list.length > 1 && (
              <button type="button" onClick={() => setIndex(i => i + 1)} className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1">
                <RefreshCw size={12} aria-hidden="true" /> {tx("Outro")}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
