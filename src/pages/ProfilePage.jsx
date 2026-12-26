import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useAvatars } from '../hooks/useAvatars'
import { useCollection, COLLECTION_STATUSES, VISIBILITY_OPTIONS } from '../hooks/useCollection'
import { useFriendships } from '../hooks/useFriendships'
import { useAppConfig } from '../contexts/AppConfigContext'
import { UserAvatar } from '../hooks/useAvatars'
import MyFeedbackPanel from '../components/shared/MyFeedbackPanel'
import MySuggestions from '../components/collection/MySuggestions'
import { Save, Users, BookOpen, Swords } from 'lucide-react'
import { useToast } from '../contexts/ToastContext'
import { tx } from '../i18n'

const THEME_OPTIONS = [
  { id: 'dark',  label: tx("Escuro") },
  { id: 'light', label: tx("Claro") },
]

function formFromProfile(profile) {
  return {
    display_name:          profile?.display_name || '',
    bio:                   profile?.bio || '',
    city:                  profile?.city || '',
    avatar_id:             profile?.avatar_id || null,
    avatar_color:          profile?.avatar_color || '#c8a96e',
    theme:                 profile?.theme || 'dark',
    accent_color:          profile?.accent_color || '#c8a96e',
    collection_visibility: profile?.collection_visibility || 'friends',
    notifications_enabled: profile?.notifications_enabled !== false,
  }
}

export default function ProfilePage() {
  const { user, profile, updateProfile } = useAuth()
  const { avatars } = useAvatars()
  const { stats } = useCollection(user?.id)
  const { friends } = useFriendships(user?.id)
  const { config } = useAppConfig()
  const ACCENT_PRESETS = config.accent_presets || []

  const toast = useToast()

  const [form, setForm] = useState(() => formFromProfile(profile))
  const [saving, setSaving] = useState(false)
  const [saved, setSaved]   = useState(false)
  const touched = useRef(false)

  // Se o perfil chega despois de abrir a páxina, enche o formulario (sen pisar o que xa se escribiu)
  useEffect(() => {
    if (profile && !touched.current) setForm(formFromProfile(profile))
  }, [profile?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  function set(key, val) { touched.current = true; setSaved(false); setForm(f => ({ ...f, [key]: val })) }

  async function handleSave() {
    if (saving) return
    const display_name = form.display_name.trim()
    if (!display_name) { toast.error(tx("Escribe un nome para mostrar")); return }
    setSaving(true)
    const res = await updateProfile({ ...form, display_name, city: form.city.trim(), bio: form.bio.trim() })
    setSaving(false)
    if (!res || res.error) { toast.error(tx("Non se puido gardar o perfil — téntao de novo")); return }
    touched.current = false
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="section-title">{tx("O meu perfil")}</h1>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: <BookOpen size={16} />, label: tx("Xogos"), value: stats.total },
          { icon: <Swords size={16} />, label: tx("Partidas"), value: stats.timesPlayed },
          { icon: <Users size={16} />, label: tx("Amigos"), value: friends.length, to: '/amigos' },
        ].map(s => {
          const Wrapper = s.to ? Link : 'div'
          return (
            <Wrapper key={s.label} to={s.to} className={`card text-center ${s.to ? 'hover:border-xogun-accent transition-colors' : ''}`}>
              <div className="flex items-center justify-center gap-1.5 text-xogun-muted mb-1">{s.icon}<span className="text-xs">{s.label}</span></div>
              <div className="font-display text-2xl text-xogun-accent">{s.value}</div>
            </Wrapper>
          )
        })}
      </div>

      {/* Avatar + identidade */}
      <div className="card space-y-4">
        <h2 className="font-medium text-sm text-xogun-muted uppercase tracking-wider">{tx("Identidade")}</h2>

        {/* Avatar preview + color */}
        <div className="flex items-center gap-4">
          <UserAvatar profile={{ ...profile, ...form }} size={64} />
          <div className="space-y-2">
            <div>
              <p className="label" id="perfil-cor">{tx("Cor")}</p>
              <div className="flex gap-1 flex-wrap" role="group" aria-labelledby="perfil-cor">
                {ACCENT_PRESETS.map(c => (
                  <button key={c} type="button" onClick={() => { set('avatar_color', c); set('accent_color', c) }}
                    aria-label={tx("Cor {0}", c)} aria-pressed={form.avatar_color === c}
                    className="w-8 h-8 flex items-center justify-center rounded-full group">
                    <span className={`block w-6 h-6 rounded-full border-2 transition-all group-hover:scale-110 ${form.avatar_color === c ? 'border-white scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: c }} />
                  </button>
                ))}
                <span className="w-8 h-8 flex items-center justify-center">
                  <input type="color" value={form.avatar_color} aria-label={tx("Outra cor")}
                    onChange={e => { set('avatar_color', e.target.value); set('accent_color', e.target.value) }}
                    className="w-6 h-6 rounded-full border-2 border-xogun-border cursor-pointer p-0" />
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Avatar grid */}
        {avatars.length > 0 && (
          <div>
            <p className="label" id="perfil-avatar">{tx("Avatar")}</p>
            <div className="flex gap-2 flex-wrap" role="group" aria-labelledby="perfil-avatar">
              <button type="button" onClick={() => set('avatar_id', null)}
                aria-label={tx("Inicial do nome")} aria-pressed={!form.avatar_id}
                className={`w-12 h-12 rounded-full border-2 flex items-center justify-center font-bold text-lg transition-all ${!form.avatar_id ? 'border-xogun-accent' : 'border-xogun-border hover:border-xogun-accent/50'}`}
                style={{ backgroundColor: form.avatar_color + '33', color: form.avatar_color }}>
                {(form.display_name.trim() || tx("X"))[0].toUpperCase()}
              </button>
              {avatars.map(av => {
                const colored = av.svg.replace(/fill="currentColor"/g, `fill="${form.avatar_color}"`)
                return (
                  <button key={av.id} type="button" onClick={() => set('avatar_id', av.id)}
                    aria-label={tx(av.name)} aria-pressed={form.avatar_id === av.id}
                    className={`w-12 h-12 rounded-full border-2 p-1.5 transition-all ${form.avatar_id === av.id ? 'border-xogun-accent' : 'border-xogun-border hover:border-xogun-accent/50'}`}
                    style={{ backgroundColor: form.avatar_color + '22' }}
                    dangerouslySetInnerHTML={{ __html: colored }}
                    title={tx(av.name)} />
                )
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label className="label" htmlFor="perfil-nome">{tx("Nome para mostrar")}</label>
            <input id="perfil-nome" className="input" value={form.display_name} maxLength={40} autoComplete="nickname" enterKeyHint="next"
              onChange={e => set('display_name', e.target.value)} /></div>
          <div><label className="label" htmlFor="perfil-cidade">{tx("Cidade / zona")}</label>
            <input id="perfil-cidade" className="input" value={form.city} maxLength={60} enterKeyHint="next"
              onChange={e => set('city', e.target.value)} placeholder={tx("A Coruña...")} /></div>
        </div>

        <div><label className="label" htmlFor="perfil-bio">{tx("Bio")}</label>
          <textarea id="perfil-bio" className="input" rows={2} value={form.bio} onChange={e => set('bio', e.target.value)} placeholder={tx("Breve presentación...")} /></div>
      </div>

      {/* Preferencias */}
      <div className="card space-y-4">
        <h2 className="font-medium text-sm text-xogun-muted uppercase tracking-wider">{tx("Preferencias")}</h2>

        <div>
          <p className="label" id="perfil-tema">{tx("Tema")}</p>
          <div className="flex gap-2" role="group" aria-labelledby="perfil-tema">
            {THEME_OPTIONS.map(t => (
              <button key={t.id} type="button" onClick={() => set('theme', t.id)} aria-pressed={form.theme === t.id}
                className={`px-4 py-2 rounded-lg text-sm border transition-colors ${form.theme === t.id ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="label" id="perfil-vis">{tx("Visibilidade por defecto")}</p>
          <p className="text-xogun-muted text-xs mb-2" id="perfil-vis-axuda">{tx("Aplícase aos xogos novos que engadas. Podes cambiala individualmente en cada xogo dende a túa colección.")}</p>
          <div className="flex gap-2 flex-wrap" role="group" aria-labelledby="perfil-vis" aria-describedby="perfil-vis-axuda">
            {VISIBILITY_OPTIONS.map(v => (
              <button key={v.id} type="button" onClick={() => set('collection_visibility', v.id)} aria-pressed={form.collection_visibility === v.id}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm border transition-colors ${form.collection_visibility === v.id ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
                <span aria-hidden="true">{v.emoji}</span> {v.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="label mb-0" id="perfil-notif">{tx("Notificacións")}</p>
            <p className="text-xogun-muted text-xs" id="perfil-notif-axuda">{tx("Solicitudes de amizade, aprobacións de suxestións e presets.")}</p>
          </div>
          <button onClick={() => set('notifications_enabled', !form.notifications_enabled)} type="button"
            role="switch" aria-checked={form.notifications_enabled} aria-labelledby="perfil-notif" aria-describedby="perfil-notif-axuda"
            className={`relative w-12 h-7 rounded-full transition-colors flex-shrink-0 ${form.notifications_enabled ? 'bg-xogun-accent' : 'bg-xogun-border'}`}>
            <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${form.notifications_enabled ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>
      </div>

      <button onClick={handleSave} disabled={saving}
        className="btn-primary flex items-center gap-2 disabled:opacity-50">
        <Save size={14} aria-hidden="true" />
        {saving ? tx("Gardando...") : saved ? tx("✓ Gardado") : tx("Gardar cambios")}
      </button>

      {/* Fallos e propostas enviados polo usuario */}
      <MySuggestions userId={user?.id} />

      <div className="card">
        <MyFeedbackPanel />
      </div>
    </div>
  )
}
