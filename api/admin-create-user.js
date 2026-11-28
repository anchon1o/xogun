const { DOMAIN, requireAdmin, cleanUsername, validUsername } = require('./_admin')

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const ctx = await requireAdmin(req, res)
  if (!ctx) return
  const { admin } = ctx

  const { username, password, display_name, is_admin, avatar_color } = req.body || {}
  const user = cleanUsername(username)

  if (!validUsername(user)) {
    return res.status(400).json({ error: 'O nome de usuario debe ter de 2 a 30 caracteres: letras, números, punto, guión ou guión baixo' })
  }
  if (!password || String(password).length < 6) {
    return res.status(400).json({ error: 'O contrasinal debe ter polo menos 6 caracteres' })
  }

  const email = user + DOMAIN
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: display_name || user }
  })

  if (error) {
    console.error('Create user error:', error)
    const taken = /already|registered|exists/i.test(error.message)
    return res.status(400).json({ error: taken ? `Xa existe un usuario chamado "${user}"` : error.message })
  }

  const { error: profileError } = await admin.from('profiles').upsert({
    id: data.user.id,
    email,
    display_name: display_name || user,
    is_admin: !!is_admin,
    is_active: true,
    avatar_color: avatar_color || '#c8a96e'
  })

  if (profileError) {
    console.error('Profile error:', profileError)
    // Non deixar un usuario de acceso sen perfil
    await admin.auth.admin.deleteUser(data.user.id)
    return res.status(400).json({ error: profileError.message })
  }

  return res.status(200).json({ success: true, userId: data.user.id })
}
