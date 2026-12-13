import { useState, useEffect, useRef } from 'react'
import { ImageOff } from 'lucide-react'
import { tx } from '../../i18n'

/**
 * Previsualización de imaxe robusta: amosa un estado de carga,
 * e se a URL falla, un indicador claro de erro en vez de deixar
 * un oco baleiro (que parecía "non funciona" aínda que a imaxe
 * cargase correctamente noutro sitio).
 *
 * A imaxe cárgase coa propia etiqueta <img loading="lazy">: as portadas
 * que quedan fóra da pantalla non se descargan ata que se achegan ao
 * desprazar (antes precargábanse todas con new Image()).
 *
 * Modos:
 * - Tamaño fixo (por defecto): pasa `size` en px, ej. para miniaturas de listas.
 * - `fill`: ocupa o 100% do contedor pai (útil en tarxetas do catálogo,
 *   onde o tamaño real depende do grid responsivo, non dun valor fixo).
 */
export default function ImagePreview({ src, alt = '', className = '', size = 40, fill = false, fallbackIcon = null, eager = false }) {
  const [status, setStatus] = useState(src ? 'loading' : 'error') // 'loading' | 'ok' | 'error'
  const imgRef = useRef(null)

  useEffect(() => {
    if (!src) { setStatus('error'); return }
    const img = imgRef.current
    // Xa en caché: o evento load pode ter saído antes de montar
    if (img && img.complete && img.naturalWidth > 0) setStatus('ok')
    else setStatus('loading')
  }, [src])

  const sizeStyle = fill ? {} : { width: size, height: size }

  if (status === 'error') {
    return (
      <div className={`flex items-center justify-center bg-xogun-surface border border-xogun-border rounded ${fill ? 'w-full h-full' : ''} ${className}`}
        style={sizeStyle} title={tx("Non se puido cargar a imaxe")} role="img" aria-label={alt || tx("Non se puido cargar a imaxe")}>
        {fallbackIcon ? <span className="text-2xl opacity-40" aria-hidden="true">{fallbackIcon}</span> : <ImageOff size={fill ? 24 : size * 0.45} className="text-xogun-muted" aria-hidden="true" />}
      </div>
    )
  }

  return (
    <div className={`relative overflow-hidden rounded ${fill ? 'w-full h-full' : ''} ${className}`} style={sizeStyle}>
      {status === 'loading' && (
        <div className="absolute inset-0 bg-xogun-surface animate-pulse" />
      )}
      <img ref={imgRef} src={src} alt={alt}
        loading={eager ? 'eager' : 'lazy'} decoding="async"
        onLoad={() => setStatus('ok')}
        onError={() => setStatus('error')}
        className={`w-full h-full object-cover transition-opacity duration-200 ${status === 'ok' ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  )
}
