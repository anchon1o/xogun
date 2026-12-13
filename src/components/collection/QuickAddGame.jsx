import { useState, useEffect, useMemo, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import { adminApi } from '../../lib/adminApi'
import { normalizeText } from '../../hooks/useGames'
import { X, Search, Loader2, Check, PenLine, ListPlus, Users, Clock, ArrowLeft, Library, ScanLine } from 'lucide-react'
import BarcodeScan from './BarcodeScan'
import { tx } from '../../i18n'

// Engadir xogos rápido: escribes o nome (ou pegas a ligazón de BGG), tocas o bo e listo.
// Primeiro mira no catálogo de Xōgun para non duplicar; despois busca en BGG.
const STATUS_CHOICES = [
  { id: 'owned', label: tx("🎲 Teño") },
  { id: 'wishlist', label: tx("⭐ Quero ter") },
  { id: null, label: tx("Só ao catálogo") },
]

async function lookup(body) {
  const { data, error } = await adminApi('bgg-lookup', body)
  return error ? { error } : data
}

// Garda un xogo de BGG no catálogo (ou reutiliza o que xa exista) e devolve o seu id
async function saveFromBgg(g, { catalog, user, isAdmin }) {
  const existing = catalog.find(x => x.bgg_id && x.bgg_id === g.bgg_id)
  if (existing) return { id: existing.id, existed: true }
  const payload = {
    name: g.name, bgg_id: g.bgg_id, year_published: g.year_published,
    min_players: g.min_players, max_players: g.max_players,
    min_duration: g.min_duration, max_duration: g.max_duration, age: g.age,
    designer: g.designer, artists: g.artists, publisher: g.publisher, description: g.description,
    category_ids: g.category_ids || [], mechanic_ids: g.mechanic_ids || [],
    images: [], added_by: user?.id, approved: isAdmin,
  }
  const { data, error } = await supabase.from('games').insert(payload).select('id').single()
  if (error) return { error: error.message }
  // A portada descárgase e gárdase en Xōgun (só admin; o resto complétase ao aprobar)
  if (isAdmin) await adminApi('admin-cover', { gameId: data.id })
  return { id: data.id, existed: false }
}

export default function QuickAddGame({ onClose, onSaved, onManual, user, profile, isAdmin, addToCollection, hasGame, toast }) {
  const [tab, setTab] = useState('one')
  const [status, setStatus] = useState('owned')
  const [catalog, setCatalog] = useState([])

  // Catálogo completo (nome e ID de BGG) para non duplicar xogos
  async function loadCatalog() {
    const { data } = await supabase.from('games').select('id, name, bgg_id, images').order('name')
    setCatalog(data || [])
  }
  useEffect(() => { loadCatalog() }, [])
  const saved = () => { loadCatalog(); onSaved?.() }

  async function addToMine(gameId) {
    if (!status || hasGame(gameId)) return
    await addToCollection(gameId, status, profile?.collection_visibility)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center" onClick={onClose}>
      <div onClick={e => e.stopPropagation()}
        className="bg-xogun-surface border border-xogun-border w-full sm:max-w-lg max-h-[92vh] rounded-t-2xl sm:rounded-2xl flex flex-col animate-fade-in">
        <div className="flex items-center gap-2 p-4 pb-2">
          <h2 className="font-display text-lg text-xogun-accent flex-1">{tx("Engadir xogos")}</h2>
          <button onClick={onClose} className="btn-ghost p-1.5" aria-label={tx("Pechar")}><X size={18} /></button>
        </div>

        <div className="px-4 flex gap-2 flex-wrap">
          <div className="flex rounded-lg border border-xogun-border overflow-hidden text-xs">
            {[['one', Search, tx("Un xogo")], ['scan', ScanLine, tx("Escanear")], ['many', ListPlus, tx("Varios")]].map(([k, Icon, l]) => (
              <button key={k} onClick={() => setTab(k)}
                className={`px-3 py-1.5 flex items-center gap-1 ${tab === k ? 'bg-xogun-accent text-xogun-bg' : 'text-xogun-muted'}`}><Icon size={13} />{l}</button>
            ))}
          </div>
          <div className="flex rounded-lg border border-xogun-border overflow-hidden text-xs ml-auto">
            {STATUS_CHOICES.map(s => (
              <button key={String(s.id)} onClick={() => setStatus(s.id)}
                className={`px-2.5 py-1.5 ${status === s.id ? 'bg-xogun-accent/20 text-xogun-accent' : 'text-xogun-muted'}`}>{s.label}</button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'one'
            ? <OneGame {...{ catalog, user, isAdmin, status, addToMine, hasGame, toast, onSaved: saved }} />
            : tab === 'scan'
              ? <BarcodeScan {...{ catalog, user, status, addToMine, hasGame, toast, onSaved: saved }} />
              : <ManyGames {...{ catalog, user, isAdmin, status, addToMine, toast, onSaved: saved }} />}
        </div>

        <div className="px-4 py-3 border-t border-xogun-border flex items-center justify-between text-xs text-xogun-muted">
          <span>{isAdmin ? tx("Os datos e a portada veñen de BoardGameGeek.") : tx("Os xogos novos quedan pendentes de aprobación.")}</span>
          <button onClick={onManual} className="btn-ghost px-2 py-1 flex items-center gap-1 text-xs"><PenLine size={12} /> {tx("Escribir a man")}</button>
        </div>
      </div>
    </div>
  )
}

// ── Un xogo ──
function OneGame({ catalog, user, isAdmin, status, addToMine, hasGame, toast, onSaved }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [err, setErr] = useState('')
  const [picked, setPicked] = useState(null)      // ficha de BGG
  const [loadingId, setLoadingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef(null)
  const timer = useRef(null)

  useEffect(() => { inputRef.current?.focus() }, [])

  const local = useMemo(() => {
    const n = normalizeText(q)
    if (n.length < 2) return []
    return catalog.filter(g => normalizeText(g.name).includes(n)).slice(0, 5)
  }, [q, catalog])

  useEffect(() => {
    clearTimeout(timer.current)
    setErr('')
    if (q.trim().length < 2) { setResults([]); return }
    timer.current = setTimeout(async () => {
      setSearching(true)
      const r = await lookup({ q })
      setSearching(false)
      if (r.error) { setErr(r.error); setResults([]); return }
      if (r.game) { setPicked(r.game); setResults([]); return }   // pegou unha ligazón
      setResults(r.results || [])
    }, 450)
    return () => clearTimeout(timer.current)
  }, [q])

  async function pick(bggId) {
    setLoadingId(bggId)
    const r = await lookup({ id: bggId })
    setLoadingId(null)
    if (r.error) { toast.error(r.error); return }
    setPicked(r.game)
  }

  async function quickLocal(game) {
    if (!status) { toast.info?.(tx("Xa está no catálogo")) ; return }
    await addToMine(game.id)
    toast.success(tx("{0} engadido á túa colección", game.name))
    onSaved?.()
  }

  async function save() {
    setSaving(true)
    const r = await saveFromBgg(picked, { catalog, user, isAdmin })
    if (r.error) { setSaving(false); toast.error(r.error); return }
    await addToMine(r.id)
    setSaving(false)
    toast.success(r.existed ? tx("{0} xa estaba no catálogo", picked.name) : tx("{0} engadido", picked.name))
    onSaved?.()
    setPicked(null); setQ(''); setResults([])
    inputRef.current?.focus()
  }

  if (picked) {
    const inCatalog = catalog.find(x => x.bgg_id === picked.bgg_id)
    const players = picked.min_players ? (picked.min_players === picked.max_players ? picked.min_players : `${picked.min_players}–${picked.max_players}`) : null
    const time = picked.min_duration ? (picked.max_duration && picked.max_duration !== picked.min_duration ? `${picked.min_duration}–${picked.max_duration}` : picked.min_duration) : null
    return (
      <div>
        <button onClick={() => setPicked(null)} className="btn-ghost text-xs px-2 py-1 mb-3 flex items-center gap-1"><ArrowLeft size={12} /> {tx("Volver")}</button>
        <div className="flex gap-4">
          <div className="w-28 h-28 rounded-xl overflow-hidden bg-xogun-card flex-shrink-0 flex items-center justify-center">
            {picked.cover ? <img src={picked.cover} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <span className="text-3xl">🎲</span>}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl leading-tight">{picked.name}</p>
            <p className="text-xs text-xogun-muted mt-1">{[picked.year_published, picked.is_expansion && tx("Expansión")].filter(Boolean).join(' · ')}</p>
            <div className="flex gap-3 text-xs text-xogun-muted mt-2">
              {players && <span className="flex items-center gap-1"><Users size={12} />{players}</span>}
              {time && <span className="flex items-center gap-1"><Clock size={12} />{time}'</span>}
              {picked.age && <span>+{picked.age}</span>}
            </div>
            {picked.designer && <p className="text-[11px] text-xogun-muted mt-2 truncate">✍️ {picked.designer}</p>}
            {picked.publisher && <p className="text-[11px] text-xogun-muted truncate">🏷️ {picked.publisher}</p>}
          </div>
        </div>
        {inCatalog && <p className="text-xs text-xogun-accent mt-3">{tx("Xa está no catálogo de Xōgun")}{hasGame(inCatalog.id) ? tx(" e na túa colección") : ''}.</p>}
        <button onClick={save} disabled={saving || (inCatalog && (!status || hasGame(inCatalog.id)))}
          className="btn-primary w-full mt-4 py-3 flex items-center justify-center gap-2 disabled:opacity-40">
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
          {inCatalog ? tx("Engadir á miña colección") : status ? tx("Engadir ao catálogo e á colección") : tx("Engadir ao catálogo")}
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-xogun-muted" />
        <input ref={inputRef} className="input pl-9" placeholder={tx("Nome do xogo ou ligazón de BGG…")} value={q} onChange={e => setQ(e.target.value)} />
        {searching && <Loader2 size={15} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-xogun-muted" />}
      </div>

      {local.length > 0 && (
        <div className="mt-4">
          <p className="label flex items-center gap-1"><Library size={12} /> {tx("Xa no catálogo")}</p>
          <ul className="space-y-1">
            {local.map(g => (
              <li key={g.id} className="flex items-center gap-2 p-2 rounded-lg bg-xogun-card">
                <img loading="lazy" src={g.images?.[0]} alt="" className="w-9 h-9 rounded object-cover bg-xogun-surface" />
                <span className="text-sm flex-1 truncate">{g.name}</span>
                {hasGame(g.id)
                  ? <span className="text-[11px] text-xogun-accent">{tx("Na colección")}</span>
                  : status && <button onClick={() => quickLocal(g)} className="btn-secondary text-xs px-2 py-1">{tx("+ Engadir")}</button>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(results.length > 0 || err) && (
        <div className="mt-4">
          <p className="label">{tx("En BoardGameGeek")}</p>
          {err && <p className="text-xs text-xogun-red mb-2">{err}</p>}
          <ul className="space-y-1">
            {results.map(r => {
              const known = catalog.some(g => g.bgg_id === r.bggId)
              return (
                <li key={r.bggId}>
                  <button onClick={() => pick(r.bggId)} disabled={!!loadingId}
                    className="w-full text-left flex items-center gap-2 p-2 rounded-lg hover:bg-xogun-card transition-colors">
                    <span className="text-sm flex-1 truncate">{r.name}{r.year ? <span className="text-xogun-muted"> ({r.year})</span> : null}</span>
                    {known && <span className="text-[10px] text-xogun-accent">{tx("no catálogo")}</span>}
                    {loadingId === r.bggId && <Loader2 size={14} className="animate-spin text-xogun-muted" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {q.trim().length < 2 && (
        <p className="text-xs text-xogun-muted mt-4 leading-relaxed">
          {tx("Escribe o nome (vale en calquera idioma) ou pega a ligazón do xogo en BoardGameGeek. Tocas o correcto e enchése todo só: xogadores, duración, idade, autoría, editorial e portada.")}
        </p>
      )}
    </div>
  )
}

// ── Varios dunha vez: unha liña por xogo ──
function ManyGames({ catalog, user, isAdmin, status, addToMine, toast, onSaved }) {
  const [text, setText] = useState('')
  const [rows, setRows] = useState(null)     // [{ line, local, options, choice, include, state }]
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(null)

  async function find() {
    const lines = [...new Set(text.split('\n').map(l => l.trim()).filter(Boolean))].slice(0, 40)
    if (!lines.length) return
    setBusy(true)
    const out = []
    for (const line of lines) {
      const n = normalizeText(line)
      const local = catalog.find(g => normalizeText(g.name) === n) || null
      let options = []
      if (!local) {
        const r = await lookup({ q: line })
        options = r.game ? [{ bggId: r.game.bgg_id, name: r.game.name, year: r.game.year_published }] : (r.results || []).slice(0, 6)
      }
      out.push({ line, local, options, choice: options[0]?.bggId || null, include: !!(local || options.length), state: null })
      setRows([...out])
    }
    setBusy(false)
  }

  async function addAll() {
    const todo = rows.filter(r => r.include && (r.local || r.choice))
    setProgress({ done: 0, total: todo.length })
    let ok = 0
    for (let i = 0; i < todo.length; i++) {
      const r = todo[i]
      let id = r.local?.id
      if (!id) {
        const d = await lookup({ id: r.choice })
        if (d.error) { r.state = '✗'; continue }
        const s = await saveFromBgg(d.game, { catalog, user, isAdmin })
        if (s.error) { r.state = '✗'; continue }
        id = s.id
      }
      await addToMine(id)
      r.state = '✓'; ok++
      setProgress({ done: i + 1, total: todo.length })
      setRows(x => [...x])
    }
    setProgress(null)
    toast.success(tx("{0} xogos engadidos", ok))
    onSaved?.()
  }

  if (!rows) return (
    <div>
      <textarea className="input text-sm" rows={9} value={text} onChange={e => setText(e.target.value)}
        placeholder={tx("Un xogo por liña, por exemplo:\nAzul\nCarcassonne\nDixit\nhttps://boardgamegeek.com/boardgame/822/carcassonne")} />
      <button onClick={find} disabled={busy || !text.trim()} className="btn-primary w-full mt-3 flex items-center justify-center gap-2 disabled:opacity-40">
        {busy ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />} {tx("Buscar todos")}
      </button>
    </div>
  )

  return (
    <div>
      <ul className="space-y-1.5">
        {rows.map((r, i) => (
          <li key={i} className={`p-2 rounded-lg bg-xogun-card flex items-center gap-2 ${r.include ? '' : 'opacity-50'}`}>
            <input type="checkbox" checked={r.include} disabled={!r.local && !r.options.length}
              onChange={e => { r.include = e.target.checked; setRows([...rows]) }} className="accent-[var(--xogun-accent)]" />
            <div className="flex-1 min-w-0">
              <p className="text-[11px] text-xogun-muted truncate">{r.line}</p>
              {r.local ? <p className="text-sm truncate">📚 {r.local.name} <span className="text-[10px] text-xogun-accent">{tx("no catálogo")}</span></p>
                : r.options.length ? (
                  <select className="input py-1 text-sm mt-0.5" value={r.choice || ''} onChange={e => { r.choice = Number(e.target.value); setRows([...rows]) }}>
                    {r.options.map(o => <option key={o.bggId} value={o.bggId}>{o.name}{o.year ? ` (${o.year})` : ''}</option>)}
                  </select>
                ) : <p className="text-xs text-xogun-red">{tx("Non atopado")}</p>}
            </div>
            {r.state && <span className={r.state === '✓' ? 'text-xogun-accent' : 'text-xogun-red'}>{r.state}</span>}
          </li>
        ))}
        {busy && <li className="text-xs text-xogun-muted flex items-center gap-2 p-2"><Loader2 size={13} className="animate-spin" /> {tx("Buscando…")}</li>}
      </ul>
      <div className="flex gap-2 mt-3">
        <button onClick={() => setRows(null)} disabled={!!progress} className="btn-ghost text-sm">{tx("Volver")}</button>
        <button onClick={addAll} disabled={busy || !!progress || !rows.some(r => r.include)}
          className="btn-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-40">
          {progress ? <><Loader2 size={15} className="animate-spin" /> {progress.done}/{progress.total}</> : <><Check size={15} /> {tx("Engadir")} {rows.filter(r => r.include).length}</>}
        </button>
      </div>
    </div>
  )
}
