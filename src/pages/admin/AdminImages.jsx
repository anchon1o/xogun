import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import { Search, Check, ImageOff } from 'lucide-react'
import ImagePreview from '../../components/shared/ImagePreview'
import CoverUploadButton from '../../components/shared/CoverUploadButton'

export default function AdminImages() {
  const [games, setGames]     = useState([])
  const [loading, setLoading] = useState(true)
  const [inputs, setInputs]   = useState({})
  const [savedCount, setSavedCount] = useState(0)
  const firstInputRef = useRef(null)

  useEffect(() => { fetch() }, [])

  async function fetch() {
    setLoading(true)
    const { data } = await supabase
      .from('games')
      .select('id, name, images, bgg_id')
      .eq('approved', true)
      .order('name')
    const missing = (data || []).filter(g => !g.images || g.images.length === 0)
    setGames(missing)
    setLoading(false)
    setTimeout(() => firstInputRef.current?.focus(), 100)
  }

  function searchUrl(name) {
    return `https://www.google.com/search?q=${encodeURIComponent(name + ' xogo de mesa')}&tbm=isch`
  }

  async function saveImage(gameId, url) {
    if (!url.trim()) return
    await supabase.from('games').update({ images: [url.trim()] }).eq('id', gameId)
    setGames(g => g.filter(x => x.id !== gameId))
    setInputs(i => { const n = { ...i }; delete n[gameId]; return n })
    setSavedCount(c => c + 1)
    setTimeout(() => {
      const next = document.querySelector('[data-image-input]')
      next?.focus()
    }, 50)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
        <h2 className="font-display text-xl text-xogun-accent">Imaxes pendentes</h2>
        {savedCount > 0 && <span className="text-xogun-accent text-sm">✓ {savedCount} gardadas nesta sesión</span>}
      </div>

      <p className="text-xogun-muted text-sm mb-5">
        Dúas formas: co botón da cámara fas unha foto á túa caixa (no móbil) ou escolles unha imaxe;
        queda reducida e gardada en Xōgun. Ou ben clic en 🔍 para buscala en Google, copias o enderezo da imaxe e pégalo aquí (Enter garda).
      </p>

      {loading ? (
        <p className="text-xogun-muted text-sm">Cargando...</p>
      ) : games.length === 0 ? (
        <p className="text-xogun-muted text-sm">🎉 Todos os xogos teñen imaxe.</p>
      ) : (
        <div className="space-y-2">
          <p className="text-xogun-muted text-xs">{games.length} xogos sen imaxe</p>
          {games.map((g, i) => (
            <div key={g.id} className="card flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <div className="w-10 h-10 rounded-lg bg-xogun-surface flex items-center justify-center flex-shrink-0">
                {inputs[g.id]?.trim() ? <ImagePreview src={inputs[g.id].trim()} size={40} /> : <ImageOff size={16} className="text-xogun-muted" />}
              </div>
              <span className="text-sm truncate flex-1 min-w-[100px] basis-full sm:basis-auto">{g.name}</span>
              <CoverUploadButton gameKey={g.bgg_id || g.id} label="" className="btn-ghost p-2 flex-shrink-0"
                onUploaded={url => saveImage(g.id, url)} />
              <a href={searchUrl(g.name)} target="_blank" rel="noopener noreferrer"
                className="btn-ghost p-2 flex-shrink-0" title="Buscar en Google Imaxes">
                <Search size={15} />
              </a>
              <input
                ref={i === 0 ? firstInputRef : null}
                data-image-input
                className="input flex-1 min-w-0"
                placeholder="Pega aquí a URL da imaxe..."
                value={inputs[g.id] || ''}
                onChange={e => setInputs(prev => ({ ...prev, [g.id]: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && saveImage(g.id, inputs[g.id] || '')}
              />
              <button onClick={() => saveImage(g.id, inputs[g.id] || '')}
                disabled={!inputs[g.id]?.trim()}
                className="btn-secondary p-2 flex-shrink-0 disabled:opacity-30">
                <Check size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
