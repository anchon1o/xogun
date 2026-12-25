import { useEffect } from 'react'
import { BookOpen, Check, Loader2, Play, Sprout, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { useGameSession } from '../../contexts/GameSessionContext'
import { useToolState } from '../../hooks/useToolState'
import { fetchFirstTimers, playersKey, FIRST_TIME_EVENT } from '../../lib/firstTime'
import { hasVideo } from '../../lib/missingGuides'
import { hasExplainer, explainerSeconds, fmtDuration, localizeGuide } from '../collection/explainer'
import { useExplainerLauncher } from '../collection/useExplainerLauncher'
import { tx } from '../../i18n'

/**
 * Plan 42.1 · En Ferramentas, se a sesión ten un xogo que algún dos xogadores aínda non
 * xogou: «Primeira vez para: Ana» e «📖 Explicar», que abre «Como se xoga» a pantalla
 * completa (ExplainerPlayer) para lela xuntos. Sen explicación pero con vídeo, «Ver o
 * vídeo» abre a Guía (`onGuide`). Gárdase na sesión (`useToolState('firstTime')`):
 * { gameId, players, names, secs, video, hidden, explained }. A X agóchao nesta sesión.
 */
const GUIDE_FIELDS = ['guide_theme', 'guide_goal', 'guide_setup', 'guide_turn', 'guide_end', 'guide_tips']
const GUIDE_COLUMNS = ['id', 'videos', ...GUIDE_FIELDS, ...GUIDE_FIELDS.map(f => `${f}_es`)].join(', ')

export default function FirstTimeBanner({ onGuide }) {
  const { user, profile } = useAuth()
  const session = useGameSession()
  const [state, setState] = useToolState('firstTime', null)
  const game = session?.game
  const names = (session?.players || []).map(p => p.name)
  const pKey = playersKey(names)

  const { open, opening, player } = useExplainerLauncher({
    onFallback: () => onGuide?.(),
    onClosed: () => setState(s => (s ? { ...s, explained: true } : s)),
  })

  // Plan 42.2: gardada a primeira partida, xa non hai «primeira vez» nesta sesión
  useEffect(() => {
    const onDone = e => { if (e.detail === session?.sessionId) setState(s => (s ? { ...s, names: [] } : s)) }
    window.addEventListener(FIRST_TIME_EVENT, onDone)
    return () => window.removeEventListener(FIRST_TIME_EVENT, onDone)
  }, [session?.sessionId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!user || !game?.id || !names.length) return
    if (state && state.gameId === game.id && state.players === pKey) return
    let alive = true
    ;(async () => {
      try {
        const [firstTimers, { data: guide }] = await Promise.all([
          fetchFirstTimers(game.id, names, { id: user.id, display_name: profile?.display_name, email: user.email }),
          supabase.from('games').select(GUIDE_COLUMNS).eq('id', game.id).maybeSingle(),
        ])
        if (!alive) return
        const g = guide ? localizeGuide(guide) : null
        setState(prev => ({
          gameId: game.id,
          players: pKey,
          names: firstTimers,
          secs: g && hasExplainer(g) ? explainerSeconds(g) : null,
          video: hasVideo(guide),
          // Se só cambian os xogadores do mesmo xogo, respéctase o que xa se fixo
          hidden: prev?.gameId === game.id ? !!prev.hidden : false,
          explained: prev?.gameId === game.id ? !!prev.explained : false,
        }))
      } catch { /* sen rede: non se amosa */ }
    })()
    return () => { alive = false }
  }, [user?.id, game?.id, pKey]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!state || state.gameId !== game?.id || state.hidden || !state.names?.length) return player
  const everyone = state.names.length === names.filter(Boolean).length && names.length > 1
  const who = everyone ? tx("Primeira vez para todos") : tx("Primeira vez para: {0}", state.names.join(', '))

  return (
    <div className="mb-3 rounded-xl border border-xogun-accent/40 bg-xogun-accent/10 px-3 py-2.5" role="status">
      <div className="flex items-start gap-2">
        <Sprout size={16} className="text-xogun-accent flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">{who}</p>
          <p className="text-[11px] text-xogun-muted">
            {state.explained ? tx("✓ Explicación vista. Se algo non queda claro, apuntádeo ao rematar.")
              : state.secs != null ? tx("Lede xuntos «Como se xoga» de {0} antes de empezar (uns {1}).", game.name, fmtDuration(state.secs))
              : state.video ? tx("{0} non ten explicación curta, pero ten vídeo.", game.name)
              : tx("{0} aínda non ten explicación: que o explique quen o coñeza.", game.name)}
          </p>
          {(state.secs != null || state.video) && (
            <div className="flex gap-2 mt-2">
              {state.secs != null ? (
                <button type="button" onClick={() => open(game)} disabled={!!opening}
                  className={`flex items-center gap-1.5 text-xs px-3 min-h-[36px] rounded-lg border transition-colors ${state.explained
                    ? 'border-xogun-border text-xogun-muted hover:border-xogun-accent/50'
                    : 'border-xogun-accent/60 bg-xogun-accent/20 text-xogun-text hover:border-xogun-accent'}`}>
                  {opening ? <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                    : state.explained ? <Check size={13} className="text-xogun-accent" aria-hidden="true" />
                    : <BookOpen size={13} className="text-xogun-accent" aria-hidden="true" />}
                  {state.explained ? tx("Ver outra vez") : tx("Explicar")}
                </button>
              ) : (
                <button type="button" onClick={() => onGuide?.()}
                  className="flex items-center gap-1.5 text-xs px-3 min-h-[36px] rounded-lg border border-xogun-accent/60 bg-xogun-accent/20 hover:border-xogun-accent transition-colors">
                  <Play size={13} className="text-xogun-accent" aria-hidden="true" /> {tx("Ver o vídeo")}
                </button>
              )}
            </div>
          )}
        </div>
        <button type="button" onClick={() => setState(s => (s ? { ...s, hidden: true } : s))} aria-label={tx("Agochar o aviso de primeira vez")}
          className="text-xogun-muted hover:text-xogun-text flex-shrink-0 p-1.5 -m-1.5"><X size={14} /></button>
      </div>
      {player}
    </div>
  )
}
