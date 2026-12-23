import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

// Puntos totais dun xogador nunha partida (rondas + seccións da plantilla)
function totalScore(score) {
  if (!score) return null
  const rounds = Array.isArray(score.rounds) ? score.rounds.reduce((a, n) => a + (Number(n) || 0), 0) : 0
  const sections = score.sections ? Object.values(score.sections).reduce((a, n) => a + (Number(n) || 0), 0) : 0
  const t = rounds + sections
  return (Array.isArray(score.rounds) && score.rounds.length) || (score.sections && Object.keys(score.sections).length) ? t : null
}

// Estatísticas das partidas rexistradas dun xogo (as que eu podo ver)
export function useGameStats(gameId) {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancel = false
    if (!gameId) { setLoading(false); return }
    setLoading(true)
    const cols = 'id, finished_at, created_at, duration_mins, match_players(user_id, guest_name, winner, score, profiles(display_name, email))'
    const query = withExtra => supabase
      .from('matches')
      .select(withExtra ? `${cols}, photo_url, expansion_ids` : cols)
      .eq('game_id', gameId)
      .eq('status', 'finished')
      .order('finished_at', { ascending: false })
    // Se a base aínda non ten `photo_url` (cousas-18) ou `expansion_ids` (cousas-24), repítese sen elas
    query(true)
      .then(res => res.error ? query(false) : res)
      .then(({ data }) => {
        if (cancel) return
        const matches = data || []
        const wins = {}, played = {}
        let record = null
        const durations = []
        // Expansións usadas (28.2): veces e última data por expansión
        const expUse = new Map()
        let baseOnly = 0
        for (const m of matches) {
          if (m.duration_mins) durations.push(m.duration_mins)
          const exps = Array.isArray(m.expansion_ids) ? m.expansion_ids : []
          if (!exps.length) baseOnly++
          for (const id of exps) {
            const d = m.finished_at || m.created_at
            const cur = expUse.get(id) || { id, count: 0, last: null }
            cur.count++
            if (d && (!cur.last || d > cur.last)) cur.last = d
            expUse.set(id, cur)
          }
          for (const p of m.match_players || []) {
            const name = p.profiles?.display_name || p.profiles?.email?.replace('@xogun.app', '') || p.guest_name || '?'
            played[name] = (played[name] || 0) + 1
            if (p.winner) wins[name] = (wins[name] || 0) + 1
            const t = totalScore(p.score)
            if (t !== null && (!record || t > record.points)) record = { name, points: t, date: m.finished_at || m.created_at }
          }
        }
        const ranking = Object.keys(played)
          .map(name => ({ name, played: played[name], wins: wins[name] || 0, rate: Math.round(((wins[name] || 0) / played[name]) * 100) }))
          .sort((a, b) => b.wins - a.wins || b.rate - a.rate)
        setStats({
          total: matches.length,
          last: matches[0]?.finished_at || matches[0]?.created_at || null,
          avgDuration: durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : null,
          ranking,
          record,
          expansions: [...expUse.values()].sort((a, b) => b.count - a.count || String(b.last).localeCompare(String(a.last))),
          baseOnly,
          // Fotos da mesa (16.1), da máis recente á máis antiga
          photos: matches.filter(m => m.photo_url).map(m => ({
            id: m.id,
            url: m.photo_url,
            date: m.finished_at || m.created_at,
            winners: (m.match_players || []).filter(p => p.winner).map(p => p.profiles?.display_name || p.guest_name || '?'),
          })),
          recent: matches.slice(0, 5).map(m => ({
            id: m.id,
            date: m.finished_at || m.created_at,
            winners: (m.match_players || []).filter(p => p.winner).map(p => p.profiles?.display_name || p.guest_name || '?'),
            players: (m.match_players || []).length,
          })),
        })
        setLoading(false)
      })
    return () => { cancel = true }
  }, [gameId])

  return { stats, loading }
}
