import { useEffect } from 'react'

// Mantén a pantalla acesa mentres o compoñente estea montado (ferramentas de partida).
// O navegador solta o bloqueo ao ocultar a pestana, así que se pide de novo ao volver.
export function useWakeLock(active = true) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock = null
    let cancelled = false

    async function request() {
      try {
        if (document.visibilityState !== 'visible' || cancelled) return
        lock = await navigator.wakeLock.request('screen')
      } catch { /* sen permiso ou batería baixa: non pasa nada */ }
    }
    function onVisibility() { if (document.visibilityState === 'visible') request() }

    request()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      lock?.release?.().catch(() => {})
    }
  }, [active])
}
