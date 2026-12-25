import { useState, useEffect, useRef } from 'react'
import { X, Plus, Trash2, Search, Play } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useAppConfig } from '../../contexts/AppConfigContext'
import { useCatalogMeta } from '../../hooks/useCatalogMeta'
import { useGames, useFullGame } from '../../hooks/useGames'
import { supabase } from '../../lib/supabase'
import ImagePreview from '../shared/ImagePreview'
import CoverUploadButton from '../shared/CoverUploadButton'
import { youtubeSearchUrl } from './QuickGuide'
import { GUIDE_SECTIONS, parseGuide, explainerSeconds, fmtDuration } from './explainer'
import TableLayout, { parseLayout } from './TableLayout'
import GuidePreview from './GuidePreview'
import ExplainerPlayer from './ExplainerPlayer'
import { parseSleeves, sleevesToText, sizeLabel, sleeveName, sleeveLabel } from '../../lib/sleeves'
import { tx, lang } from '../../i18n'
import { scrollBehavior } from '../../lib/motion'
import { announceSuggestions } from '../../lib/suggestions'

// Plan 2.4: campos da explicación que teñen versión en castelán (games.guide_*_es)
const GUIDE_FIELDS = [...GUIDE_SECTIONS.map(g => g.field), 'guide_layout']

// Acepta o número de BGG ou o enlace enteiro (boardgamegeek.com/boardgame/13/catan)
function parseBggId(v) {
  const t = String(v ?? '').trim()
  if (!t) return null
  if (/^\d+$/.test(t)) return Number(t)
  const m = t.match(/boardgamegeek\.com\/boardgame(?:expansion)?\/(\d+)/i)
  return m ? Number(m[1]) : undefined
}

// Plan 14.2: se o xogo vén dunha lista (sen descrición nin explicacións), cárgase enteiro antes de
// amosar o formulario; se non, ao gardar deixaría baleiras as explicacións.
export default function GameForm(props) {
  const { game, onClose } = props
  const { loading, failed } = useFullGame(game)
  if (game && (loading || failed)) {
    return (
      <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={game.name}>
        <div className="modal max-w-sm p-6 text-center space-y-4">
          {failed
            ? <>
                <p className="text-sm" role="alert">{tx("Non se puido cargar a ficha. Comproba a conexión e téntao de novo.")}</p>
                <button className="btn-secondary" onClick={onClose}>{tx("Pechar")}</button>
              </>
            : <div role="status" aria-live="polite" className="flex justify-center">
                <span className="w-6 h-6 rounded-full border-2 border-xogun-border border-t-xogun-accent animate-spin" aria-hidden="true" />
                <span className="sr-only">{tx("Cargando…")}</span>
              </div>}
        </div>
      </div>
    )
  }
  return <GameFormInner {...props} />
}

function GameFormInner({ game, onClose, onSaved, focusGuide = false }) {
  const { user, profile } = useAuth()
  const { isFieldVisible } = useAppConfig()
  const { categories, mechanics } = useCatalogMeta()
  const { addGame, updateGame, checkDuplicate } = useGames()
  const isAdmin = !!profile?.is_admin

  const [form, setForm] = useState({
    name: game?.name || '', description: game?.description || '',
    publisher: game?.publisher || '', designer: game?.designer || '',
    year_published: game?.year_published || '', min_players: game?.min_players || '',
    max_players: game?.max_players || '', min_duration: game?.min_duration || '',
    max_duration: game?.max_duration || '', age: game?.age || '',
    complexity: game?.complexity || '',
    bgg_id: game?.bgg_id || '', images: game?.images || [],
    videos: game?.videos || [], rules_url: game?.rules_url || '', sleeves: game?.sleeves || [],
    guide_theme: game?.guide_theme || '', guide_goal: game?.guide_goal || '',
    guide_images: game?.guide_images || {},
    guide_setup: game?.guide_setup || '', guide_turn: game?.guide_turn || '',
    guide_end: game?.guide_end || '', guide_tips: game?.guide_tips || '',
    guide_layout: game?.guide_layout || '',
    ...Object.fromEntries(GUIDE_FIELDS.map(f => [`${f}_es`, game?.[`${f}_es`] || ''])),
    category_ids: game?.category_ids || [], mechanic_ids: game?.mechanic_ids || [],
  })
  const [newImageUrl, setNewImageUrl] = useState('')
  const [newVideoUrl, setNewVideoUrl] = useState('')
  const [newVideoTitle, setNewVideoTitle] = useState('')
  const [newVideoType, setNewVideoType] = useState('tutorial')
  const [saving, setSaving]           = useState(false)
  const [error, setError]             = useState('')
  const [duplicate, setDuplicate]     = useState(null)
  const [suggestionSent, setSuggestionSent] = useState(false)
  // Plan 2.3: paso que se está editando (vista previa) e reprodutor completo (índice de inicio ou null)
  const [previewField, setPreviewField] = useState(() => (GUIDE_SECTIONS.find(g => game?.[g.field]?.trim()) || GUIDE_SECTIONS[0]).field)
  const [playFrom, setPlayFrom] = useState(null)
  // Plan 2.4: idioma da explicación que se edita (GL/ES). Cada pestana ten os seus textos.
  const [guideLang, setGuideLang] = useState(lang === 'es' ? 'es' : 'gl')
  // Plan 40.1: abrir directamente na sección «Como se xoga» (desde «Explicacións que faltan»)
  const guideRef = useRef(null)
  useEffect(() => {
    if (!focusGuide) return
    const t = setTimeout(() => guideRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }), 150)
    return () => clearTimeout(t)
  }, [focusGuide])
  const gk = f => guideLang === 'es' ? `${f}_es` : f
  // O que se ve na vista previa e no reprodutor: os textos da pestana activa, tal cal (sen mesturar idiomas)
  const guideView = guideLang === 'es'
    ? { ...form, ...Object.fromEntries(GUIDE_FIELDS.map(f => [f, form[`${f}_es`]])), guide_lang: 'es' }
    : { ...form, guide_lang: 'gl' }
  const esFilled = GUIDE_FIELDS.some(f => form[`${f}_es`]?.trim())
  const glFilled = GUIDE_FIELDS.some(f => form[f]?.trim())
  function copyGlToEs() {
    setForm(f => ({ ...f, ...Object.fromEntries(GUIDE_FIELDS.filter(k => !f[`${k}_es`]?.trim()).map(k => [`${k}_es`, f[k] || ''])) }))
  }

  function set(key, val) { setForm(f => ({ ...f, [key]: val })) }
  function toggleArray(key, id) {
    setForm(f => { const arr = f[key] || []; return { ...f, [key]: arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id] } })
  }

  function addImage() { if (!newImageUrl.trim()) return; setForm(f => ({ ...f, images: [...f.images, newImageUrl.trim()] })); setNewImageUrl('') }
  function removeImage(idx) { setForm(f => ({ ...f, images: f.images.filter((_, i) => i !== idx) })) }
  function addVideo() {
    if (!newVideoUrl.trim()) return
    setForm(f => ({ ...f, videos: [...f.videos, { url: newVideoUrl.trim(), title: newVideoTitle.trim() || ({ tutorial: tx("Como se xoga"), gameplay: tx("Partida"), review: tx("Reseña"), quick: tx("Partida rápida") }[newVideoType] || tx("Vídeo")), type: newVideoType }] }))
    setNewVideoUrl(''); setNewVideoTitle('')
  }
  function removeVideo(idx) { setForm(f => ({ ...f, videos: f.videos.filter((_, i) => i !== idx) })) }

  async function handleSave() {
    if (!form.name.trim()) { setError(tx("O nome é obrigatorio")); return }
    const bggId = parseBggId(form.bgg_id)
    if (bggId === undefined) { setError(tx("O enlace de BGG non é válido: pega a dirección da ficha do xogo ou o seu número")); return }
    const f0 = { ...form, bgg_id: bggId ?? '' }
    for (const g of GUIDE_SECTIONS) f0[g.field] = form[g.field]?.trim() ? form[g.field].trim() : null
    f0.guide_layout = form.guide_layout?.trim() ? form.guide_layout.trim() : null
    for (const f of GUIDE_FIELDS) f0[`${f}_es`] = form[`${f}_es`]?.trim() ? form[`${f}_es`].trim() : null
    const guideChanged = [...GUIDE_FIELDS, ...GUIDE_FIELDS.map(f => `${f}_es`)].some(k => (game?.[k] || null) !== f0[k])
    if (guideChanged && isAdmin) { f0.guide_updated_by = user?.id; f0.guide_updated_at = new Date().toISOString() }
    setSaving(true); setError('')

    // Creación dun xogo novo (sen game existente)
    if (!game) {
      const dup = await checkDuplicate(f0.name, f0.bgg_id || null)
      if (dup) { setDuplicate(dup); setSaving(false); return }

      const numFields = ['year_published','min_players','max_players','min_duration','max_duration','age','bgg_id']
      const floatFields = ['complexity']
      const payload = { ...f0, added_by: user?.id, approved: isAdmin,
        ...numFields.reduce((a,k) => ({ ...a, [k]: f0[k]===''?null:Number(f0[k]) }), {}),
        ...floatFields.reduce((a,k) => ({ ...a, [k]: f0[k]===''?null:parseFloat(f0[k]) }), {}),
      }
      const { error } = await addGame(payload)
      if (error) { setError(error.message); setSaving(false) } else { onSaved?.(); onClose() }
      return
    }

    // Edición dun xogo existente
    const numFields = ['year_published','min_players','max_players','min_duration','max_duration','age','bgg_id']
    const floatFields = ['complexity']
    const normalized = { ...f0,
      ...numFields.reduce((a,k) => ({ ...a, [k]: f0[k]===''?null:Number(f0[k]) }), {}),
      ...floatFields.reduce((a,k) => ({ ...a, [k]: f0[k]===''?null:parseFloat(f0[k]) }), {}),
    }

    if (isAdmin) {
      // Admin: edición directa
      const { error } = await updateGame(game.id, normalized)
      if (error) { setError(error.message); setSaving(false) } else { onSaved?.(); onClose() }
    } else {
      // Usuario normal: crear suxestións de edición por cada campo cambiado
      const changedFields = Object.keys(normalized).filter(key => {
        const oldVal = game[key]
        const newVal = normalized[key]
        return JSON.stringify(oldVal ?? null) !== JSON.stringify(newVal ?? null)
      })

      if (changedFields.length === 0) { setSaving(false); onClose(); return }

      const suggestions = changedFields.map(field => ({
        game_id: game.id,
        suggested_by: user.id,
        field,
        old_value: game[field] ?? null,
        new_value: normalized[field] ?? null,
      }))

      const { error } = await supabase.from('game_edit_suggestions').insert(suggestions)
      if (error) { setError(error.message); setSaving(false) }
      else {
        announceSuggestions()
        setSuggestionSent(true)
        setSaving(false)
        setTimeout(() => { onClose() }, 1800)
      }
    }
  }

  if (suggestionSent) return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal max-w-sm">
        <div className="p-8 text-center">
          <div className="text-4xl mb-3">✅</div>
          <p className="font-display text-lg text-xogun-accent mb-1">{tx("Suxestión enviada")}</p>
          <p className="text-xogun-muted text-sm">{tx("Un administrador revisará os teus cambios antes de que se apliquen.")}</p>
        </div>
      </div>
    </div>
  )

  if (duplicate) return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal max-w-md">
        <div className="modal-header">
          <h2 className="font-display text-lg text-xogun-accent">{tx("Xogo xa existente")}</h2>
          <button onClick={onClose} aria-label={tx("Pechar")}><X size={18} className="text-xogun-muted" /></button>
        </div>
        <div className="p-5 space-y-3">
          <p className="text-sm text-xogun-muted">{tx("Este xogo xa está no catálogo:")}</p>
          <div className="card"><p className="font-medium">{duplicate.name}</p>
            <p className="text-xs mt-1">{duplicate.approved ? tx("✅ Aprobado") : tx("⏳ Pendente de aprobación")}</p>
          </div>
          <p className="text-sm">{tx("Queres engadir este xogo á túa colección en vez de crear un duplicado?")}</p>
        </div>
        <div className="modal-footer">
          <button onClick={() => setDuplicate(null)} className="btn-secondary">{tx("Cancelar")}</button>
          <button onClick={() => { onSaved?.(duplicate); onClose() }} className="btn-primary">{tx("Engadir á colección")}</button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal md:max-w-4xl">
        <div className="modal-header">
          <h2 className="font-display text-lg text-xogun-accent">{!game ? tx("Engadir xogo ao catálogo") : isAdmin ? tx("Editar xogo") : tx("Suxerir edición")}</h2>
          <button onClick={onClose} aria-label={tx("Pechar")}><X size={18} className="text-xogun-muted" /></button>
        </div>
        <div className="p-5 space-y-4">
          {!isAdmin && !game && (
            <div className="bg-xogun-accent/10 border border-xogun-accent/30 rounded-lg px-3 py-2 text-xs text-xogun-accent">
              {tx("ℹ️ O xogo quedará pendente de aprobación polo administrador antes de aparecer no catálogo.")}
            </div>
          )}
          {!isAdmin && game && (
            <div className="bg-xogun-accent/10 border border-xogun-accent/30 rounded-lg px-3 py-2 text-xs text-xogun-accent">
              {tx("ℹ️ Como non es administrador, os teus cambios enviaranse como suxestión de edición para revisión.")}
            </div>
          )}

          <div><label className="label">{tx("Nome *")}</label>
            <input className="input" value={form.name} onChange={e => set('name', e.target.value)} placeholder={tx("Nome do xogo")} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">{tx("Editorial")}</label><input className="input" value={form.publisher} onChange={e => set('publisher', e.target.value)} /></div>
            <div><label className="label">{tx("Deseñador")}</label><input className="input" value={form.designer} onChange={e => set('designer', e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="label">{tx("Ano")}</label><input className="input" type="number" inputMode="numeric" value={form.year_published} onChange={e => set('year_published', e.target.value)} /></div>
            <div><label className="label">{tx("Idade")}</label><input className="input" type="number" inputMode="numeric" value={form.age} onChange={e => set('age', e.target.value)} placeholder="8+" /></div>
            <div><label className="label">{tx("Complexidade (1-5)")}</label><input className="input" type="number" inputMode="decimal" step="0.1" min={1} max={5} value={form.complexity} onChange={e => set('complexity', e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <div><label className="label">{tx("Xog. mín.")}</label><input className="input" type="number" inputMode="numeric" min={1} value={form.min_players} onChange={e => set('min_players', e.target.value)} /></div>
            <div><label className="label">{tx("Xog. máx.")}</label><input className="input" type="number" inputMode="numeric" min={1} value={form.max_players} onChange={e => set('max_players', e.target.value)} /></div>
            <div><label className="label">{tx("Dur. mín.")}</label><input className="input" type="number" inputMode="numeric" value={form.min_duration} onChange={e => set('min_duration', e.target.value)} placeholder="min" /></div>
            <div><label className="label">{tx("Dur. máx.")}</label><input className="input" type="number" inputMode="numeric" value={form.max_duration} onChange={e => set('max_duration', e.target.value)} placeholder="min" /></div>
          </div>
          <div><label className="label">{tx("Ficha en BoardGameGeek (opcional)")}</label>
            <input className="input" value={form.bgg_id} onChange={e => set('bgg_id', e.target.value)}
              placeholder={tx("Pega o enlace: boardgamegeek.com/boardgame/13/catan")} />
            <p className="text-xogun-muted text-[11px] mt-1">{tx("Só para poñer o botón «Ver en BoardGameGeek» na ficha.")}</p>
          </div>
          <div><label className="label">{tx("Imaxes (URLs)")}</label>
            <div className="space-y-2">
              {form.images.map((url, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <ImagePreview src={url} size={40} />
                  <span className="text-xs text-xogun-muted flex-1 truncate">{url}</span>
                  <button type="button" onClick={() => removeImage(i)} aria-label={tx("Quitar a imaxe")} className="text-xogun-muted hover:text-xogun-red w-8 h-8 -m-1.5 flex items-center justify-center"><Trash2 size={13} /></button>
                </div>
              ))}
              <div className="flex gap-2 items-center">
                {newImageUrl.trim() && <ImagePreview src={newImageUrl.trim()} size={40} />}
                {form.name.trim() && (
                  <a href={`https://www.google.com/search?q=${encodeURIComponent(form.name.trim() + ' ' + tx("xogo de mesa"))}&tbm=isch`}
                    target="_blank" rel="noopener noreferrer"
                    className="btn-secondary px-3 flex-shrink-0" title={tx("Buscar imaxe en Google")}>
                    <Search size={14} />
                  </a>
                )}
                <input className="input flex-1" placeholder="https://..." value={newImageUrl} onChange={e => setNewImageUrl(e.target.value)} onKeyDown={e => e.key==='Enter'&&addImage()} />
                <button onClick={addImage} className="btn-secondary px-3" aria-label={tx("Engadir imaxe")}><Plus size={14} /></button>
              </div>
              <CoverUploadButton gameKey={game?.bgg_id || game?.id || 'novo'} label={tx("Facer ou subir foto da caixa")}
                onUploaded={url => setForm(f => ({ ...f, images: [url, ...f.images] }))} className="btn-secondary w-full justify-center" />
            </div>
          </div>

          <div><label className="label">{tx("Manual de instrucións (URL)")}</label>
            <input className="input" placeholder={tx("https://... (PDF ou web da editorial)")} value={form.rules_url} onChange={e => set('rules_url', e.target.value)} />
          </div>

          <SleevesEditor value={form.sleeves} onChange={v => set('sleeves', v)} />

          <div><label className="label">{tx("Vídeos (tutoriais, gameplays, reseñas...)")}</label>
            <div className="space-y-2">
              {form.name.trim() && (
                <a href={youtubeSearchUrl(form.name.trim())} target="_blank" rel="noopener noreferrer"
                  className="btn-ghost text-xs inline-flex items-center gap-1.5">
                  <Search size={13} /> {tx("Buscar «como se xoga» en YouTube e pegar aquí a dirección")}
                </a>
              )}
              {form.videos.map((v, i) => (
                <div key={i} className="flex gap-2 items-center bg-xogun-surface rounded-lg px-2 py-1.5">
                  <span className="badge border-xogun-border text-xogun-muted text-[10px] flex-shrink-0">{v.type}</span>
                  <span className="text-xs flex-1 truncate">{v.title}</span>
                  <button type="button" onClick={() => removeVideo(i)} aria-label={tx("Quitar o vídeo")} className="text-xogun-muted hover:text-xogun-red flex-shrink-0 w-8 h-8 -m-1.5 flex items-center justify-center"><Trash2 size={13} /></button>
                </div>
              ))}
              <div className="flex gap-2 flex-wrap">
                <select className="input w-32 flex-shrink-0" value={newVideoType} onChange={e => setNewVideoType(e.target.value)}>
                  <option value="tutorial">{tx("Tutorial")}</option>
                  <option value="gameplay">{tx("Gameplay")}</option>
                  <option value="review">{tx("Reseña")}</option>
                  <option value="quick">{tx("Partida rápida")}</option>
                </select>
                <input className="input flex-1 min-w-[120px]" placeholder={tx("Título")} value={newVideoTitle} onChange={e => setNewVideoTitle(e.target.value)} />
                <input className="input flex-1 min-w-[160px]" placeholder={tx("URL de YouTube")} value={newVideoUrl} onChange={e => setNewVideoUrl(e.target.value)} onKeyDown={e => e.key==='Enter'&&addVideo()} />
                <button onClick={addVideo} className="btn-secondary px-3 flex-shrink-0" aria-label={tx("Engadir vídeo")}><Plus size={14} /></button>
              </div>
            </div>
          </div>

          <div><label className="label">{tx("Categorías")}</label>
            <div className="flex flex-wrap gap-1.5">
              {categories.map(c => (
                <button key={c.id} onClick={() => toggleArray('category_ids', c.id)}
                  className={`badge transition-colors ${form.category_ids.includes(c.id) ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
                  {c.emoji} {c.name}
                </button>
              ))}
            </div>
          </div>
          <div><label className="label">{tx("Mecánicas")}</label>
            <div className="flex flex-wrap gap-1.5">
              {mechanics.map(m => (
                <button key={m.id} onClick={() => toggleArray('mechanic_ids', m.id)}
                  className={`badge transition-colors ${form.mechanic_ids.includes(m.id) ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
                  {m.name}
                </button>
              ))}
            </div>
          </div>
          <div><label className="label">{tx("Descrición")}</label>
            <textarea className="input" rows={3} value={form.description} onChange={e => set('description', e.target.value)} placeholder={tx("Breve descrición do xogo...")} /></div>

          <div ref={guideRef} className="border-t border-xogun-border pt-4 space-y-3 scroll-mt-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label mb-0.5">{tx("Como se xoga (explicación en pasos)")}</p>
                <p className="text-xogun-muted text-[11px]">{tx("Vese como pantallas grandes que avanzan soas, e pódese escoitar. Unha idea por liña, frases curtas. Obxectivo: entre 1 e 5 minutos.")}</p>
              </div>
              {(() => {
                const secs = explainerSeconds(guideView)
                const over = secs > 300
                return secs > 0 && (
                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    <span className={`badge ${over ? 'border-xogun-red text-xogun-red' : 'border-xogun-accent text-xogun-accent'}`}>
                      ≈ {fmtDuration(secs)}{over ? tx(" · demasiado longa") : ''}
                    </span>
                    <button type="button" onClick={() => setPlayFrom(0)} className="btn-ghost text-[11px] py-1 flex items-center gap-1">
                      <Play size={12} /> {tx("Ver toda")}
                    </button>
                  </div>
                )
              })()}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div role="tablist" aria-label={tx("Idioma da explicación")} className="inline-flex rounded-lg border border-xogun-border p-0.5">
                {[['gl', 'GL', tx("Galego")], ['es', 'ES', tx("Castelán")]].map(([k, short, name]) => (
                  <button key={k} type="button" role="tab" aria-selected={guideLang === k} aria-label={name}
                    onClick={() => setGuideLang(k)}
                    className={`px-3 min-h-[36px] rounded-md text-xs font-semibold flex items-center gap-1.5 ${guideLang === k ? 'bg-xogun-accent text-xogun-bg' : 'text-xogun-muted hover:text-xogun-text'}`}>
                    {short}
                    {(k === 'es' ? esFilled : glFilled) && <span className={`w-1.5 h-1.5 rounded-full ${guideLang === k ? 'bg-xogun-bg' : 'bg-xogun-accent'}`} aria-hidden="true" />}
                  </button>
                ))}
              </div>
              {guideLang === 'es' && glFilled && (
                <button type="button" onClick={copyGlToEs} className="btn-ghost text-[11px] py-1">
                  {esFilled ? tx("Copiar o galego nos pasos baleiros") : tx("Copiar o galego para traducilo")}
                </button>
              )}
            </div>
            {guideLang === 'es' && (
              <p className="text-[11px] text-xogun-muted">
                {tx("Versión en castelán: vese cando a app está en castelán. Se falta o «Obxectivo» en castelán, amósase toda en galego.")}
                {esFilled && !form.guide_goal_es?.trim() && <span className="block text-xogun-red mt-0.5">{tx("Falta o «Obxectivo» en castelán: mentres tanto amosarase o galego.")}</span>}
              </p>
            )}
            <div className="md:grid md:grid-cols-[minmax(0,1fr)_260px] md:gap-5 md:items-start">
            <div className="space-y-3 min-w-0">
            {GUIDE_SECTIONS.map(s => {
              const key = gk(s.field)
              const lines = parseGuide(form[key])
              const long = lines.filter(l => l.length > 90).length
              const Icon = s.icon
              return (
                <div key={s.field}>
                  <label className="label flex items-center gap-1.5"><Icon size={12} /> {s.label}
                    {lines.length > 0 && <span className={`ml-auto text-[10px] ${lines.length > s.max ? 'text-xogun-red' : 'text-xogun-muted'}`}>{lines.length}/{s.max} {tx("liñas")}</span>}
                  </label>
                  <textarea className={`input ${previewField === s.field ? 'md:border-xogun-accent' : ''}`} rows={Math.min(6, Math.max(2, lines.length + 1))} value={form[key]}
                    lang={guideLang} onChange={e => { set(key, e.target.value); setPreviewField(s.field) }} onFocus={() => setPreviewField(s.field)}
                    placeholder={guideLang === 'es' && form[s.field]?.trim() ? parseGuide(form[s.field])[0] : s.hint} />
                  <div className="flex items-center gap-2 mt-1">
                    {form.guide_images?.[s.field] ? (
                      <>
                        <ImagePreview src={form.guide_images[s.field]} size={40} className="rounded" />
                        <span className="text-[11px] text-xogun-muted flex-1">{tx("Foto en vez da ilustración")}</span>
                        <button type="button" className="text-[11px] text-xogun-red" onClick={() => setForm(f => { const gi = { ...(f.guide_images || {}) }; delete gi[s.field]; return { ...f, guide_images: gi } })}>{tx("Quitar foto")}</button>
                      </>
                    ) : (
                      <CoverUploadButton gameKey={`${game?.bgg_id || game?.id || 'novo'}-${s.field.replace('guide_', '')}`} label={tx("Foto (opcional)")}
                        className="btn-ghost text-[11px] py-1"
                        onUploaded={url => setForm(f => ({ ...f, guide_images: { ...(f.guide_images || {}), [s.field]: url } }))} />
                    )}
                  </div>
                  {long > 0 && <p className="text-[10px] text-xogun-red mt-0.5">{long} {tx("liña")}{long > 1 ? 's' : ''} {tx("moi longa")}{long > 1 ? 's' : ''}: {tx("mellor partila.")}</p>}
                  {previewField === s.field && (
                    <div className="md:hidden mt-2"><GuidePreview game={guideView} field={s.field} onPlay={setPlayFrom} /></div>
                  )}
                </div>
              )
            })}
            </div>
            <div className="hidden md:block md:sticky md:top-0">
              <GuidePreview game={guideView} field={previewField} onPlay={setPlayFrom} />
            </div>
            </div>
            <LayoutEditor form={form} set={set} field={gk('guide_layout')} view={guideView} es={guideLang === 'es'} />
          </div>
          {error && <p className="text-xogun-red text-sm">{error}</p>}
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="btn-secondary">{tx("Cancelar")}</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary disabled:opacity-50">
            {saving ? tx("Gardando...") : !game ? tx("Engadir ao catálogo") : isAdmin ? tx("Gardar cambios") : tx("Enviar suxestión")}
          </button>
        </div>
      </div>
      {playFrom !== null && (
        <ExplainerPlayer game={guideView} startAt={playFrom} onClose={() => setPlayFrom(null)} />
      )}
    </div>
  )
}

// Disposición na mesa: unha peza por liña e vista previa ao momento
function LayoutEditor({ form, set, field = 'guide_layout', view = form, es = false }) {
  const layout = parseLayout(form[field])
  return (
    <div className="pt-2 border-t border-xogun-border">
      <label className="label">{tx("Disposición na mesa (opcional)")}</label>
      <textarea className="input font-mono text-xs" rows={Math.min(9, Math.max(3, layout.items.length + 2))} value={form[field]}
        onChange={e => set(field, e.target.value)}
        placeholder={tx("centro: taboleiro Illa\narriba: mazo Cartas de desenvolvemento\nxogador: man 7 cartas\nxogadores: 4")} />
      <p className="text-[10px] text-xogun-muted mt-1 leading-relaxed">
        {tx("Unha peza por liña:")} <b>{tx("zona: tipo [número] texto")}</b>. Zonas: centro, arriba, abaixo, esquerda, dereita, xogador.
        Tipos: taboleiro, mazo, fila, cuadricula 5x5, man, fichas, moedas, losetas, hexagonos, figuras, dados, bolsa, expositores, marcador, ampulleta, descarte, tarxeta.
        {es && <span className="block mt-0.5 text-xogun-accent">{tx("En castelán, a zona e o tipo escríbense igual (en galego); só se traduce o texto.")}</span>}
      </p>
      {layout.items.length > 0 && (
        <div className="mt-2 h-64 rounded-xl bg-black/40 p-2 text-white"><TableLayout game={view} layout={layout} /></div>
      )}
    </div>
  )
}

// Fundas: unha liña por tamaño, «número medida texto» (ex.: 110 63.5x88 Cartas)
function SleevesEditor({ value, onChange }) {
  const [orig] = useState(value)
  const [text, setText] = useState(() => sleevesToText(value))
  const parsed = parseSleeves(text, orig)
  return (
    <div>
      <label className="label">{tx("Fundas (opcional)")}</label>
      <textarea className="input font-mono text-xs" rows={Math.max(2, parsed.length + 1)} value={text}
        onChange={e => { setText(e.target.value); onChange(parseSleeves(e.target.value, orig)) }}
        placeholder={tx("110 63.5x88 Cartas\n24 ? Cartas grandes")} />
      <p className="text-[10px] text-xogun-muted mt-1">{tx("Unha liña por tamaño: número de cartas, medida en mm (ou ?) e texto.")}</p>
      {parsed.length > 0 && (
        <ul className="text-[11px] text-xogun-muted mt-1 space-y-0.5">
          {parsed.map((s, i) => <li key={i}>• {s.count} × {sizeLabel(s)}{sleeveName(s.w, s.h) ? ` · ${sleeveName(s.w, s.h)}` : ''}{s.label ? ` — ${sleeveLabel(s)}` : ''}</li>)}
        </ul>
      )}
    </div>
  )
}
