import { useEffect, useState } from 'react'
import { WifiOff, Wifi } from 'lucide-react'
import { tx } from '../../i18n'

// Franxa fina baixo a cabeceira cando o móbil queda sen rede (na mesa pasa a miúdo).
// As ferramentas seguen funcionando (gárdanse no dispositivo) e «Rematar partida» do Marcador
// pon a partida en cola (lib/pendingMatches); o resto do que vai á base de datos non se garda.
// Ao volver a rede, «Conexión recuperada» uns segundos.
export default function OfflineBanner() {
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine !== false)
  const [back, setBack] = useState(false)

  useEffect(() => {
    let timer
    const goOff = () => { clearTimeout(timer); setBack(false); setOnline(false) }
    const goOn = () => {
      setOnline(true)
      setBack(true)
      clearTimeout(timer)
      timer = setTimeout(() => setBack(false), 3000)
    }
    window.addEventListener('offline', goOff)
    window.addEventListener('online', goOn)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('offline', goOff)
      window.removeEventListener('online', goOn)
    }
  }, [])

  return (
    <div role="status" aria-live="polite">
      {!online && (
        <div className="bg-xogun-red/15 border-t border-xogun-red/40 text-xogun-text text-xs px-4 py-1.5
                        flex items-center justify-center gap-2 text-center">
          <WifiOff size={14} className="text-xogun-red shrink-0" aria-hidden="true" />
          <span>{tx("Sen conexión: as ferramentas funcionan e as partidas do Marcador gárdanse no móbil; o resto non se garda")}</span>
        </div>
      )}
      {online && back && (
        <div className="bg-xogun-accent/10 border-t border-xogun-accent/30 text-xogun-text text-xs px-4 py-1.5
                        flex items-center justify-center gap-2">
          <Wifi size={14} className="text-xogun-accent shrink-0" aria-hidden="true" />
          <span>{tx("Conexión recuperada")}</span>
        </div>
      )}
    </div>
  )
}
