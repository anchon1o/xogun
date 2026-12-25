import { useEffect, useState, useCallback } from 'react'
import { BookOpen, Check, Play, Loader2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { GAME_LIST_COLUMNS } from '../../hooks/useGames'
import { tx, locale } from '../../i18n'
import { fetchUpcomingSessionGames } from '../../lib/upcomingSessions'
import { hasVideo } from '../../lib/missingGuides'
import { fetchPlayedBy } from '../../lib/explainers'
import { hasExplainer, explainerSeconds, fmtDuration, localizeGuide } from '../collection/explainer'
import { useExplainerLauncher } from '../collection/useExplainerLauncher'

/**
 * Plan 41.1 · «Para ler antes da quedada» (Inicio, debaixo de «Explicacións que faltan»):
 * os xogos das próximas quedadas (as mesmas: creaches ou vas, de 4 h antes a 21 días) que
 * ti aínda non xogaches (veces xogado nin partida rematada visible, igual ca «Pode
 * explicalo») e que teñen explicación «Como se xoga» ou vídeo. «Ler» abre a explicación
 * alí mesmo (ExplainerPlayer); «Vídeo» abre a ficha. As xa lidas lémbranse no móbil
 * (`xogun.guideRead`, 300 últimas) e van ao final con «✓ Lida». Sen nada, non sae.
 */
const AHEAD_DAYS = 21
const SHOWN = 4
const READ_KEY = 'xogun.guideRead'
const GUIDE_FIELDS = ['guide_theme', 'guide_goal', 'guide_setup', 'guide_turn', 'guide_end', 'guide_tips']
const GUIDE_COLUMNS = ['id', ...GUIDE_FIELDS, ...GUIDE_FIELDS.map(f => `${f}_es`)].join(', ')

function readList() {
  try { const v = JSON.parse(localStorage.getItem(READ_KEY) || '[]'); return Array.isArray(v) ? v : [] } catch { return [] }
}
function markRead(id) {
  try {
    const list = readList().filter(x => x !== id)
    list.push(id)
    localStorage.setItem(READ_KEY, JSON.stringify(list.slice(-300)))
  } catch { /* sen almacenamento */ }
}

function fmtWhen(iso) {
  return new Date(iso).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function ReadBeforeSession({ userId, myName, onOpen }) {
  const [items, setItems] = useState([]) // [{ game, session, secs | null }]
  const [read, setRead] = useState(() => new Set(readList()))
  const [all, setAll] = useState(false)

  const onClosed = useCallback(g => { markRead(g.id); setRead(new Set(readList())) }, [])
  const { open, opening, player } = useExplainerLauncher({ onFallback: onOpen, onClosed })

  useEffect(() => {
    if (!userId) return
    let alive = true
    ;(async () => {
      try {
        const sessionOf = await fetchUpcomingSessionGames(userId, AHEAD_DAYS)
        const gameIds = Object.keys(sessionOf)
        if (!gameIds.length) { if (alive) setItems([]); return }
        const [{ data: games, error }, { data: guides, error: gErr }, played] = await Promise.all([
          supabase.from('games').select(GAME_LIST_COLUMNS).in('id', gameIds),
          supabase.from('games').select(GUIDE_COLUMNS).in('id', gameIds),
          fetchPlayedBy(gameIds, [{ id: userId, name: myName }]),
        ])
        if (!alive) return
        if (error || gErr) { setItems([]); return }
        const guideOf = Object.fromEntries((guides || []).map(g => [g.id, localizeGuide(g)]))
        setItems((games || [])
          .filter(g => !(played[g.id] || []).length)
          .map(g => {
            const guide = guideOf[g.id]
            return { game: g, session: sessionOf[g.id], secs: guide && hasExplainer(guide) ? explainerSeconds(guide) : null }
          })
          .filter(it => it.secs != null || hasVideo(it.game))
          .sort((a, b) => a.session.planned_at.localeCompare(b.session.planned_at) || a.game.name.localeCompare(b.game.name)))
      } catch {
        if (alive) setItems([])
      }
    })()
    return () => { alive = false }
  }, [userId, myName])

  if (!items.length) return null
  // As lidas ao final (orde estable dentro de cada grupo)
  const ordered = [...items.filter(it => !read.has(it.game.id)), ...items.filter(it => read.has(it.game.id))]
  const pending = items.length - items.filter(it => read.has(it.game.id)).length
  const shown = all || ordered.length <= SHOWN + 1 ? ordered : ordered.slice(0, SHOWN)

  return (
    <section className="card p-4" aria-labelledby="read-before-title">
      <h2 id="read-before-title" className="text-sm font-medium mb-1 flex items-center gap-2">
        <BookOpen size={14} className="text-xogun-accent" aria-hidden="true" /> {tx("Para ler antes da quedada")}
      </h2>
      <p className="text-[11px] text-xogun-muted mb-2">
        {pending === 0 ? tx("Xa liches todas. Boa partida!")
          : pending === 1 ? tx("1 xogo da quedada que aínda non xogaches. Lelo antes axiliza a explicación na mesa.")
          : tx("{0} xogos da quedada que aínda non xogaches. Lelos antes axiliza a explicación na mesa.", pending)}
      </p>
      <ul className="space-y-1">
        {shown.map(({ game, session, secs }) => {
          const done = read.has(game.id)
          return (
            <li key={game.id} className="flex items-center gap-3">
              <button type="button" onClick={() => onOpen?.(game)}
                className={`flex-1 min-w-0 flex items-center gap-3 -ml-2 pl-2 py-2 rounded-lg hover:bg-xogun-surface transition-colors text-left ${done ? 'opacity-70' : ''}`}>
                {game.images?.[0]
                  ? <img src={game.images[0]} alt="" loading="lazy" decoding="async" className="w-9 h-9 rounded object-cover flex-shrink-0" />
                  : <span className="w-9 h-9 rounded bg-xogun-surface flex items-center justify-center flex-shrink-0" aria-hidden="true">🎲</span>}
                <span className="flex-1 min-w-0">
                  <span className="block text-sm truncate">{game.name}</span>
                  <span className="block text-[11px] truncate">
                    <span className="text-xogun-green first-letter:uppercase inline-block">{fmtWhen(session.planned_at)}</span>
                    {done
                      ? <span className="text-xogun-accent"> · ✓ {tx("Lida")}</span>
                      : secs != null && <span className="text-xogun-muted"> · {tx("uns {0}", fmtDuration(secs))}</span>}
                  </span>
                </span>
              </button>
              {secs != null ? (
                <button type="button" onClick={() => open(game)} disabled={!!opening}
                  aria-label={done ? tx("Ler outra vez a explicación de {0}", game.name) : tx("Ler a explicación de {0}", game.name)}
                  className={`flex items-center gap-1 text-xs px-3 min-h-[36px] rounded-lg border flex-shrink-0 transition-colors ${done ? 'border-xogun-border text-xogun-muted hover:border-xogun-accent/50' : 'border-xogun-accent/60 bg-xogun-accent/15 text-xogun-text hover:border-xogun-accent'}`}>
                  {opening === game.id
                    ? <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                    : done ? <Check size={13} className="text-xogun-accent" aria-hidden="true" /> : <BookOpen size={13} className="text-xogun-accent" aria-hidden="true" />}
                  {done ? tx("Outra vez") : tx("Ler")}
                </button>
              ) : (
                <button type="button" onClick={() => onOpen?.(game)}
                  aria-label={tx("Ver o vídeo de {0}", game.name)}
                  className="flex items-center gap-1 text-xs px-3 min-h-[36px] rounded-lg border border-xogun-border text-xogun-muted hover:border-xogun-accent/50 flex-shrink-0 transition-colors">
                  <Play size={13} className="text-xogun-accent" aria-hidden="true" /> {tx("Vídeo")}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {shown.length < ordered.length && (
        <button type="button" onClick={() => setAll(true)} className="btn-ghost text-xs mt-1">{tx("Ver {0} máis", ordered.length - shown.length)}</button>
      )}
      {player}
    </section>
  )
}
