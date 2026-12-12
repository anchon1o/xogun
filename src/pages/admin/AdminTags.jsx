import { useState, useEffect, useMemo, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import { adminApi } from '../../lib/adminApi'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { Wand2, Square, Tags, AlertCircle } from 'lucide-react'
import { tx } from '../../i18n'

const empty = a => !Array.isArray(a) || a.length === 0

// Completar categorías e mecánicas do catálogo desde a ficha pública de BGG (sen API nin token).
// Só enche o que estea baleiro: o que se puxo a man no formulario non se toca.
export default function AdminTags() {
  const { user } = useAuth()
  const toast = useToast()
  const [games, setGames] = useState([])
  const [mine, setMine] = useState(new Set())
  const [cats, setCats] = useState({})
  const [mechs, setMechs] = useState({})
  const [loading, setLoading] = useState(true)
  const [scope, setScope] = useState('mine')
  const [auto, setAuto] = useState(null)       // { done, total, ok }
  const [failed, setFailed] = useState({})     // gameId → motivo
  const [recent, setRecent] = useState([])     // últimos xogos completados
  const stopRef = useRef(false)

  useEffect(() => { load() }, [user?.id])

  async function load() {
    setLoading(true)
    const [{ data }, { data: col }, { data: c }, { data: m }] = await Promise.all([
      supabase.from('games').select('id, name, bgg_id, category_ids, mechanic_ids').eq('approved', true).order('name'),
      user ? supabase.from('user_games').select('game_id').eq('user_id', user.id) : Promise.resolve({ data: [] }),
      supabase.from('game_categories').select('id, name'),
      supabase.from('game_mechanics').select('id, name'),
    ])
    setGames(data || [])
    const ids = new Set((col || []).map(x => x.game_id))
    setMine(ids)
    if (ids.size === 0) setScope('all')
    setCats(Object.fromEntries((c || []).map(x => [x.id, x.name])))
    setMechs(Object.fromEntries((m || []).map(x => [x.id, x.name])))
    setLoading(false)
  }

  const inScope = useMemo(() => games.filter(g => scope === 'all' || mine.has(g.id)), [games, mine, scope])
  const pending = useMemo(() => inScope.filter(g => empty(g.category_ids) || empty(g.mechanic_ids)), [inScope])
  const runnable = pending.filter(g => g.bgg_id && !failed[g.id])
  const withTags = inScope.length - pending.length

  async function run() {
    const list = runnable
    if (list.length === 0) { toast.error(tx("Non hai xogos para completar automaticamente")); return }
    stopRef.current = false
    let ok = 0, blocked = 0
    setAuto({ done: 0, total: list.length, ok: 0 })
    for (let i = 0; i < list.length; i++) {
      if (stopRef.current) break
      const g = list[i]
      const { data, error } = await adminApi('admin-game-tags', { gameId: g.id })
      if (error) {
        setFailed(f => ({ ...f, [g.id]: error }))
        blocked = /BGG respondeu (403|429|503)/.test(error) ? blocked + 1 : 0
        if (blocked >= 3) { toast.error(tx("BGG está a bloquear as peticións. Proba máis tarde.")); break }
      } else {
        blocked = 0
        const nothing = empty(data.category_ids) && empty(data.mechanic_ids)
        if (nothing) setFailed(f => ({ ...f, [g.id]: tx("BGG non ten etiquetas que encaixen") }))
        else ok++
        // Se segue sen algunha das dúas, non se volve intentar nesta visita
        if (!nothing && (empty(data.category_ids) || empty(data.mechanic_ids)))
          setFailed(f => ({ ...f, [g.id]: empty(data.category_ids) ? tx("Sen categorías que encaixen") : tx("Sen mecánicas que encaixen") }))
        setGames(gs => gs.map(x => x.id === g.id ? { ...x, category_ids: data.category_ids, mechanic_ids: data.mechanic_ids } : x))
        if (!nothing) setRecent(r => [{ ...g, category_ids: data.category_ids, mechanic_ids: data.mechanic_ids }, ...r].slice(0, 8))
      }
      setAuto({ done: i + 1, total: list.length, ok })
      await new Promise(r => setTimeout(r, 900))
    }
    setAuto(null)
    toast.success(tx("{0} xogos con categorías e mecánicas novas", ok))
  }

  const failedList = pending.filter(g => failed[g.id])
  const noBgg = pending.filter(g => !g.bgg_id)

  return (
    <div>
      <h2 className="font-display text-xl text-xogun-accent mb-1">{tx("Categorías e mecánicas")}</h2>
      <p className="text-xogun-muted text-sm mb-4">
        {loading ? tx("Cargando…") : tx("{0} de {1} xogos teñen categorías e mecánicas.", withTags, inScope.length)}
        {' '}{tx("Serven para as recomendacións, os filtros e o comparador.")}
      </p>

      <div className="flex rounded-lg border border-xogun-border overflow-hidden text-sm w-fit mb-4">
        {[['mine', tx("A miña colección")], ['all', tx("Todo o catálogo")]].map(([k, l]) => (
          <button key={k} onClick={() => setScope(k)} disabled={!!auto}
            className={`px-3 py-2 ${scope === k ? 'bg-xogun-accent text-xogun-bg' : 'text-xogun-muted'}`}>{l}</button>
        ))}
      </div>

      <div className="card p-4 mb-4">
        <div className="flex items-start gap-3">
          <Wand2 size={20} className="text-xogun-accent flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">{tx("Completar desde BoardGameGeek")}</p>
            <p className="text-xs text-xogun-muted mt-0.5">
              {tx("Le a ficha pública de cada xogo e tradúceas ás categorías e mecánicas de Xōgun. Só enche as baleiras: o que puxeches a man non se toca.")}
            </p>
            {auto ? (
              <div className="mt-3">
                <div className="h-2 rounded-full bg-xogun-surface overflow-hidden">
                  <div className="h-full bg-xogun-accent transition-all" style={{ width: `${(auto.done / auto.total) * 100}%` }} />
                </div>
                <div className="flex items-center justify-between mt-1.5 text-xs text-xogun-muted">
                  <span>{tx("{0} / {1} · {2} completados", auto.done, auto.total, auto.ok)}</span>
                  <button onClick={() => { stopRef.current = true }} className="btn-ghost px-2 py-1 text-xs flex items-center gap-1"><Square size={12} /> {tx("Parar")}</button>
                </div>
              </div>
            ) : (
              <button onClick={run} disabled={loading || runnable.length === 0}
                className="btn-primary mt-3 text-sm flex items-center gap-1.5 disabled:opacity-40">
                <Tags size={14} /> {tx("Completar {0} xogos", runnable.length)}
              </button>
            )}
            {!loading && runnable.length > 40 && !auto && (
              <p className="text-[11px] text-xogun-muted mt-2">{tx("Tarda uns segundos por xogo. Podes paralo e seguir outro día: continúa polos que falten.")}</p>
            )}
          </div>
        </div>
      </div>

      {recent.length > 0 && (
        <div className="mb-4">
          <h3 className="text-sm font-medium mb-2">{tx("Acabados de completar")}</h3>
          <ul className="space-y-2">
            {recent.map(g => (
              <li key={g.id} className="card p-3">
                <p className="text-sm font-medium truncate">{g.name}</p>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {(g.category_ids || []).map(id => cats[id] && <span key={'c' + id} className="badge border-xogun-accent/40 text-xogun-accent bg-xogun-accent/10">{tx(cats[id])}</span>)}
                  {(g.mechanic_ids || []).map(id => mechs[id] && <span key={'m' + id} className="badge border-xogun-border text-xogun-muted">{tx(mechs[id])}</span>)}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(failedList.length > 0 || noBgg.length > 0) && (
        <div className="card p-4">
          <h3 className="text-sm font-medium mb-1 flex items-center gap-1.5"><AlertCircle size={14} className="text-xogun-muted" /> {tx("Para facer a man")}</h3>
          <p className="text-xs text-xogun-muted mb-2">{tx("Abre o xogo en Xogos → editar e marca as categorías e mecánicas.")}</p>
          <ul className="text-sm divide-y divide-xogun-border">
            {[...failedList, ...noBgg.filter(g => !failed[g.id])].map(g => (
              <li key={g.id} className="py-1.5 flex items-baseline justify-between gap-2">
                <span className="truncate">{g.name}</span>
                <span className="text-[11px] text-xogun-muted flex-shrink-0 text-right">{failed[g.id] || tx("Sen ID de BGG")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
