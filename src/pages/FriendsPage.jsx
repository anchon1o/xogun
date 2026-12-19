import { Link } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { Search, UserPlus, Check, X, Users, Clock, Send } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useFriendships } from '../hooks/useFriendships'
import { UserAvatar } from '../hooks/useAvatars'
import { confirmDialog } from '../components/shared/ConfirmHost'
import { tx } from '../i18n'
import { supabase } from '../lib/supabase'
import { useToast } from '../contexts/ToastContext'
import SearchInput from '../components/shared/SearchInput'

function UserSearch({ userId, sendRequest, isFriend, hasPendingWith }) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [sending, setSending] = useState(null)
  const lastQuery = useRef('')

  // Busca con pausa (non unha consulta por letra) e sen que unha resposta
  // vella substitúa a da última busca.
  useEffect(() => {
    const q = query.trim()
    lastQuery.current = q
    if (!q || !userId) { setResults([]); setSearching(false); return }
    setSearching(true)
    const t = setTimeout(async () => {
      const { data } = await supabase
        .from('profiles')
        .select('id, display_name, email, avatar_id, avatar_color')
        .ilike('display_name', `%${q.replace(/[%_\\]/g, m => '\\' + m)}%`)
        .neq('id', userId)
        .limit(10)
      if (lastQuery.current !== q) return
      setResults(data || [])
      setSearching(false)
    }, 300)
    return () => clearTimeout(t)
  }, [query, userId])

  async function handleSend(u) {
    if (sending) return
    setSending(u.id)
    const { error } = await sendRequest(u.id)
    setSending(null)
    if (error) toast.error(tx("Non se puido enviar a solicitude"))
    else toast.success(tx("Solicitude enviada a {0}", u.display_name || tx("Usuario")))
  }

  return (
    <div className="card space-y-3">
      <p className="label flex items-center gap-1.5"><Search size={11} aria-hidden="true" /> {tx("Buscar usuarios")}</p>
      <SearchInput value={query} onChange={setQuery} placeholder={tx("Nome do usuario...")} label={tx("Buscar usuarios")} />
      {searching && <p className="text-xogun-muted text-xs" role="status">{tx("Buscando…")}</p>}
      {!searching && results.length > 0 && (
        <div className="space-y-1">
          {results.map(u => {
            const alreadyFriend = isFriend(u.id)
            const alreadyPending = hasPendingWith(u.id)
            return (
              <div key={u.id} className="flex items-center gap-3 px-2 py-1.5 rounded-lg hover:bg-xogun-surface transition-colors">
                <UserAvatar profile={u} size={32} />
                <span className="flex-1 text-sm truncate">{u.display_name || u.email?.replace('@xogun.app', '')}</span>
                {alreadyFriend ? (
                  <span className="text-xogun-muted text-xs flex items-center gap-1"><Check size={12} /> {tx("Amigos")}</span>
                ) : alreadyPending ? (
                  <span className="text-xogun-muted text-xs flex items-center gap-1"><Clock size={12} /> {tx("Pendente")}</span>
                ) : (
                  <button onClick={() => handleSend(u)} disabled={!!sending} className="btn-secondary text-xs py-1.5 flex items-center gap-1 disabled:opacity-50">
                    <UserPlus size={12} /> {sending === u.id ? tx("Mandando…") : tx("Engadir")}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
      {query.trim() && !searching && results.length === 0 && (
        <p className="text-xogun-muted text-xs" role="status">{tx("Ningún usuario atopado")}</p>
      )}
    </div>
  )
}

export default function FriendsPage() {
  const { user } = useAuth()
  const { friends, pending, sent, loading, acceptRequest, rejectRequest, cancelRequest, removeFriend, getFriendProfile, sendRequest, isFriend, hasPendingWith } = useFriendships(user?.id)

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="section-title flex items-center gap-2"><Users size={20} /> {tx("Amigos")}</h1>
        <p className="section-subtitle">{tx("Conecta con outros usuarios para compartir coleccións e listas")}</p>
      </div>

      <UserSearch userId={user?.id} sendRequest={sendRequest} isFriend={isFriend} hasPendingWith={hasPendingWith} />

      {pending.length > 0 && (
        <div>
          <h2 className="font-medium text-sm text-xogun-muted uppercase tracking-wider mb-2">{tx("Solicitudes recibidas")}</h2>
          <div className="space-y-2">
            {pending.map(f => {
              const profile = f.requester_profile
              return (
                <div key={f.id} className="card flex items-center gap-3">
                  <UserAvatar profile={profile} size={36} />
                  <span className="flex-1 text-sm font-medium truncate">{profile?.display_name || tx("Usuario")}</span>
                  <button onClick={() => acceptRequest(f.id)} className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-green-500/30 text-green-400 hover:bg-green-500/10 transition-colors">
                    <Check size={13} /> {tx("Aceptar")}
                  </button>
                  <button onClick={() => rejectRequest(f.id)} className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-xogun-red/30 text-xogun-red hover:bg-xogun-red/10 transition-colors">
                    <X size={13} /> {tx("Rexeitar")}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {sent.length > 0 && (
        <div>
          <h2 className="font-medium text-sm text-xogun-muted uppercase tracking-wider mb-2">{tx("Solicitudes enviadas")}</h2>
          <div className="space-y-2">
            {sent.map(f => {
              const profile = f.addressee_profile
              return (
                <div key={f.id} className="card flex items-center gap-3">
                  <UserAvatar profile={profile} size={36} />
                  <span className="flex-1 text-sm truncate">{profile?.display_name || tx("Usuario")}</span>
                  <span className="text-xogun-muted text-xs flex items-center gap-1"><Send size={12} /> {tx("Pendente")}</span>
                  <button onClick={() => cancelRequest(f.id)} aria-label={tx("Cancelar a solicitude a {0}", profile?.display_name || tx("Usuario"))}
                    className="btn-ghost w-9 h-9 flex items-center justify-center hover:text-xogun-red"><X size={15} /></button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div>
        <h2 className="font-medium text-sm text-xogun-muted uppercase tracking-wider mb-2">
          {tx("Os teus amigos")} {friends.length > 0 && `(${friends.length})`}
        </h2>
        {loading ? (
          <p className="text-xogun-muted text-sm">{tx("Cargando...")}</p>
        ) : friends.length === 0 ? (
          <p className="text-xogun-muted text-sm">{tx("Aínda non tes amigos engadidos. Búscaos arriba.")}</p>
        ) : (
          <div className="space-y-2">
            {friends.map(f => {
              const profile = getFriendProfile(f)
              return (
                <div key={f.id} className="card flex items-center gap-3">
                  <UserAvatar profile={profile} size={36} />
                  <Link to={`/coleccion/${profile?.id}`} className="flex-1 min-w-0 hover:text-xogun-accent">
                    <p className="text-sm font-medium truncate">{profile?.display_name || tx("Usuario")}</p>
                    <p className="text-xogun-muted text-[11px]">{tx("Ver a súa colección")}</p>
                  </Link>
                  <button onClick={async () => { if (await confirmDialog(tx("Eliminar a amizade con {0}?", profile?.display_name || tx("Usuario")), { confirmLabel: tx("Eliminar"), danger: true })) removeFriend(f.id) }}
                    aria-label={tx("Eliminar a amizade con {0}", profile?.display_name || tx("Usuario"))}
                    className="btn-ghost w-9 h-9 flex items-center justify-center hover:text-xogun-red"><X size={15} /></button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
