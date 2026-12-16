import { loadLang } from './i18n'
import './index.css'

// O dicionario do castelán (~90 KB) só se descarga se a app está en castelán.
// O resto da app (boot.jsx) agárdao, porque moitas constantes usan tx() ao cargar.
// vite.config.js precarga boot.jsx desde index.html, así que non hai espera extra.
// Se o anaco xa non existe (despregue novo), recarga unha vez (igual ca lazyPage).
const FLAG = 'xogun.chunkReload'
loadLang()
  .then(() => import('./boot.jsx'))
  .then(() => { try { sessionStorage.removeItem(FLAG) } catch {} })
  .catch(err => {
    let tried = false
    try { tried = sessionStorage.getItem(FLAG) === '1'; sessionStorage.setItem(FLAG, '1') } catch {}
    if (!tried && navigator.onLine !== false) window.location.reload()
    else throw err
  })
