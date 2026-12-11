import { lazy } from 'react'
import { tx } from '../i18n'

// Carga unha páxina só cando se abre (React.lazy).
// Se o anaco xa non existe (houbo un despregue novo mentres a app estaba aberta), recarga a páxina
// unha vez para coller a versión nova; se volve fallar, deixa pasar o erro.
const FLAG = 'xogun.chunkReload'

export default function lazyPage(load) {
  return lazy(() => load().then(
    mod => { try { sessionStorage.removeItem(FLAG) } catch {} ; return mod },
    err => {
      let tried = false
      try { tried = sessionStorage.getItem(FLAG) === '1'; sessionStorage.setItem(FLAG, '1') } catch {}
      if (!tried && navigator.onLine !== false) {
        window.location.reload()
        return new Promise(() => {})   // agarda á recarga sen amosar erro
      }
      throw err
    }
  ))
}

// Aviso mentres se descarga a páxina (dentro do Layout, sen tapar o menú)
export function PageLoading() {
  return (
    <div className="flex items-center justify-center py-16" role="status" aria-live="polite">
      <span className="w-6 h-6 rounded-full border-2 border-xogun-border border-t-xogun-accent animate-spin" aria-hidden="true" />
      <span className="sr-only">{tx("Cargando…")}</span>
    </div>
  )
}
