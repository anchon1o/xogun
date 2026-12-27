import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { tx } from '../i18n'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      else { setProfile(null); setLoading(false) }
    })
    return () => subscription.unsubscribe()
  }, [])

  async function fetchProfile(userId) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    setProfile(data)
    setLoading(false)
    await supabase.from('profiles').update({ last_seen: new Date().toISOString() }).eq('id', userId)
  }

  // Conta única de Cagando (as contas de Xōgun seguen valendo; as unidas entran na súa de sempre)
  async function enterWithTokens({ access_token, refresh_token }) {
    const { data, error } = await supabase.auth.setSession({ access_token, refresh_token })
    if (error) return { error }
    return checkActive(data.user.id)
  }

  async function signIn(username, password) {
    const email = username.trim().toLowerCase() + '@xogun.app'
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error }
    return checkActive(data.user.id)
  }

  // Só entran usuarios con perfil de Xōgun activo
  async function checkActive(id) {
    const { data: prof } = await supabase.from('profiles').select('is_active').eq('id', id).single()
    if (!prof || prof.is_active === false) {
      await supabase.auth.signOut()
      return { error: { message: 'inactive', xogun: tx("Esta conta está desactivada. Fala co administrador.") } }
    }
    return { error: null }
  }

  async function signOut() { await supabase.auth.signOut() }

  async function updateProfile(updates) {
    if (!user) return
    const { data, error } = await supabase.from('profiles').update(updates).eq('id', user.id).select().single()
    if (!error) setProfile(data)
    return { error }
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, signIn, enterWithTokens, signOut, updateProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
