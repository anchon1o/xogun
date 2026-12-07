// Utilidades compartidas polas funcións de administración.
// O guión baixo inicial fai que Vercel NON o publique como ruta /api.
const { createClient } = require('@supabase/supabase-js')

const DOMAIN = '@xogun.app'

function adminClient() {
  return createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { db: { schema: 'xogun' }, auth: { persistSession: false, autoRefreshToken: false } }
  )
}

// Comproba que quen chama ten sesión iniciada e é administrador de Xōgun.
// Devolve { admin, callerId } ou responde 401/403 e devolve null.
async function requireAdmin(req, res) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) { res.status(401).json({ error: 'Tes que iniciar sesión' }); return null }

  const admin = adminClient()
  const { data: userData, error: userError } = await admin.auth.getUser(token)
  if (userError || !userData?.user) { res.status(401).json({ error: 'Sesión caducada. Volve entrar.' }); return null }

  const { data: profile } = await admin.from('profiles')
    .select('is_admin, is_active').eq('id', userData.user.id).single()
  if (!profile?.is_admin || profile.is_active === false) {
    res.status(403).json({ error: 'Só os administradores poden facer isto' }); return null
  }
  return { admin, callerId: userData.user.id }
}

// Calquera persoa con sesión e conta activa (para buscas de só lectura).
async function requireMember(req, res) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) { res.status(401).json({ error: 'Tes que iniciar sesión' }); return null }
  const admin = adminClient()
  const { data: userData, error } = await admin.auth.getUser(token)
  if (error || !userData?.user) { res.status(401).json({ error: 'Sesión caducada. Volve entrar.' }); return null }
  const { data: profile } = await admin.from('profiles').select('is_admin, is_active').eq('id', userData.user.id).single()
  if (!profile || profile.is_active === false) { res.status(403).json({ error: 'Conta non activa' }); return null }
  return { admin, callerId: userData.user.id, isAdmin: !!profile.is_admin }
}

function cleanUsername(u) {
  return String(u || '').trim().toLowerCase().replace(/@.*$/, '')
}

function validUsername(u) {
  return /^[a-z0-9._-]{2,30}$/.test(u)
}

module.exports = { DOMAIN, adminClient, requireAdmin, requireMember, cleanUsername, validUsername }
