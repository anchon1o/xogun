import { useState, useEffect, useMemo, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import { adminApi } from '../../lib/adminApi'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { uploadCover } from '../../lib/coverUpload'
import { Search, Check, ImageOff, Camera, Wand2, SkipForward, Square, List, Zap, Loader2, X, ExternalLink, Image as ImageIcon } from 'lucide-react'
import { tx } from '../../i18n'

// Completar portadas: tres xeitos rápidos, sen API de BGG
//  1. Automático: o servidor le a páxina pública do xogo en BGG e garda a portada
//  2. Ráfaga: un xogo tras outro, foto coa cámara do móbil
//  3. Pegar ligazón: buscas en Google, copias o enderezo da imaxe e pégalo
export default function AdminImages() {
  const { user } = useAuth()
  const toast = useToast()
  const [games, setGames] = useState([])
  const [mine, setMine] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [scope, setScope] = useState('mine')        // 'mine' | 'all'
  const [mode, setMode] = useState('burst')         // 'burst' | 'list'
  const [failed, setFailed] = useState({})          // gameId → motivo do fallo automático
  const [saved, setSaved] = useState(0)
  const [auto, setAuto] = useState(null)            // { done, total, ok } mentres corre o automático
  const stopRef = useRef(false)

  useEffect(() => { load() }, [user?.id])

  async function load() {
    setLoading(true)
    const [{ data }, { data: col }] = await Promise.all([
      supabase.from('games').select('id, name, images, bgg_id, year_published').eq('approved', true).order('name'),
      user ? supabase.from('user_games').select('game_id').eq('user_id', user.id) : Promise.resolve({ data: [] }),
    ])
    setGames((data || []).filter(g => !g.images || g.images.length === 0))
    const ids = new Set((col || []).map(x => x.game_id))
    setMine(ids)
    if (ids.size === 0) setScope('all')
    setLoading(false)
  }

  const pending = useMemo(
    () => games.filter(g => scope === 'all' || mine.has(g.id)),
    [games, mine, scope]
  )

  function done(gameId) {
    setGames(g => g.filter(x => x.id !== gameId))
    setFailed(f => { const n = { ...f }; delete n[gameId]; return n })
    setSaved(c => c + 1)
  }

  async function fromWeb(game, url) {
    const { data, error } = await adminApi('admin-cover', { gameId: game.id, url })
    if (error) return { error }
    done(game.id)
    return { url: data.url }
  }

  async function fromPhoto(game, file) {
    const { url, error } = await uploadCover(file, game.bgg_id || game.id)
    if (error) { toast.error(tx("Non se puido subir: {0}", error)); return false }
    const { error: e2 } = await supabase.from('games').update({ images: [url] }).eq('id', game.id)
    if (e2) { toast.error(e2.message); return false }
    done(game.id)
    return true
  }

  // Automático para todos os pendentes con ID de BGG, un por un e con calma
  async function runAuto() {
    const list = pending.filter(g => g.bgg_id && !failed[g.id])
    if (list.length === 0) { toast.error(tx("Non hai xogos para buscar automaticamente")); return }
    stopRef.current = false
    let ok = 0, blocked = 0
    setAuto({ done: 0, total: list.length, ok: 0 })
    for (let i = 0; i < list.length; i++) {
      if (stopRef.current) break
      const g = list[i]
      const r = await fromWeb(g)
      if (r.error) {
        setFailed(f => ({ ...f, [g.id]: r.error }))
        // Se BGG nos bloquea tres veces seguidas, paramos para non insistir
        blocked = /BGG respondeu (403|429|503)/.test(r.error) ? blocked + 1 : 0
        if (blocked >= 3) { toast.error(tx("BGG está a bloquear as peticións. Usa a ráfaga ou proba máis tarde.")); break }
      } else { ok++; blocked = 0 }
      setAuto({ done: i + 1, total: list.length, ok })
      await new Promise(r => setTimeout(r, 900))
    }
    setAuto(null)
    toast.success(tx("Automático: {0} portadas gardadas", ok))
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-1 flex-wrap gap-2">
        <h2 className="font-display text-xl text-xogun-accent">{tx("Completar portadas")}</h2>
        {saved > 0 && <span className="text-xogun-accent text-sm">✓ {saved} {tx("gardadas agora")}</span>}
      </div>
      <p className="text-xogun-muted text-sm mb-4">
        {loading ? tx("Cargando…") : tx("{0} xogos sen portada{1} ({2} en total).", pending.length, scope === 'mine' ? ' na túa colección' : '', games.length)}
      </p>

      {/* Controis */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="flex rounded-lg border border-xogun-border overflow-hidden text-sm">
          {[['mine', tx("A miña colección")], ['all', tx("Todo o catálogo")]].map(([k, l]) => (
            <button key={k} onClick={() => setScope(k)}
              className={`px-3 py-1.5 ${scope === k ? 'bg-xogun-accent text-xogun-bg' : 'text-xogun-muted'}`}>{l}</button>
          ))}
        </div>
        <div className="flex rounded-lg border border-xogun-border overflow-hidden text-sm">
          {[['burst', Zap, tx("Ráfaga")], ['list', List, tx("Lista")]].map(([k, Icon, l]) => (
            <button key={k} onClick={() => setMode(k)}
              className={`px-3 py-1.5 flex items-center gap-1 ${mode === k ? 'bg-xogun-accent text-xogun-bg' : 'text-xogun-muted'}`}><Icon size={14} />{l}</button>
          ))}
        </div>
      </div>

      {/* Automático */}
      <div className="card p-4 mb-4">
        <div className="flex items-start gap-3">
          <Wand2 size={20} className="text-xogun-accent flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">{tx("Buscar automaticamente en BoardGameGeek")}</p>
            <p className="text-xs text-xogun-muted mt-0.5">
              {tx("Le a páxina pública de cada xogo e garda a portada en Xōgun. Os que fallen quedan marcados para facelos a man.")}
            </p>
            {auto ? (
              <div className="mt-3">
                <div className="h-2 rounded-full bg-xogun-surface overflow-hidden">
                  <div className="h-full bg-xogun-accent transition-all" style={{ width: `${(auto.done / auto.total) * 100}%` }} />
                </div>
                <div className="flex items-center justify-between mt-1.5 text-xs text-xogun-muted">
                  <span>{auto.done} / {auto.total} · {auto.ok} gardadas</span>
                  <button onClick={() => { stopRef.current = true }} className="btn-ghost px-2 py-1 text-xs flex items-center gap-1"><Square size={12} /> {tx("Parar")}</button>
                </div>
              </div>
            ) : (
              <button onClick={runAuto} disabled={loading || pending.length === 0}
                className="btn-primary mt-3 text-sm flex items-center gap-1.5 disabled:opacity-40">
                <Wand2 size={14} /> {tx("Buscar")} {pending.filter(g => g.bgg_id && !failed[g.id]).length} portadas
              </button>
            )}
          </div>
        </div>
      </div>

      {!loading && pending.length === 0 ? (
        <p className="text-xogun-muted text-sm">{tx("🎉 Non quedan xogos sen portada")}{scope === 'mine' ? tx(" na túa colección") : ''}.</p>
      ) : mode === 'burst' ? (
        <Burst games={pending} failed={failed} onPhoto={fromPhoto} onWeb={fromWeb} toast={toast} />
      ) : (
        <ListMode games={pending} failed={failed} onPhoto={fromPhoto} onWeb={fromWeb} toast={toast} />
      )}
    </div>
  )
}

const googleUrl = name => `https://www.google.com/search?q=${encodeURIComponent(name + ' board game box')}&tbm=isch`
const bggUrl = id => `https://boardgamegeek.com/boardgame/${id}`

// ── Ráfaga: un xogo de cada vez, botóns grandes para o móbil ──
function Burst({ games, failed, onPhoto, onWeb, toast }) {
  const [skipped, setSkipped] = useState([])
  const [busy, setBusy] = useState(null)
  const [paste, setPaste] = useState('')
  const camRef = useRef(null)
  const galRef = useRef(null)
  const queue = games.filter(g => !skipped.includes(g.id))
  const game = queue[0]

  useEffect(() => { setPaste('') }, [game?.id])

  if (!game) return (
    <div className="card p-6 text-center">
      <p className="text-sm mb-3">{tx("Saltaches todos os que quedaban.")}</p>
      <button onClick={() => setSkipped([])} className="btn-secondary text-sm">{tx("Volver empezar cos saltados")}</button>
    </div>
  )

  async function photo(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy('photo')
    const ok = await onPhoto(game, file)
    setBusy(null)
    if (ok) toast.success(`📸 ${game.name}`)
  }

  async function web(url) {
    setBusy(url ? 'paste' : 'bgg')
    const r = await onWeb(game, url)
    setBusy(null)
    if (r.error) toast.error(r.error)
    else toast.success(`✓ ${game.name}`)
  }

  return (
    <div className="max-w-md mx-auto">
      <p className="text-xs text-xogun-muted text-center mb-2">{tx("Quedan")} {queue.length}{skipped.length ? tx(" · {0} saltados", skipped.length) : ''}</p>
      <div className="card p-5 text-center">
        <div className="w-24 h-24 mx-auto rounded-2xl bg-xogun-surface flex items-center justify-center mb-3">
          <ImageOff size={28} className="text-xogun-muted" />
        </div>
        <p className="font-display text-2xl leading-tight">{game.name}</p>
        {game.year_published && <p className="text-xs text-xogun-muted mt-1">{game.year_published}</p>}
        {failed[game.id] && <p className="text-[11px] text-xogun-red mt-2">{tx("Automático:")} {failed[game.id]}</p>}

        <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={photo} />
        <button onClick={() => camRef.current?.click()} disabled={!!busy}
          className="btn-primary w-full mt-5 py-4 text-base flex items-center justify-center gap-2 disabled:opacity-50">
          {busy === 'photo' ? <Loader2 size={20} className="animate-spin" /> : <Camera size={20} />}
          {tx("Foto da caixa")}
        </button>
        <input ref={galRef} type="file" accept="image/*" className="hidden" onChange={photo} />
        <button onClick={() => galRef.current?.click()} disabled={!!busy}
          className="btn-secondary w-full mt-2 py-3 text-sm flex items-center justify-center gap-2 disabled:opacity-50">
          <ImageIcon size={16} /> {tx("Desde a galería")}
        </button>
        <p className="text-[10px] text-xogun-muted mt-1.5">
          {tx("Truco: en")} <a href={googleUrl(game.name)} target="_blank" rel="noopener noreferrer" className="text-xogun-accent underline">{tx("Google Imaxes")}</a> {tx("mantén o dedo sobre a portada → «Gardar imaxe» (ou «Engadir a Fotos»), volve aquí e toca «Desde a galería».")}
        </p>

        <div className="grid grid-cols-2 gap-2 mt-2">
          <button onClick={() => web()} disabled={!!busy || !game.bgg_id}
            className="btn-secondary py-3 text-sm flex items-center justify-center gap-1.5 disabled:opacity-40">
            {busy === 'bgg' ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />} {tx("Buscar en BGG")}
          </button>
          <button onClick={() => setSkipped(s => [...s, game.id])} disabled={!!busy}
            className="btn-ghost py-3 text-sm flex items-center justify-center gap-1.5">
            <SkipForward size={16} /> {tx("Non o teño á man")}
          </button>
        </div>

        <div className="mt-4 pt-4 border-t border-xogun-border text-left">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs text-xogun-muted">{tx("Ou pega o enderezo dunha imaxe")}</p>
            <div className="flex gap-3 text-xs">
              <a href={googleUrl(game.name)} target="_blank" rel="noopener noreferrer" className="text-xogun-accent flex items-center gap-1"><Search size={12} /> {tx("Google")}</a>
              {game.bgg_id && <a href={bggUrl(game.bgg_id)} target="_blank" rel="noopener noreferrer" className="text-xogun-accent flex items-center gap-1"><ExternalLink size={12} /> {tx("BGG")}</a>}
            </div>
          </div>
          <div className="flex gap-2">
            <input className="input flex-1 min-w-0 text-sm" placeholder="https://…" value={paste}
              onChange={e => setPaste(e.target.value)} onKeyDown={e => e.key === 'Enter' && paste.trim() && web(paste.trim())} />
            <button onClick={() => web(paste.trim())} disabled={!paste.trim() || !!busy}
              className="btn-secondary px-3 disabled:opacity-30">
              {busy === 'paste' ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
            </button>
          </div>
          <p className="text-[10px] text-xogun-muted mt-1">{tx("No móbil: mantén o dedo sobre a imaxe → «Copiar enderezo da imaxe».")}</p>
        </div>
      </div>
    </div>
  )
}

// ── Lista: todos á vista, útil no ordenador ──
function ListMode({ games, failed, onPhoto, onWeb, toast }) {
  return (
    <div className="space-y-2">
      {games.map(g => <Row key={g.id} game={g} failed={failed[g.id]} onPhoto={onPhoto} onWeb={onWeb} toast={toast} />)}
    </div>
  )
}

function Row({ game, failed, onPhoto, onWeb, toast }) {
  const [paste, setPaste] = useState('')
  const [busy, setBusy] = useState(false)
  const camRef = useRef(null)

  async function web(url) {
    setBusy(true)
    const r = await onWeb(game, url)
    setBusy(false)
    if (r.error) toast.error(`${game.name}: ${r.error}`)
  }
  async function photo(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    await onPhoto(game, file)
    setBusy(false)
  }

  return (
    <div className="card p-2.5 flex items-center gap-2 flex-wrap sm:flex-nowrap">
      <div className="flex-1 min-w-[140px] basis-full sm:basis-auto">
        <p className="text-sm truncate">{game.name}</p>
        {failed && <p className="text-[10px] text-xogun-red truncate flex items-center gap-1"><X size={10} />{failed}</p>}
      </div>
      <input ref={camRef} type="file" accept="image/*" className="hidden" onChange={photo} />
      <button onClick={() => camRef.current?.click()} disabled={busy} className="btn-ghost p-2" title={tx("Foto ou ficheiro")} aria-label={tx("Foto ou ficheiro")}><Camera size={15} /></button>
      <button onClick={() => web()} disabled={busy || !game.bgg_id} className="btn-ghost p-2 disabled:opacity-30" title={tx("Buscar en BGG")} aria-label={tx("Buscar en BGG")}>
        {busy ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
      </button>
      <a href={googleUrl(game.name)} target="_blank" rel="noopener noreferrer" className="btn-ghost p-2" title={tx("Buscar en Google Imaxes")} aria-label={tx("Buscar en Google Imaxes")}><Search size={15} /></a>
      <input className="input flex-1 min-w-0 text-sm" placeholder={tx("Pega a URL da imaxe…")} aria-label={tx("Pega a URL da imaxe…")} value={paste}
        onChange={e => setPaste(e.target.value)} onKeyDown={e => e.key === 'Enter' && paste.trim() && web(paste.trim())} />
      <button onClick={() => web(paste.trim())} disabled={!paste.trim() || busy} className="btn-secondary p-2 disabled:opacity-30" aria-label={tx("Gardar esta imaxe")}><Check size={15} /></button>
    </div>
  )
}
