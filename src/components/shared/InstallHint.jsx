import { useEffect, useState } from 'react'
import { Download, Share, X, SquarePlus } from 'lucide-react'
import { tx } from '../../i18n'

// Plan 2.2: aviso discreto «Instalar Xōgun» no inicio.
// Android/Chrome: usa o evento beforeinstallprompt capturado en index.html (window.__xogunInstall).
// iPhone/iPad (Safari): non hai evento, amósanse as instrucións «Compartir → Engadir á pantalla de inicio».
// Non aparece se xa se abre como app instalada nin durante 30 días despois de «Agora non».
const KEY = 'xogun.installHint.hiddenUntil'
const DAYS = 30

function isStandalone() {
  try {
    return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
  } catch { return false }
}

function isIOS() {
  const ua = navigator.userAgent || ''
  return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function hiddenNow() {
  try { return Number(localStorage.getItem(KEY) || 0) > Date.now() } catch { return false }
}

export default function InstallHint() {
  const [prompt, setPrompt] = useState(() => (typeof window !== 'undefined' ? window.__xogunInstall || null : null))
  const [hidden, setHidden] = useState(() => isStandalone() || hiddenNow())
  const [showIOS, setShowIOS] = useState(false)
  const ios = typeof navigator !== 'undefined' && isIOS()

  useEffect(() => {
    const update = () => setPrompt(window.__xogunInstall || null)
    window.addEventListener('xogun-install-ready', update)
    return () => window.removeEventListener('xogun-install-ready', update)
  }, [])

  if (hidden || (!prompt && !ios)) return null

  const dismiss = () => {
    try { localStorage.setItem(KEY, String(Date.now() + DAYS * 864e5)) } catch {}
    setHidden(true)
  }

  const install = async () => {
    if (!prompt) { setShowIOS(v => !v); return }
    try {
      prompt.prompt()
      const choice = await prompt.userChoice
      window.__xogunInstall = null
      setPrompt(null)
      if (choice?.outcome === 'accepted') setHidden(true)
    } catch { /* o navegador pode negarse se xa se usou o evento */ }
  }

  return (
    <section className="card p-3 border-xogun-accent/30" aria-label={tx("Instalar Xōgun")}>
      <div className="flex items-center gap-3">
        <img src="/icons/icon-192.png" alt="" className="w-10 h-10 rounded-xl flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">{tx("Instalar Xōgun")}</p>
          <p className="text-xs text-xogun-muted">{tx("Ábrea desde a pantalla de inicio, a pantalla completa e aínda sen rede.")}</p>
        </div>
        <button onClick={install} className="btn-primary text-xs px-3 py-2 min-h-[40px] flex items-center gap-1.5 flex-shrink-0"
          aria-expanded={!prompt ? showIOS : undefined}>
          <Download size={14} /> {tx("Instalar")}
        </button>
        <button onClick={dismiss} className="p-2 -mr-1 min-w-[40px] min-h-[40px] flex items-center justify-center text-xogun-muted hover:text-xogun-text"
          aria-label={tx("Agora non")} title={tx("Agora non")}>
          <X size={16} />
        </button>
      </div>
      {!prompt && showIOS && (
        <ol className="mt-3 space-y-2 text-sm border-t border-xogun-border pt-3">
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full border border-xogun-accent text-xogun-accent text-xs flex items-center justify-center flex-shrink-0">1</span>
            <span>{tx("Toca")} <Share size={15} className="inline -mt-1 text-xogun-accent" aria-hidden="true" /> <b>{tx("Compartir")}</b> {tx("na barra de Safari.")}</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full border border-xogun-accent text-xogun-accent text-xs flex items-center justify-center flex-shrink-0">2</span>
            <span>{tx("Escolle")} <SquarePlus size={15} className="inline -mt-1 text-xogun-accent" aria-hidden="true" /> <b>{tx("Engadir á pantalla de inicio")}</b>.</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full border border-xogun-accent text-xogun-accent text-xs flex items-center justify-center flex-shrink-0">3</span>
            <span>{tx("Abre Xōgun desde a icona do casco.")}</span>
          </li>
        </ol>
      )}
    </section>
  )
}
