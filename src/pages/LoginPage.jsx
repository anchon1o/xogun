import { useEffect, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import Logo from '../components/shared/Logo'
import { tx } from '../i18n'
import { cagandoLib } from '../lib/cagando'

// Sen rede o erro de Supabase non é «contrasinal incorrecto»: dicilo claro.
function loginMessage(error) {
  if (error.xogun) return error.xogun
  const offline = (typeof navigator !== 'undefined' && navigator.onLine === false)
    || error.status === 0 || error.name === 'AuthRetryableFetchError' || error.name === 'TypeError'
    || /fetch|network/i.test(error.message || '')
  if (offline) return tx("Non hai conexión. Comproba a rede e volve tentalo.")
  if (error.status === 429) return tx("Demasiados intentos. Agarda un minuto e volve tentalo.")
  return tx("Usuario ou contrasinal incorrecto")
}

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)
  const [showPass, setShowPass] = useState(false)
  const { signIn, enterWithTokens } = useAuth()
  const navigate = useNavigate()
  const back = useRef(false)

  // Volta da páxina de conta de Cagando: cambia o código dun só uso pola sesión
  useEffect(() => {
    if (back.current || !window.location.hash.includes('cag_codigo=')) return
    back.current = true
    setLoading(true)
    const fail = msg => { setError(msg || tx("Non puidemos entrar con Cagando. Próbao outra vez.")); setLoading(false) }
    cagandoLib().then(C => C.volta('xogun', async r => {
      if (!r?.access_token) return fail()
      const { error } = await enterWithTokens(r)
      if (error) fail(error.xogun)
      else navigate('/')
    })).catch(() => fail())
  }, [])

  function handleCagando() {
    setError('')
    cagandoLib().then(C => C.entrar('xogun')).catch(() => setError(tx("Non hai conexión. Comproba a rede e volve tentalo.")))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    let error
    try { ({ error } = await signIn(username, password)) } catch (e) { error = e || {} }
    if (error) { setError(loginMessage(error)); setLoading(false) }
    else navigate('/')
  }

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Logo size={64} className="mx-auto mb-4" />
          <h1 className="font-display text-3xl text-xogun-accent tracking-wider">{tx("Xōgun")}</h1>
          <p className="text-xogun-muted text-sm mt-1">{tx("Inicia sesión para acceder á túa colección")}</p>
        </div>
        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="login-user">{tx("Nome de usuario")}</label>
              <input id="login-user" name="username" className="input" type="text" placeholder={tx("o teu usuario")}
                value={username} onChange={e => setUsername(e.target.value)}
                required autoFocus autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                enterKeyHint="next" />
            </div>
            <div>
              <label className="label" htmlFor="login-pass">{tx("Contrasinal")}</label>
              <div className="relative">
                <input id="login-pass" name="password" className="input pr-11" type={showPass ? 'text' : 'password'}
                  placeholder="••••••••" autoComplete="current-password" autoCapitalize="none" autoCorrect="off"
                  spellCheck={false} enterKeyHint="go"
                  value={password} onChange={e => setPassword(e.target.value)} required />
                <button type="button" onClick={() => setShowPass(v => !v)} aria-pressed={showPass}
                  aria-label={showPass ? tx("Agochar o contrasinal") : tx("Amosar o contrasinal")}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full text-xogun-muted hover:text-xogun-text">
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            {error && <p role="alert" className="text-xogun-red text-sm text-center">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-50">
              {loading ? tx("Entrando...") : tx("Entrar")}
            </button>
            <button type="button" onClick={handleCagando} disabled={loading} className="btn-secondary w-full disabled:opacity-50">
              {tx("Entrar con Cagando")}
            </button>
          </form>
        </div>
        <p className="text-center text-xogun-muted text-xs mt-4">
          {tx("Non tes conta? Entra co teu carné de Cagando.")}
        </p>
        <div className="text-center mt-2">
          <Link to="/" className="text-xogun-muted text-xs hover:text-xogun-accent transition-colors">
            {tx("← Volver ao inicio")}
          </Link>
        </div>
      </div>
    </div>
  )
}
