import { supabase } from './supabase'
import { tx } from '../i18n'

const BUCKET = 'xogun-capas'
const MAX_SIDE = 800      // px do lado máis longo
const QUALITY = 0.8

// Reduce unha foto (do móbil ou dun ficheiro) e devolve un Blob WebP lixeiro.
async function shrink(file, maxSide = MAX_SIDE) {
  const bitmap = await createImageBitmap(file).catch(() => null)
  let img = bitmap
  if (!img) {
    // Algúns navegadores antigos non teñen createImageBitmap
    img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = reject
      el.src = URL.createObjectURL(file)
    })
  }
  const w = img.width, h = img.height
  const scale = Math.min(1, maxSide / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise(r => canvas.toBlob(r, 'image/webp', QUALITY))
  if (blob && blob.type === 'image/webp') return blob
  // Safari antigo non xera WebP: JPEG
  return await new Promise(r => canvas.toBlob(r, 'image/jpeg', QUALITY))
}

// Sobe a capa e devolve a súa URL pública.
export async function uploadCover(file, gameKey = 'novo') {
  if (!file || !file.type.startsWith('image/')) return { error: tx("O ficheiro non é unha imaxe") }
  try {
    const blob = await shrink(file)
    if (!blob) return { error: tx("Non se puido procesar a imaxe") }
    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
    const safeKey = String(gameKey).replace(/[^a-z0-9-]/gi, '').slice(0, 40) || 'novo'
    const path = `${safeKey}/${Date.now()}.${ext}`
    const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
      contentType: blob.type, cacheControl: '31536000', upsert: false,
    })
    if (error) return { error: error.message }
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
    return { url: data.publicUrl, sizeKb: Math.round(blob.size / 1024) }
  } catch (e) {
    return { error: e.message || tx("Erro ao subir a imaxe") }
  }
}

// Foto da mesa ao rematar unha partida (Plan 15.2): algo máis grande ca unha capa
// (1200 px, ~100–200 KB) para que se distingan as pezas; carpeta «partidas/».
export async function uploadMatchPhoto(file) {
  if (!file || !file.type.startsWith('image/')) return { error: tx("O ficheiro non é unha imaxe") }
  try {
    const blob = await shrink(file, 1200)
    if (!blob) return { error: tx("Non se puido procesar a imaxe") }
    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
    const path = `partidas/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
      contentType: blob.type, cacheControl: '31536000', upsert: false,
    })
    if (error) return { error: error.message }
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
    return { url: data.publicUrl, sizeKb: Math.round(blob.size / 1024) }
  } catch (e) {
    return { error: e.message || tx("Erro ao subir a imaxe") }
  }
}
