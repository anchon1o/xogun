import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { createRounds, setResult, findPairing, isTables, isDone } from '../lib/tournament'

// Torneos (Plan 6.2). Táboa xogun.tournaments (sql/cousas-11-torneos.sql).
// Se a táboa aínda non existe, gárdanse neste dispositivo (localStorage) para que funcione igual.
const LOCAL_KEY = 'xogun.tournaments'
let localMode = false

// Torneos por mesas (7.3): se a base de datos aínda non acepta o formato 'tables'
// (sql/cousas-12), gárdanse como 'league' e recoñécense polas roldas.
const normalize = t => (t && isTables(t) ? { ...t, format: 'tables' } : t)
const badFormat = e => !!e && e.code === '23514'

const missingTable = e => !!e && e.code !== '23514' && (e.code === 'PGRST205' || e.code === '42P01' || /tournaments/i.test(e.message || ''))

function readLocal() {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]') } catch { return [] }
}
function writeLocal(list) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(list)) } catch { /* sen almacenamento */ }
}

async function loadOne(id) {
  if (!localMode) {
    const { data, error } = await supabase.from('tournaments').select('*').eq('id', id).maybeSingle()
    if (!missingTable(error)) return normalize(data) || null
    localMode = true
  }
  return normalize(readLocal().find(t => t.id === id)) || null
}

async function saveOne(t) {
  const patch = { rounds: t.rounds, status: t.status, champion: t.champion, updated_at: new Date().toISOString() }
  if (!localMode) {
    const { error } = await supabase.from('tournaments').update(patch).eq('id', t.id)
    if (!missingTable(error)) return { error }
    localMode = true
  }
  writeLocal(readLocal().map(x => x.id === t.id ? { ...x, ...patch } : x))
  return { error: null }
}

// Anota o resultado dunha partida do torneo (desde o Marcador ou a man)
export async function saveTournamentResult(tournamentId, pairingId, winner, matchId = null) {
  const t = await loadOne(tournamentId)
  if (!t || !findPairing(t, pairingId)) return { error: { message: 'not found' } }
  const next = setResult(t, pairingId, winner, matchId)
  const { error } = await saveOne(next)
  const after = findPairing(next, pairingId)?.pairing
  return { data: next, error, pending: !after || !isDone(after) }
}

export function useTournaments(userId) {
  const [tournaments, setTournaments] = useState([])
  const [loading, setLoading] = useState(true)
  const [isLocal, setIsLocal] = useState(localMode)

  const fetch = useCallback(async () => {
    if (!userId) { setLoading(false); return }
    setLoading(true)
    if (!localMode) {
      const { data, error } = await supabase.from('tournaments').select('*').order('created_at', { ascending: false })
      if (missingTable(error)) localMode = true
      else setTournaments((data || []).map(normalize))
    }
    if (localMode) setTournaments(readLocal().map(normalize))
    setIsLocal(localMode)
    setLoading(false)
  }, [userId])

  useEffect(() => { fetch() }, [fetch])

  async function createTournament({ name, format, players, game, groupId, tableSize, roundsCount }) {
    const row = {
      name: name.trim().slice(0, 80),
      format,
      players,
      rounds: createRounds(format, players, { tableSize, roundsCount }),
      game_id: game?.id || null,
      game_name: game?.name || null,
      group_id: groupId || null,
      status: 'active',
      champion: null,
      created_by: userId,
    }
    if (!localMode) {
      let { data, error } = await supabase.from('tournaments').insert(row).select().single()
      if (badFormat(error) && format === 'tables') {
        ;({ data, error } = await supabase.from('tournaments').insert({ ...row, format: 'league' }).select().single())
      }
      if (!missingTable(error)) {
        data = normalize(data)
        if (!error) setTournaments(list => [data, ...list])
        return { data, error }
      }
      localMode = true
      setIsLocal(true)
    }
    const data = { ...row, id: crypto.randomUUID(), group_id: null, created_at: new Date().toISOString() }
    const list = [data, ...readLocal()]
    writeLocal(list)
    setTournaments(list)
    return { data, error: null }
  }

  async function updateResult(t, pairingId, winner) {
    const next = setResult(t, pairingId, winner)
    setTournaments(list => list.map(x => x.id === t.id ? next : x))
    const { error } = await saveOne(next)
    if (error) await fetch()
    return { data: next, error }
  }

  async function deleteTournament(id) {
    if (!localMode) {
      const { error } = await supabase.from('tournaments').delete().eq('id', id)
      if (!missingTable(error)) {
        if (!error) setTournaments(list => list.filter(t => t.id !== id))
        return { error }
      }
      localMode = true
    }
    const list = readLocal().filter(t => t.id !== id)
    writeLocal(list)
    setTournaments(list)
    return { error: null }
  }

  return { tournaments, loading, isLocal, refetch: fetch, createTournament, updateResult, deleteTournament }
}
