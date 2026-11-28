const { DOMAIN, requireAdmin, cleanUsername, validUsername } = require('./_admin')

// Actualiza un usuario. Todos os campos son opcionais agás userId:
// username, password, display_name, is_admin, is_active, avatar_color
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const ctx = await requireAdmin(req, res)
  if (!ctx) return
  const { admin, callerId } = ctx

  const { userId, username, password, display_name, is_admin, is_active, avatar_color } = req.body || {}
  if (!userId) return res.status(400).json({ error: 'userId obrigatorio' })

  const self = userId === callerId
  if (self && (is_admin === false || is_active === false)) {
    return res.status(400).json({ error: 'Non podes quitarte o admin nin desactivarte a ti mesmo' })
  }

  // ── Acceso (usuario e contrasinal) ──
  const authUpdates = {}
  let email
  if (username !== undefined) {
    const user = cleanUsername(username)
    if (!validUsername(user)) {
      return res.status(400).json({ error: 'O nome de usuario debe ter de 2 a 30 caracteres: letras, números, punto, guión ou guión baixo' })
    }
    email = user + DOMAIN
    authUpdates.email = email
    authUpdates.email_confirm = true
  }
  if (password) {
    if (String(password).length < 6) return res.status(400).json({ error: 'O contrasinal debe ter polo menos 6 caracteres' })
    authUpdates.password = password
  }
  if (Object.keys(authUpdates).length) {
    const { error: authError } = await admin.auth.admin.updateUserById(userId, authUpdates)
    if (authError) {
      console.error('Auth update error:', authError)
      const taken = /already|registered|exists/i.test(authError.message)
      return res.status(400).json({ error: taken ? 'Ese nome de usuario xa está collido' : authError.message })
    }
  }

  // ── Perfil ──
  const profile = {}
  if (email) profile.email = email
  if (display_name !== undefined) profile.display_name = display_name || null
  if (is_admin !== undefined) profile.is_admin = !!is_admin
  if (is_active !== undefined) profile.is_active = !!is_active
  if (avatar_color !== undefined) profile.avatar_color = avatar_color || '#c8a96e'

  if (Object.keys(profile).length) {
    const { error: profileError } = await admin.from('profiles').update(profile).eq('id', userId)
    if (profileError) {
      console.error('Profile update error:', profileError)
      return res.status(400).json({ error: profileError.message })
    }
  }

  return res.status(200).json({ success: true })
}
