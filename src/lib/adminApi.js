import { supabase } from './supabase'
import { tx } from '../i18n'

// Chama a unha función /api/admin-* enviando o token da sesión,
// para que o servidor comprobe que quen chama é administrador.
export async function adminApi(path, body) {
  const { data: { session } } = await supabase.auth.getSession()
  let res
  try {
    res = await fetch(`/api/${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session?.access_token || ''}`,
      },
      body: JSON.stringify(body),
    })
  } catch {
    return { error: tx("Sen conexión co servidor") }
  }
  let data = {}
  try { data = await res.json() } catch { /* resposta baleira */ }
  if (!res.ok) return { error: serverError(data.error) || tx("Erro {0}", res.status) }
  return { data }
}

// Contrasinal aleatorio fácil de dictar (sen 0/O nin 1/l)
export function randomPassword(length = 8) {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, b => chars[b % chars.length]).join('')
}

// As funcións /api responden en galego; tradúcese aquí para o castelán
function serverError(msg) {
  if (!msg) return msg
  const p = 'Erro no servidor: '
  return msg.startsWith(p) ? tx("Erro no servidor: {0}", msg.slice(p.length)) : tx(msg)
}
