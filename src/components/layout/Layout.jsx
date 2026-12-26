import { useState, useEffect, useRef, Suspense } from 'react'
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useAppConfig } from '../../contexts/AppConfigContext'
import { Library, Wrench, Shield, LogOut, LogIn, Swords, Sparkles, User, UsersRound, TrendingUp, Layers, Calendar as CalendarIcon, Menu, X, ChevronDown, Search } from 'lucide-react'
import MusicPlayer from '../shared/MusicPlayer'
import { UserAvatar } from '../../hooks/useAvatars'
import Logo from '../shared/Logo'
import NotificationBell from './NotificationBell'
import OfflineBanner from './OfflineBanner'
import RouteEffects from './RouteEffects'
import PendingMatchesSync from './PendingMatchesSync'
import useEscapeKey from '../../hooks/useEscapeKey'
import LangSelector from '../shared/LangSelector'
import { tx } from '../../i18n'
import lazyPage, { PageLoading } from '../../lib/lazyPage.jsx'

// Plan 47.1: a busca global descárgase ao abrila
const GlobalSearch = lazyPage(() => import('./GlobalSearch'))

export default function Layout() {
  const { user, profile, signOut } = useAuth()
  const { config } = useAppConfig()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef(null)
  const [searchOpen, setSearchOpen] = useState(false)

  // Tecla «/» (teclado de tablet/ordenador) abre a busca, se non se está escribindo
  useEffect(() => {
    if (!user) return
    const onKey = e => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      const el = document.activeElement
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return
      if (document.querySelector('[aria-modal="true"], .modal-backdrop')) return
      e.preventDefault()
      setSearchOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [user])

  // O menú de usuario péchase ao tocar fóra del ou con Escape
  // (antes quedaba aberto por riba da páxina ata volver tocar o avatar)
  useEscapeKey(() => setUserMenuOpen(false), userMenuOpen)
  useEffect(() => {
    if (!userMenuOpen) return
    const onDown = e => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [userMenuOpen])

  async function handleSignOut() {
    await signOut(); navigate('/'); setUserMenuOpen(false)
  }

  const navLinks = [
    { to: '/catalogo',    icon: Library,  label: tx("Xogos") },
    { to: '/ferramentas', icon: Wrench,   label: tx("Ferramentas") },
    ...(user ? [
      { to: '/que-xogamos', icon: Sparkles, label: tx("Que xogamos?") },
      { to: '/partidas',  icon: Swords,   label: tx("Partidas") },
    ] : []),
  ]

  const bottomLinks = [
    { to: '/catalogo',    icon: Library,  label: tx("Xogos") },
    { to: '/que-xogamos', icon: Sparkles, label: tx("Que xogamos?") },
    { to: '/ferramentas', icon: Wrench,   label: tx("Ferramentas") },
    { to: '/partidas',    icon: Swords,   label: tx("Partidas") },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-xogun-bg">
      <RouteEffects appName={config.app_name || tx("Xōgun")} />
      <PendingMatchesSync />
      <header className="bg-xogun-surface border-b border-xogun-border sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2 flex-shrink-0">
            <Logo size={32} />
            <span className="font-display text-lg text-xogun-accent tracking-wider hidden sm:block">
              {config.app_name || tx("Xōgun")}
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 ml-4">
            {navLinks.map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors ${isActive ? 'tab-active' : 'tab-inactive'}`
                }>
                <Icon size={14} />{label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {user && (
              <button type="button" onClick={() => setSearchOpen(true)} aria-label={tx("Buscar en Xōgun")} title={tx("Buscar (/)")}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-xogun-muted hover:text-xogun-accent transition-colors">
                <Search size={18} />
              </button>
            )}
            <LangSelector />
            {user && profile?.notifications_enabled !== false && (
              <NotificationBell userId={user.id} />
            )}
            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button onClick={() => setUserMenuOpen(o => !o)} aria-label={tx("Menú de usuario")} aria-expanded={userMenuOpen}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg border border-xogun-border hover:border-xogun-accent transition-colors">
                  <UserAvatar profile={profile} size={28} />
                  <span className="hidden sm:block text-sm text-xogun-text">
                    {profile?.display_name || profile?.email?.replace('@xogun.app','')}
                  </span>
                  <ChevronDown size={12} className="text-xogun-muted" />
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 mt-1 w-48 card shadow-xl z-50 py-1">
                    <NavLink to="/perfil" onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-xogun-muted hover:text-xogun-text hover:bg-xogun-surface transition-colors">
                      <User size={13} /> {tx("O meu perfil")}
                    </NavLink>
                    <NavLink to="/grupos" onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-xogun-muted hover:text-xogun-text hover:bg-xogun-surface transition-colors">
                      <UsersRound size={13} /> {tx("Grupos")}
                    </NavLink>
                    <NavLink to="/amigos" onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-xogun-muted hover:text-xogun-text hover:bg-xogun-surface transition-colors">
                      <User size={13} /> {tx("Amigos")}
                    </NavLink>
                    <NavLink to="/estatisticas" onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-xogun-muted hover:text-xogun-text hover:bg-xogun-surface transition-colors">
                      <TrendingUp size={13} /> {tx("Estatísticas")}
                    </NavLink>
                    <NavLink to="/fundas" onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-xogun-muted hover:text-xogun-text hover:bg-xogun-surface transition-colors">
                      <Layers size={13} /> {tx("Fundas")}
                    </NavLink>
                    {/* Retos retirados do menú (nov 2026); a ruta /retos segue existindo */}
                    <NavLink to="/calendario" onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-xogun-muted hover:text-xogun-text hover:bg-xogun-surface transition-colors">
                      <CalendarIcon size={13} /> {tx("Calendario")}
                    </NavLink>
                    {profile?.is_admin && (
                      <NavLink to="/admin" onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-xogun-muted hover:text-xogun-accent hover:bg-xogun-surface transition-colors">
                        <Shield size={13} /> {tx("Administración")}
                      </NavLink>
                    )}
                    <hr className="border-xogun-border my-1" />
                    <button onClick={handleSignOut}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-xogun-muted hover:text-xogun-red hover:bg-xogun-surface transition-colors w-full text-left">
                      <LogOut size={13} /> {tx("Saír")}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button onClick={() => navigate('/login')}
                className="btn-primary flex items-center gap-1.5 py-1.5 text-xs">
                <LogIn size={13} /> {tx("Acceder")}
              </button>
            )}
            {!user && <button onClick={() => setMobileOpen(o => !o)} className="md:hidden btn-ghost p-1.5" aria-label={mobileOpen ? tx("Pechar menú") : tx("Abrir menú")} aria-expanded={mobileOpen}>
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>}
          </div>
        </div>

        {mobileOpen && (
          <nav className="md:hidden border-t border-xogun-border px-4 py-2 flex flex-col gap-1">
            {navLinks.map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to} onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm transition-colors ${isActive ? 'tab-active' : 'tab-inactive'}`
                }>
                <Icon size={15} />{label}
              </NavLink>
            ))}
          </nav>
        )}
        <OfflineBanner />
      </header>

      <main className={`flex-1 max-w-7xl mx-auto w-full px-4 py-6 ${user ? 'pb-24 md:pb-6' : ''}`}>
        <Suspense fallback={<PageLoading />}><Outlet /></Suspense>
      </main>

      {user && <MusicPlayer />}

      {searchOpen && (
        <Suspense fallback={null}><GlobalSearch onClose={() => setSearchOpen(false)} /></Suspense>
      )}

      {/* Barra inferior no móbil: as catro seccións principais a man do polgar */}
      {user && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-xogun-surface/95 backdrop-blur border-t border-xogun-border
                        grid grid-cols-4" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          {bottomLinks.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] transition-colors ${isActive ? 'text-xogun-accent' : 'text-xogun-muted'}`
              }>
              <Icon size={20} />{label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}
