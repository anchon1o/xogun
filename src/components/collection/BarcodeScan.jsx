import { useState, useEffect, useMemo, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import { normalizeText } from '../../hooks/useGames'
import { Camera, CameraOff, Loader2, Check, Search, Link2, ArrowLeft } from 'lucide-react'
import { tx } from '../../i18n'

// Escáner de códigos de barras (P24, sen BGG). A táboa game_barcodes garda código ↔ xogo:
// a primeira vez que alguén escanea un código vincúlao a man; despois atópase só.
// Cámara con BarcodeDetector (Chrome/Android). En iPhone non existe: escríbense os números.
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e']
const hasDetector = typeof window !== 'undefined' && 'BarcodeDetector' in window

export function cleanCode(raw) {
  const d = String(raw || '').replace(/\D/g, '')
  return d.length >= 8 && d.length <= 14 ? d : null
}

// Cámara (se o navegador le códigos) + caixa para escribir os números. Chama a onCode(código limpo).
export function BarcodeInput({ onCode, toast, submitLabel }) {
  const [manual, setManual] = useState('')
  const [camOn, setCamOn] = useState(false)
  const [camErr, setCamErr] = useState('')
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const loopRef = useRef(null)

  function stopCam() {
    clearInterval(loopRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    setCamOn(false)
  }
  useEffect(() => stopCam, [])

  async function startCam() {
    setCamErr('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      streamRef.current = stream
      setCamOn(true)
      // Agarda a que o <video> estea na páxina
      requestAnimationFrame(async () => {
        const v = videoRef.current
        if (!v) return
        v.srcObject = stream
        try { await v.play() } catch {}
        let detector
        try { detector = new window.BarcodeDetector({ formats: FORMATS }) } catch { detector = new window.BarcodeDetector() }
        loopRef.current = setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return
          try {
            const found = await detector.detect(videoRef.current)
            const c = found.map(f => cleanCode(f.rawValue)).find(Boolean)
            if (c) { navigator.vibrate?.(60); stopCam(); onCode(c) }
          } catch {}
        }, 300)
      })
    } catch (e) {
      setCamErr(tx("Non se puido abrir a cámara. Dálle permiso ou escribe os números."))
      stopCam()
    }
  }

  function submitManual(e) {
    e.preventDefault()
    const c = cleanCode(manual)
    if (!c) { toast.error(tx("Un código de barras ten entre 8 e 14 números")); return }
    setManual('')
    onCode(c)
  }

  return (
    <div>
      {hasDetector ? (
        camOn ? (
          <div className="relative rounded-xl overflow-hidden bg-black aspect-[4/3]">
            <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
            <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 h-24 border-2 border-xogun-accent/80 rounded-lg pointer-events-none" />
            <button onClick={stopCam} className="absolute bottom-2 right-2 btn-secondary text-xs px-3 py-1.5 flex items-center gap-1">
              <CameraOff size={13} /> {tx("Parar")}
            </button>
          </div>
        ) : (
          <button onClick={startCam} className="btn-primary w-full py-4 flex items-center justify-center gap-2">
            <Camera size={18} /> {tx("Escanear coa cámara")}
          </button>
        )
      ) : (
        <p className="text-xs text-xogun-muted leading-relaxed">{tx("Este navegador non le códigos coa cámara (pasa en iPhone). Escribe os números que hai debaixo das barras.")}</p>
      )}
      {camErr && <p className="text-xs text-xogun-red mt-2">{camErr}</p>}

      <form onSubmit={submitManual} className="flex gap-2 mt-4">
        <input className="input flex-1 font-mono" inputMode="numeric" autoComplete="off" placeholder={tx("Números do código de barras")}
          value={manual} onChange={e => setManual(e.target.value)} aria-label={tx("Números do código de barras")} />
        <button type="submit" className="btn-secondary px-4">{submitLabel || tx("Buscar")}</button>
      </form>
    </div>
  )
}

export default function BarcodeScan({ catalog, user, status, addToMine, hasGame, toast, onSaved }) {
  const [checking, setChecking] = useState(false)
  const [code, setCode] = useState(null)        // código lido
  const [game, setGame] = useState(null)        // xogo vinculado (se o hai)
  const [linkQ, setLinkQ] = useState('')
  const [busy, setBusy] = useState(false)

  async function resolve(c) {
    setCode(c); setGame(null); setLinkQ(''); setChecking(true)
    const { data, error } = await supabase.from('game_barcodes').select('code, game:games(id, name, images)').eq('code', c).maybeSingle()
    setChecking(false)
    if (error) { toast.error(tx("Aínda non se poden gardar códigos de barras")); return }
    setGame(data?.game || null)
  }

  async function addKnown(g) {
    setBusy(true)
    await addToMine(g.id)
    setBusy(false)
    toast.success(tx("{0} engadido á túa colección", g.name))
    onSaved?.()
    reset()
  }

  async function link(g) {
    setBusy(true)
    const { error } = await supabase.from('game_barcodes').insert({ code, game_id: g.id, created_by: user?.id })
    if (error) { setBusy(false); toast.error(tx("Non se puido vincular o código")); return }
    if (status && !hasGame(g.id)) await addToMine(g.id)
    setBusy(false)
    toast.success(status && !hasGame(g.id) ? tx("Código vinculado e {0} engadido á túa colección", g.name) : tx("Código vinculado a {0}", g.name))
    onSaved?.()
    reset()
  }

  function reset() { setCode(null); setGame(null); setLinkQ('') }

  const matches = useMemo(() => {
    const n = normalizeText(linkQ)
    if (n.length < 2) return []
    return catalog.filter(g => normalizeText(g.name).includes(n)).slice(0, 8)
  }, [linkQ, catalog])

  // ── Resultado dun código ──
  if (code) {
    return (
      <div>
        <button onClick={reset} className="btn-ghost text-xs px-2 py-1 mb-3 flex items-center gap-1"><ArrowLeft size={12} /> {tx("Escanear outro")}</button>
        <p className="text-xs text-xogun-muted mb-3">{tx("Código")} <span className="font-mono text-xogun-text">{code}</span></p>
        {checking ? (
          <p className="text-sm text-xogun-muted flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> {tx("Buscando…")}</p>
        ) : game ? (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-xogun-card">
            <img src={game.images?.[0]} alt="" className="w-16 h-16 rounded-lg object-cover bg-xogun-surface" />
            <div className="flex-1 min-w-0">
              <p className="font-display text-lg leading-tight truncate">{game.name}</p>
              {hasGame(game.id)
                ? <p className="text-xs text-xogun-accent mt-1">{tx("Xa está na túa colección")}</p>
                : !status && <p className="text-xs text-xogun-muted mt-1">{tx("Xa está no catálogo")}</p>}
            </div>
            {status && !hasGame(game.id) && (
              <button onClick={() => addKnown(game)} disabled={busy} className="btn-primary px-3 py-2 text-xs flex items-center gap-1">
                {busy ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} {tx("Engadir")}
              </button>
            )}
          </div>
        ) : (
          <div>
            <p className="text-sm">{tx("Este código aínda non está vinculado. Busca o xogo no catálogo e tócao: a próxima vez atoparase só.")}</p>
            <div className="relative mt-3">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-xogun-muted" />
              <input autoFocus className="input pl-9" placeholder={tx("Nome do xogo…")} value={linkQ} onChange={e => setLinkQ(e.target.value)} />
            </div>
            <ul className="space-y-1 mt-2">
              {matches.map(g => (
                <li key={g.id}>
                  <button onClick={() => link(g)} disabled={busy}
                    className="w-full text-left flex items-center gap-2 p-2 rounded-lg bg-xogun-card hover:bg-xogun-card/70">
                    <img loading="lazy" src={g.images?.[0]} alt="" className="w-9 h-9 rounded object-cover bg-xogun-surface" />
                    <span className="text-sm flex-1 truncate">{g.name}</span>
                    <Link2 size={14} className="text-xogun-accent flex-shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
            {linkQ.trim().length >= 2 && matches.length === 0 && (
              <p className="text-xs text-xogun-muted mt-2">{tx("Non está no catálogo. Engádeo primeiro en «Un xogo» e volve escanear para vincular o código.")}</p>
            )}
          </div>
        )}
      </div>
    )
  }

  // ── Cámara e entrada manual ──
  return (
    <div>
      <BarcodeInput onCode={resolve} toast={toast} />
      <p className="text-xs text-xogun-muted mt-3 leading-relaxed">{tx("Apunta ao código de barras da caixa. Se xa o vinculou alguén, sae o xogo; se non, vincúlalo ti unha vez e queda para todos.")}</p>
    </div>
  )
}
