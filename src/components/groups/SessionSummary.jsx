import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Trophy, Clock, Users, Dices } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { tx } from '../../i18n'
import { MatchPhotoThumb } from '../matches/MatchPhoto'

const BEFORE_MS = 6 * 3600 * 1000 // a quedada «empeza» a contar 6 h antes (igual ca a función SQL)

export function fmtMins(m) {
  if (!m) return ''
  const h = Math.floor(m / 60), r = m % 60
  return h ? (r ? `${h} h ${r} min` : `${h} h`) : `${r} min`
}

// Resumo do día da quedada (Plan 13.2): partidas rematadas que gardaron quen creou a sesión
// e os convidados arredor da hora da quedada (RPC `session_matches`, sql/cousas-17).
// Se a función non existe ou falla, non se amosa nada.
export default function SessionSummary({ matchId, plannedAt, userId }) {
  const [rows, setRows] = useState(null)
  // Fotos da mesa (15.2, RPC `session_match_photos`, sql/cousas-18); sen ela, sen fotos
  const [photos, setPhotos] = useState({})
  const started = plannedAt && Date.now() >= new Date(plannedAt).getTime() - BEFORE_MS

  useEffect(() => {
    if (!matchId || !started) return
    let alive = true
    supabase.rpc('session_matches', { p_session: matchId }).then(({ data, error }) => {
      if (alive) setRows(error ? null : (data || []))
    })
    supabase.rpc('session_match_photos', { p_session: matchId }).then(({ data, error }) => {
      if (alive && !error) setPhotos(Object.fromEntries((data || []).map(r => [r.id, r.photo_url])))
    })
    return () => { alive = false }
  }, [matchId, started])

  if (!started || rows === null) return null

  if (rows.length === 0) {
    // Antes da hora non se di nada; despois, un recordatorio de como se enchen
    if (Date.now() < new Date(plannedAt).getTime()) return null
    return (
      <p className="text-[11px] text-xogun-muted flex items-start gap-1.5">
        <Dices size={12} className="flex-shrink-0 mt-0.5" />
        <span>{tx("Aínda non hai partidas gardadas desta quedada. Gardádeas en Ferramentas → Marcador → «Rematar partida» e saen aquí.")}</span>
      </p>
    )
  }

  const total = rows.reduce((s, r) => s + (r.duration_mins || 0), 0)
  const champ = sessionChampion(rows)

  return (
    <div className="rounded-lg border border-xogun-border bg-xogun-surface/50 px-3 py-2 space-y-2">
      <p className="text-xs flex items-center gap-1.5 flex-wrap">
        <Dices size={13} className="text-xogun-accent" />
        <span className="font-medium">{tx("Resumo da quedada")}</span>
        <span className="text-xogun-muted">
          · {rows.length === 1 ? tx("1 partida") : tx("{0} partidas", rows.length)}{total > 0 && ` · ${fmtMins(total)}`}
        </span>
      </p>
      {champ && (
        <p className="text-[11px] text-xogun-accent flex items-center gap-1">
          <Trophy size={11} /> {tx("{0} gañou {1} partidas", champ[0], champ[1])}
        </p>
      )}
      <SessionMatchList rows={rows} photos={photos} userId={userId} />
    </div>
  )
}

// Quen gañou máis nunha quedada (só se hai 2+ partidas e alguén gañou máis dunha, sen empate)
export function sessionChampion(rows) {
  const wins = {}
  rows.forEach(r => (r.players || []).filter(p => p.winner).forEach(p => { wins[p.name] = (wins[p.name] || 0) + 1 }))
  const best = Object.entries(wins).sort((a, b) => b[1] - a[1])
  return rows.length > 1 && best[0]?.[1] > 1 && best[0][1] > (best[1]?.[1] || 0) ? best[0] : null
}

// Lista das partidas dunha quedada (filas de `session_matches`), con foto se a hai.
// Tamén a usa o historial de quedadas do grupo (Plan 26.1).
export function SessionMatchList({ rows, photos = {}, userId }) {
  return (
    <ul className="space-y-1.5">
      {rows.map(r => {
        const winners = (r.players || []).filter(p => p.winner).map(p => p.name)
        const n = (r.players || []).length
        const name = r.game_name || tx("Partida")
        return (
          <li key={r.id} className="text-xs min-w-0 flex items-center gap-2">
            {photos[r.id] && <MatchPhotoThumb url={photos[r.id]} className="w-12 h-9" alt={tx("Foto da mesa: {0}", name)} />}
            <span className="flex-1 min-w-0">
            <span className="flex items-center gap-2 min-w-0">
              {r.created_by === userId ? (
                <Link to={`/partidas?partida=${r.id}`} className="font-medium truncate text-xogun-text hover:text-xogun-accent">{name}</Link>
              ) : (
                <span className="font-medium truncate">{name}</span>
              )}
              <span className="text-xogun-muted text-[11px] flex items-center gap-2 flex-shrink-0">
                {n > 0 && <span className="flex items-center gap-0.5"><Users size={10} />{n}</span>}
                {r.duration_mins > 0 && <span className="flex items-center gap-0.5"><Clock size={10} />{fmtMins(r.duration_mins)}</span>}
              </span>
            </span>
            <span className={`block text-[11px] truncate ${winners.length ? 'text-xogun-accent' : 'text-xogun-muted'}`}>
              {winners.length ? `🏆 ${winners.join(', ')}` : tx("Sen gañador")}
            </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
