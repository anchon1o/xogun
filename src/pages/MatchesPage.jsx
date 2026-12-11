import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useMatches } from '../hooks/useMatches'
import { exportMatchesToCSV } from '../lib/exportMatches'
import { Plus, Calendar, Clock, Trophy, Users, Download, Pencil, StickyNote } from 'lucide-react'
import EditMatchModal from '../components/matches/EditMatchModal'
import { tx, locale } from '../i18n'

export default function MatchesPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { matches, loading, refetch } = useMatches(user?.id)
  const [activeTab, setActiveTab] = useState('finished')
  const [editing, setEditing] = useState(null)
  // ?partida=<id> (desde «Ver en Partidas» do Marcador): resalta e leva a esa partida
  const [params] = useSearchParams()
  const highlightId = params.get('partida')
  const scrolledRef = useRef(false)
  useEffect(() => {
    if (!highlightId || scrolledRef.current || loading) return
    const target = matches.find(m => m.id === highlightId)
    if (!target) return
    if (target.status !== 'finished') setActiveTab('all')
    scrolledRef.current = true
    requestAnimationFrame(() => {
      document.getElementById(`partida-${highlightId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }, [highlightId, matches, loading])

  const filtered = matches.filter(m => {
    if (activeTab === 'planned')  return m.status === 'planned'
    if (activeTab === 'finished') return m.status === 'finished'
    return true
  })

  function handleExport() {
    exportMatchesToCSV(filtered, `xogun-partidas-${activeTab}.csv`)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
        <div>
          <h1 className="section-title">{tx("Historial de partidas")}</h1>
          <p className="section-subtitle">{matches.length} {tx("partidas rexistradas")}</p>
        </div>
        <div className="flex gap-2">
          {filtered.length > 0 && (
            <button onClick={handleExport} className="btn-secondary flex items-center gap-1.5 text-xs">
              <Download size={13} /> {tx("Exportar CSV")}
            </button>
          )}
          <button onClick={() => navigate('/ferramentas')} className="btn-primary flex items-center gap-1.5 text-xs">
            <Plus size={13} /> {tx("Nova partida")}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-5 border-b border-xogun-border">
        {[['finished',tx("Xogadas")],['planned',tx("Planificadas")],['all',tx("Todas")]].map(([id, label]) => (
          <button key={id} onClick={() => setActiveTab(id)}
            className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${activeTab === id ? 'border-xogun-accent text-xogun-accent' : 'border-transparent text-xogun-muted hover:text-xogun-text'}`}>
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center text-xogun-muted py-20">{tx("Cargando partidas...")}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-xogun-muted mb-3">{tx("Non hai partidas rexistradas aínda.")}</p>
          <button onClick={() => navigate('/ferramentas')} className="btn-primary">{tx("Ir ao Marcador")}</button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(match => (
            <div key={match.id} id={`partida-${match.id}`}
              className={`card transition-colors ${match.id === highlightId ? 'border-xogun-accent/60 bg-xogun-accent/5 ring-1 ring-xogun-accent/30' : 'hover:border-xogun-accent/30'}`}>
              <div className="flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-sm">{match.game_name || match.games?.name || tx("Sen xogo")}</h3>
                  <div className="flex gap-3 text-xogun-muted text-xs mt-1 flex-wrap">
                    {match.planned_at && (
                      <span className="flex items-center gap-1"><Calendar size={10} />{new Date(match.planned_at).toLocaleDateString(locale)}</span>
                    )}
                    {match.finished_at && !match.planned_at && (
                      <span className="flex items-center gap-1"><Calendar size={10} />{new Date(match.finished_at).toLocaleDateString(locale)}</span>
                    )}
                    {match.duration_mins && (
                      <span className="flex items-center gap-1"><Clock size={10} />{match.duration_mins} min</span>
                    )}
                    {match.match_players?.length > 0 && (
                      <span className="flex items-center gap-1"><Users size={10} />{tx("{0} xogadores", match.match_players.length)}</span>
                    )}
                  </div>
                  {match.match_players?.length > 0 && (
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {[...match.match_players]
                        .sort((a, b) => (b.score?.total || 0) - (a.score?.total || 0))
                        .map(p => (
                        <span key={p.id} className="text-xs px-2 py-0.5 rounded-full border flex items-center gap-1"
                          style={{ borderColor: p.player_color + '66', color: p.player_color }}>
                          {p.profiles?.display_name || p.guest_name || tx("Convidado")}
                          {typeof p.score?.total === 'number' && <span className="font-display font-bold">{p.score.total}</span>}
                          {p.winner && '🏆'}
                        </span>
                      ))}
                    </div>
                  )}
                  {match.notes && (
                    <p className="text-xogun-muted text-xs mt-2 flex items-start gap-1 whitespace-pre-line">
                      <StickyNote size={11} className="mt-0.5 flex-shrink-0" />{match.notes}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                <span className={`badge flex-shrink-0 ${match.status === 'finished' ? 'border-green-500/30 text-green-400' : match.status === 'planned' ? 'border-xogun-accent/30 text-xogun-accent' : 'border-xogun-border text-xogun-muted'}`}>
                  {match.status === 'finished' ? tx("Rematada") : match.status === 'planned' ? tx("Planificada") : tx("En curso")}
                </span>
                {match.created_by === user?.id && (
                  <button onClick={() => setEditing(match)} aria-label={tx("Editar partida")}
                    className="w-9 h-9 -mr-2 flex items-center justify-center rounded-lg text-xogun-muted hover:text-xogun-accent">
                    <Pencil size={14} />
                  </button>
                )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <EditMatchModal match={editing} onClose={() => setEditing(null)}
          onSaved={refetch} onDeleted={refetch} />
      )}
    </div>
  )
}
