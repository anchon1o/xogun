import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { adminApi, randomPassword } from '../../lib/adminApi'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { Plus, Edit2, Trash2, Shield, UserX, UserCheck, KeyRound, Copy, Dices } from 'lucide-react'
import { tx, locale } from '../../i18n'
import { normalizeText } from '../../hooks/useGames'
import SearchInput from '../../components/shared/SearchInput'

const USERNAME_DOMAIN = '@xogun.app'
const toUsername = email => email?.replace(USERNAME_DOMAIN, '') || ''
const cleanUsername = v => v.toLowerCase().replace(/\s/g, '').replace(/[^a-z0-9._-]/g, '')
const EMPTY = { username: '', display_name: '', password: '', is_admin: false, avatar_color: '#c8a96e' }

function Avatar({ name, color, size = 'w-9 h-9 text-sm' }) {
  return (
    <div className={`${size} rounded-full flex items-center justify-center font-bold text-xogun-bg flex-shrink-0`}
      style={{ backgroundColor: color || '#c8a96e' }}>
      {(name || '?')[0].toUpperCase()}
    </div>
  )
}

function Modal({ title, onClose, children, footer }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal max-w-md">
        <div className="modal-header">
          <h2 className="font-display text-lg text-xogun-accent">{title}</h2>
          <button onClick={onClose} className="text-xogun-muted hover:text-xogun-text text-xl w-9 h-9 -m-2 flex items-center justify-center" aria-label={tx("Pechar")}>×</button>
        </div>
        <div className="p-5 space-y-4">{children}</div>
        <div className="modal-footer">{footer}</div>
      </div>
    </div>
  )
}

// Campo de contrasinal visible, con botóns de xerar e copiar
function PasswordField({ value, onChange, label }) {
  const toast = useToast()
  async function copy() {
    try { await navigator.clipboard.writeText(value); toast.success(tx("Contrasinal copiado")) }
    catch { toast.error(tx("Non se puido copiar")) }
  }
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex gap-2">
        <input className="input flex-1 font-mono" type="text" value={value} autoComplete="new-password"
          autoCapitalize="none" autoCorrect="off" spellCheck={false}
          onChange={e => onChange(e.target.value)} placeholder={tx("mínimo 6 caracteres")} />
        <button type="button" onClick={() => onChange(randomPassword())} className="btn-secondary px-3" title={tx("Xerar un contrasinal")} aria-label={tx("Xerar un contrasinal")}>
          <Dices size={15} />
        </button>
        <button type="button" onClick={copy} disabled={!value} className="btn-secondary px-3 disabled:opacity-40" title={tx("Copiar")} aria-label={tx("Copiar o contrasinal")}>
          <Copy size={15} />
        </button>
      </div>
    </div>
  )
}

export default function AdminUsers() {
  const { user: me } = useAuth()
  const toast = useToast()
  const [users, setUsers]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [query, setQuery]       = useState('')
  const [mode, setMode]         = useState(null)   // 'create' | 'edit' | 'password' | 'delete'
  const [target, setTarget]     = useState(null)
  const [form, setForm]         = useState(EMPTY)
  const [saving, setSaving]     = useState(false)
  const [error, setError]       = useState('')

  useEffect(() => { fetchUsers() }, [])

  async function fetchUsers() {
    setLoading(true)
    const { data } = await supabase.from('profiles').select('*').order('display_name')
    setUsers(data || []); setLoading(false)
  }

  function open(m, u = null) {
    setMode(m); setTarget(u); setError('')
    if (m === 'create') setForm({ ...EMPTY, password: randomPassword() })
    if (m === 'edit') setForm({ username: toUsername(u.email), display_name: u.display_name || '', password: '', is_admin: !!u.is_admin, avatar_color: u.avatar_color || '#c8a96e' })
    if (m === 'password') setForm({ ...EMPTY, password: randomPassword() })
  }
  function close() { setMode(null); setTarget(null); setError('') }

  async function run(path, body, okMsg) {
    setSaving(true); setError('')
    const { error } = await adminApi(path, body)
    setSaving(false)
    if (error) { setError(error); return false }
    toast.success(okMsg); close(); fetchUsers(); return true
  }

  function save() {
    if (!form.username) return setError(tx("Pon un nome de usuario"))
    if (mode === 'create') {
      if (form.password.length < 6) return setError(tx("O contrasinal debe ter polo menos 6 caracteres"))
      return run('admin-create-user', form, tx("Usuario \"{0}\" creado", form.username))
    }
    if (form.password && form.password.length < 6) return setError(tx("O contrasinal debe ter polo menos 6 caracteres"))
    const body = { userId: target.id, username: form.username, display_name: form.display_name, is_admin: form.is_admin, avatar_color: form.avatar_color }
    if (form.password) body.password = form.password
    return run('admin-update-user', body, tx("Usuario actualizado"))
  }

  function savePassword() {
    if (form.password.length < 6) return setError(tx("O contrasinal debe ter polo menos 6 caracteres"))
    return run('admin-update-user', { userId: target.id, password: form.password }, tx("Contrasinal de \"{0}\" cambiado", toUsername(target.email)))
  }

  async function toggleActive(u) {
    const { error } = await adminApi('admin-update-user', { userId: u.id, is_active: u.is_active === false })
    if (error) toast.error(error)
    else { toast.success(u.is_active === false ? tx("Usuario activado") : tx("Usuario desactivado")); fetchUsers() }
  }

  // Plan 14.3: sen acentos nin maiúsculas («brais» atopa «Bráis»)
  const q = normalizeText(query)
  const shown = users.filter(u => !q || normalizeText(u.display_name).includes(q) || normalizeText(toUsername(u.email)).includes(q))
  const isMe = u => u.id === me?.id

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-xl text-xogun-accent">{tx("Usuarios")}</h2>
          <p className="text-xogun-muted text-xs">{users.length === 1 ? tx("1 persoa") : tx("{0} persoas", users.length)} {tx("· entran só co nome de usuario")}</p>
        </div>
        <button onClick={() => open('create')} className="btn-primary flex items-center gap-1.5 text-sm whitespace-nowrap flex-shrink-0"><Plus size={15} /> {tx("Novo usuario")}</button>
      </div>

      {users.length > 5 && (
        <SearchInput className="mb-4" value={query} onChange={setQuery} placeholder={tx("Buscar usuario")} />
      )}

      {loading ? <p className="text-xogun-muted text-sm">{tx("Cargando...")}</p> : shown.length === 0 ? (
        <p className="text-xogun-muted text-sm">{q ? tx("Ningún usuario coincide coa busca.") : tx("Aínda non hai usuarios.")}</p>
      ) : (
        <div className="space-y-2">
          {shown.map(u => (
            <div key={u.id} className={`card flex flex-wrap items-center gap-3 ${u.is_active === false ? 'opacity-60' : ''}`}>
              <Avatar name={u.display_name || toUsername(u.email)} color={u.avatar_color} />
              <div className="flex-1 min-w-[140px]">
                <p className="text-sm font-medium flex items-center gap-1.5 flex-wrap">
                  {u.display_name || toUsername(u.email)}
                  {u.is_admin && <span className="badge border-xogun-accent/30 text-xogun-accent text-xs"><Shield size={10} className="inline mr-0.5" />{tx("Admin")}</span>}
                  {u.is_active === false && <span className="badge border-xogun-red/30 text-xogun-red text-xs">{tx("Inactivo")}</span>}
                  {isMe(u) && <span className="text-xogun-muted text-xs">{tx("(ti)")}</span>}
                </p>
                <p className="text-xogun-muted text-xs">@{toUsername(u.email)} · {u.last_seen ? tx("Última conexión: {0}", new Date(u.last_seen).toLocaleDateString(locale)) : tx("Nunca conectado")}</p>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <button onClick={() => open('password', u)} className="btn-ghost p-2.5" title={tx("Cambiar contrasinal")} aria-label={tx("Cambiar o contrasinal de {0}", u.display_name || toUsername(u.email))}><KeyRound size={15} /></button>
                <button onClick={() => open('edit', u)} className="btn-ghost p-2.5" title={tx("Editar")} aria-label={tx("Editar {0}", u.display_name || toUsername(u.email))}><Edit2 size={15} /></button>
                {!isMe(u) && <>
                  <button onClick={() => toggleActive(u)} className="btn-ghost p-2.5" title={u.is_active === false ? tx("Activar") : tx("Desactivar")}
                    aria-label={(u.is_active === false ? tx("Activar {0}", u.display_name || toUsername(u.email)) : tx("Desactivar {0}", u.display_name || toUsername(u.email)))}>
                    {u.is_active === false ? <UserCheck size={15} /> : <UserX size={15} />}
                  </button>
                  <button onClick={() => open('delete', u)} className="btn-ghost p-2.5 hover:text-xogun-red" title={tx("Eliminar")} aria-label={tx("Eliminar {0}", u.display_name || toUsername(u.email))}><Trash2 size={15} /></button>
                </>}
              </div>
            </div>
          ))}
        </div>
      )}

      {(mode === 'create' || mode === 'edit') && (
        <Modal title={mode === 'create' ? tx("Novo usuario") : tx("Editar usuario")} onClose={close}
          footer={<>
            <button onClick={close} className="btn-secondary">{tx("Cancelar")}</button>
            <button onClick={save} disabled={saving} className="btn-primary disabled:opacity-50">{saving ? tx("Gardando...") : tx("Gardar")}</button>
          </>}>
          <div>
            <label className="label">{tx("Nome de usuario *")}</label>
            <input className="input" type="text" value={form.username} autoCapitalize="none" autoCorrect="off" spellCheck={false}
              onChange={e => setForm(f => ({ ...f, username: cleanUsername(e.target.value) }))} placeholder={tx("por exemplo, uxia")} />
            <p className="text-xogun-muted text-xs mt-1">{tx("Co que entra na app. Só minúsculas, números, punto e guións.")}</p>
          </div>
          <div>
            <label className="label">{tx("Nome para mostrar")}</label>
            <input className="input" value={form.display_name} onChange={e => setForm(f => ({ ...f, display_name: e.target.value }))} placeholder={tx("Uxía")} />
          </div>
          <PasswordField label={mode === 'create' ? tx("Contrasinal *") : tx("Novo contrasinal (baleiro = non cambiar)")}
            value={form.password} onChange={v => setForm(f => ({ ...f, password: v }))} />
          <div className="flex items-center gap-3">
            <input type="color" value={form.avatar_color} onChange={e => setForm(f => ({ ...f, avatar_color: e.target.value }))}
              className="w-10 h-10 rounded-lg border-2 border-xogun-border cursor-pointer p-0" aria-label={tx("Cor do avatar")} />
            <Avatar name={form.display_name || form.username} color={form.avatar_color} size="w-10 h-10" />
            <span className="text-xogun-muted text-xs">{tx("Cor do avatar")}</span>
          </div>
          {!(mode === 'edit' && isMe(target)) && (
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={form.is_admin} onChange={e => setForm(f => ({ ...f, is_admin: e.target.checked }))} className="accent-xogun-accent" />
              <span className="text-sm">{tx("Administrador")}</span>
            </label>
          )}
          {mode === 'create' && <p className="text-xogun-muted text-xs">{tx("Copia o contrasinal antes de gardar para pasarllo á persoa.")}</p>}
          {error && <p className="text-xogun-red text-sm">{error}</p>}
        </Modal>
      )}

      {mode === 'password' && target && (
        <Modal title={tx("Cambiar contrasinal")} onClose={close}
          footer={<>
            <button onClick={close} className="btn-secondary">{tx("Cancelar")}</button>
            <button onClick={savePassword} disabled={saving} className="btn-primary disabled:opacity-50">{saving ? tx("Gardando...") : tx("Cambiar")}</button>
          </>}>
          <div className="flex items-center gap-3">
            <Avatar name={target.display_name || toUsername(target.email)} color={target.avatar_color} />
            <div>
              <p className="text-sm font-medium">{target.display_name || toUsername(target.email)}</p>
              <p className="text-xogun-muted text-xs">@{toUsername(target.email)}</p>
            </div>
          </div>
          <PasswordField label={tx("Novo contrasinal")} value={form.password} onChange={v => setForm(f => ({ ...f, password: v }))} />
          <p className="text-xogun-muted text-xs">{tx("O contrasinal anterior deixa de funcionar ao momento. Cópiao e pásallo á persoa.")}</p>
          {error && <p className="text-xogun-red text-sm">{error}</p>}
        </Modal>
      )}

      {mode === 'delete' && target && (
        <Modal title={tx("Eliminar usuario")} onClose={close}
          footer={<>
            <button onClick={close} className="btn-secondary">{tx("Cancelar")}</button>
            <button onClick={() => run('admin-delete-user', { userId: target.id }, tx("Usuario eliminado"))} disabled={saving}
              className="btn-primary bg-xogun-red border-xogun-red disabled:opacity-50">{saving ? tx("Eliminando...") : tx("Eliminar")}</button>
          </>}>
          <p className="text-sm">{tx("Vas eliminar a")} <b>{target.display_name || toUsername(target.email)}</b> (@{toUsername(target.email)}).</p>
          <p className="text-xogun-muted text-sm">{tx("Bórranse tamén a súa colección, listas, partidas e valoracións. Non se pode desfacer. Se só queres que non entre, mellor desactívao.")}</p>
          {error && <p className="text-xogun-red text-sm">{error}</p>}
        </Modal>
      )}
    </div>
  )
}
