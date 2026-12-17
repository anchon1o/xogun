// Compartir texto desde o móbil: abre o menú do sistema (WhatsApp, Telegram…)
// con navigator.share; no ordenador, ou se o navegador non o ten, cópiao.
// Devolve 'shared' | 'copied' | 'cancelled' | 'failed'.

export function canNativeShare() {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false
  // Só en pantallas táctiles: no ordenador é máis cómodo copiar e pegar
  try { return window.matchMedia('(pointer: coarse)').matches } catch { return false }
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Navegadores vellos ou sen permiso: textarea temporal
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch { return false }
  }
}

export async function shareOrCopy(text, { title } = {}) {
  if (canNativeShare()) {
    try {
      await navigator.share(title ? { title, text } : { text })
      return 'shared'
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled'
      // Outro erro (permiso, datos non admitidos): copiar
    }
  }
  return (await copyText(text)) ? 'copied' : 'failed'
}
