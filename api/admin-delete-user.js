const { requireAdmin } = require('./_admin')

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const ctx = await requireAdmin(req, res)
  if (!ctx) return
  const { admin, callerId } = ctx

  const { userId } = req.body || {}
  if (!userId) return res.status(400).json({ error: 'userId obrigatorio' })
  if (userId === callerId) return res.status(400).json({ error: 'Non podes eliminarte a ti mesmo' })

  // Borra o acceso; o perfil e os seus datos de Xōgun bórranse en cascada
  const { error } = await admin.auth.admin.deleteUser(userId)
  if (error) {
    console.error('Delete user error:', error)
    return res.status(400).json({ error: error.message })
  }

  return res.status(200).json({ success: true })
}
