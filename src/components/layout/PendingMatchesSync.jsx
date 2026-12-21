import { useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { flushPendingMatches, getPendingMatches } from '../../lib/pendingMatches'
import { tx } from '../../i18n'

// Sobe as partidas do Marcador gardadas sen rede (17.1): ao abrir a app, ao volver
// a conexión, ao volver á pestana e cada minuto mentres quede algunha pendente.
export default function PendingMatchesSync() {
  const { user } = useAuth()
  const toast = useToast()
  const userId = user?.id

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    async function sync() {
      if (cancelled || !getPendingMatches(userId).length) return
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return
      const { saved } = await flushPendingMatches(userId)
      if (cancelled || !saved.length) return
      toast.success(saved.length === 1
        ? tx("A partida gardada sen rede xa está en Partidas")
        : tx("As {0} partidas gardadas sen rede xa están en Partidas", saved.length))
    }
    const onVisible = () => { if (document.visibilityState === 'visible') sync() }
    sync()
    window.addEventListener('online', sync)
    document.addEventListener('visibilitychange', onVisible)
    const timer = setInterval(sync, 60000)
    return () => {
      cancelled = true
      clearInterval(timer)
      window.removeEventListener('online', sync)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [userId])

  return null
}
