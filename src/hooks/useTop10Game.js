import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { tx } from '../i18n'

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

function generateCode(len = 6) {
  let code = ''
  for (let i = 0; i < len; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
  return code
}

function shuffle(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

async function pickPrompt(usedIds = []) {
  const { data } = await supabase.from('top10_prompts').select('*')
  const pool = data || []
  let candidates = pool.filter(p => !usedIds.includes(p.id))
  if (candidates.length === 0) candidates = pool // esgotáronse — permitir repetir
  return candidates[Math.floor(Math.random() * candidates.length)] || null
}

// ── Crear partida ──────────────────────────────────────────────────────────────
export async function createTop10Game(userId) {
  let code = generateCode()
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: existing } = await supabase.from('top10_games').select('id').eq('code', code).maybeSingle()
    if (!existing) break
    code = generateCode()
  }

  const { data: game, error } = await supabase
    .from('top10_games')
    .insert({ code, created_by: userId, status: 'waiting', round: 0 })
    .select()
    .single()

  if (error || !game) return { error }

  const { error: playerError } = await supabase
    .from('top10_players')
    .insert({ game_id: game.id, user_id: userId })

  if (playerError) return { error: playerError }

  return { data: game }
}

// ── Cálculo de puntuación acumulada ────────────────────────────────────────────
function computeScores(allAnswers) {
  const byRound = {}
  allAnswers.forEach(a => {
    if (a.rank != null) {
      if (!byRound[a.round]) byRound[a.round] = []
      byRound[a.round].push(a)
    }
  })
  const scores = {}
  Object.values(byRound).forEach(list => {
    const n = list.length
    list.forEach(a => {
      const points = n - a.rank + 1
      scores[a.user_id] = (scores[a.user_id] || 0) + points
    })
  })
  return scores
}

// ── Hook principal ─────────────────────────────────────────────────────────────
export function useTop10Game(code, userId) {
  const [game, setGame]             = useState(null)
  const [players, setPlayers]       = useState([])
  const [roundAnswers, setRoundAnswers] = useState([])
  const [allAnswers, setAllAnswers] = useState([])
  const [loading, setLoading]       = useState(true)
  const [notFound, setNotFound]     = useState(false)
  const [draft, setDraft]           = useState('')
  const [rankOrder, setRankOrder]   = useState([]) // ids en orde mentres o xuíz decide
  const pollRef = useRef(null)

  const fetchAll = useCallback(async () => {
    if (!code) { setLoading(false); return }

    const { data: g } = await supabase
      .from('top10_games')
      .select('*')
      .eq('code', code.toUpperCase())
      .maybeSingle()

    if (!g) { setNotFound(true); setLoading(false); return }
    setNotFound(false)
    setGame(g)

    const { data: p } = await supabase
      .from('top10_players')
      .select('*, profiles(display_name)')
      .eq('game_id', g.id)
      .order('joined_at')
    setPlayers(p || [])

    const { data: all } = await supabase
      .from('top10_answers')
      .select('*, profiles(display_name)')
      .eq('game_id', g.id)
      .order('created_at')
    setAllAnswers(all || [])
    setRoundAnswers((all || []).filter(a => a.round === g.round))

    setLoading(false)
  }, [code])

  // Unirse á partida se non se é xogador aínda
  useEffect(() => {
    if (!game || !userId) return
    const isPlayer = players.some(p => p.user_id === userId)
    if (!isPlayer) {
      supabase
        .from('top10_players')
        .insert({ game_id: game.id, user_id: userId })
        .then(() => fetchAll())
    }
  }, [game?.id, userId, players.length])

  useEffect(() => {
    fetchAll()
    pollRef.current = setInterval(fetchAll, 3000)
    return () => clearInterval(pollRef.current)
  }, [fetchAll])

  // Ao entrar nunha nova rolda de xulgamento, reiniciar a orde local do xuíz
  useEffect(() => {
    setRankOrder([])
  }, [game?.round, game?.status])

  const myPlayer  = players.find(p => p.user_id === userId) || null
  const isHost    = !!(game && userId && game.created_by === userId)
  const isJudge   = !!(game && userId && game.judge_id === userId)
  const myAnswer  = roundAnswers.find(a => a.user_id === userId) || null
  const nonJudgePlayers = players.filter(p => p.user_id !== game?.judge_id)
  const answeredCount   = roundAnswers.length
  const allSubmitted    = nonJudgePlayers.length > 0 && nonJudgePlayers.every(p => roundAnswers.some(a => a.user_id === p.user_id))
  const scores = computeScores(allAnswers)
  const leaderboard = players
    .map(p => ({ ...p, score: scores[p.user_id] || 0 }))
    .sort((a, b) => b.score - a.score)

  // ── Accións ───────────────────────────────────────────────────────────────

  async function startGame() {
    if (!game || players.length < 3) return { error: { message: tx("Precísanse polo menos 3 xogadores") } }
    const prompt = await pickPrompt([])
    if (!prompt) return { error: { message: tx("Non hai categorías dispoñibles") } }
    const firstJudge = players[0].user_id

    const { error } = await supabase
      .from('top10_games')
      .update({
        status: 'submitting',
        round: 1,
        judge_id: firstJudge,
        prompt: prompt.text,
        prompt_id: prompt.id,
        used_prompt_ids: [prompt.id],
      })
      .eq('id', game.id)

    if (!error) await fetchAll()
    return { error }
  }

  async function submitAnswer() {
    if (!game || !userId || !draft.trim()) return { error: { message: tx("Escribe unha resposta") } }
    const { error } = await supabase
      .from('top10_answers')
      .insert({ game_id: game.id, round: game.round, user_id: userId, text: draft.trim() })
    if (!error) { setDraft(''); await fetchAll() }
    return { error }
  }

  async function closeSubmissions() {
    if (!game) return { error: { message: tx("Sen partida") } }
    const { error } = await supabase
      .from('top10_games')
      .update({ status: 'judging' })
      .eq('id', game.id)
    if (!error) await fetchAll()
    return { error }
  }

  function toggleRank(answerId) {
    setRankOrder(prev =>
      prev.includes(answerId) ? prev.filter(id => id !== answerId) : [...prev, answerId]
    )
  }

  async function confirmRanking() {
    if (!game || rankOrder.length !== roundAnswers.length) {
      return { error: { message: tx("Ordena todas as respostas antes de confirmar") } }
    }
    // rank 1 = mellor (primeiro tocado)
    const updates = rankOrder.map((id, i) =>
      supabase.from('top10_answers').update({ rank: i + 1 }).eq('id', id)
    )
    const results = await Promise.all(updates)
    const failed = results.find(r => r.error)
    if (failed) return { error: failed.error }

    const { error } = await supabase
      .from('top10_games')
      .update({ status: 'results' })
      .eq('id', game.id)

    if (!error) await fetchAll()
    return { error }
  }

  async function nextRound() {
    if (!game) return { error: { message: tx("Sen partida") } }
    const currentIdx = players.findIndex(p => p.user_id === game.judge_id)
    const nextIdx    = (currentIdx + 1) % players.length
    const nextJudge  = players[nextIdx]?.user_id || game.created_by

    const usedIds = game.used_prompt_ids || []
    const prompt  = await pickPrompt(usedIds)
    if (!prompt) return { error: { message: tx("Non hai categorías dispoñibles") } }

    const { error } = await supabase
      .from('top10_games')
      .update({
        round: game.round + 1,
        status: 'submitting',
        judge_id: nextJudge,
        prompt: prompt.text,
        prompt_id: prompt.id,
        used_prompt_ids: [...usedIds, prompt.id],
      })
      .eq('id', game.id)

    if (!error) await fetchAll()
    return { error }
  }

  async function deleteGame() {
    if (!game) return { error: { message: tx("Sen partida") } }
    const { error } = await supabase.from('top10_games').delete().eq('id', game.id)
    return { error }
  }

  return {
    game, players, myPlayer, isHost, isJudge, loading, notFound,
    draft, setDraft, myAnswer, roundAnswers, allAnswers,
    answeredCount, allSubmitted, nonJudgePlayers,
    rankOrder, toggleRank, leaderboard,
    startGame, submitAnswer, closeSubmissions, confirmRanking, nextRound, deleteGame,
    refetch: fetchAll,
  }
}
