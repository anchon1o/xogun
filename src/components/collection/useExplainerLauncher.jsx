import { useState, useCallback, Suspense } from 'react'
import lazyPage from '../../lib/lazyPage'
import { fetchFullGame } from '../../hooks/useGames'
import { hasExplainer, localizeGuide } from './explainer'

const ExplainerPlayer = lazyPage(() => import('./ExplainerPlayer'))

/**
 * Plan 41 · Abrir a explicación «Como se xoga» dun xogo das listas alí mesmo.
 * Completa o xogo (`fetchFullGame`), localízao e abre `ExplainerPlayer` (lazyPage).
 * Se ao final non ten explicación, chama `onFallback(game)` (p. ex. abrir a ficha).
 * Devolve `{ open, opening, player }`: `player` hai que pintalo no compoñente.
 * `onClosed(game)` chámase ao pechar o reprodutor.
 */
export function useExplainerLauncher({ onFallback, onClosed } = {}) {
  const [game, setGame] = useState(null)
  const [opening, setOpening] = useState(null) // id do xogo que se está completando

  const open = useCallback(async (g) => {
    if (!g || opening) return
    setOpening(g.id)
    try {
      const { data, error } = await fetchFullGame(g)
      const full = localizeGuide(data)
      if (!error && hasExplainer(full)) setGame(full)
      else onFallback?.(g)
    } finally {
      setOpening(null)
    }
  }, [opening, onFallback])

  const close = () => {
    const g = game
    setGame(null)
    if (g) onClosed?.(g)
  }

  const player = game ? (
    <Suspense fallback={null}>
      <ExplainerPlayer game={game} onClose={close} />
    </Suspense>
  ) : null

  return { open, opening, player }
}
