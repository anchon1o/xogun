import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { linkPlayersToAccounts } from './linkPlayers'
import { queueMatchNotify } from './matchNotify'

// Partidas do Marcador gardadas sen rede (17.1).
// Cola en localStorage (`xogun.pendingMatches`), por usuario. Cada entrada leva a fila de
// `matches` xa cun `id` xerado no móbil: se a subida chega ao servidor pero a resposta
// se perde, o reintento dá «duplicate key» e non se crea dúas veces.
// Ao volver a rede súbese só (PendingMatchesSync no Layout) ou desde Partidas.

const KEY = 'xogun.pendingMatches'
export const PENDING_EVENT = 'xogun:pending-matches-changed'

function readAll() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch { return [] }
}

function writeAll(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* sen espazo ou bloqueado */ }
  try { window.dispatchEvent(new CustomEvent(PENDING_EVENT)) } catch { /* */ }
}

export function getPendingMatches(userId) {
  if (!userId) return []
  return readAll().filter(e => e.userId === userId)
}

// Erro de rede (sen conexión, servidor inalcanzable), non un erro da base de datos
export function isNetworkError(error) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  const msg = `${error?.message || ''} ${error?.details || ''}`
  return /failed to fetch|load failed|networkerror|network request failed|fetch failed/i.test(msg)
}

export function newMatchId() {
  try { return crypto.randomUUID() } catch {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
    })
  }
}

export function queueMatch(userId, entry) {
  const item = { localId: newMatchId(), userId, queuedAt: new Date().toISOString(), tries: 0, ...entry }
  writeAll([...readAll(), item])
  return item
}

export function discardPendingMatch(localId) {
  writeAll(readAll().filter(e => e.localId !== localId))
}

function updateEntry(localId, changes) {
  writeAll(readAll().map(e => e.localId === localId ? { ...e, ...changes } : e))
}

// Suma +1 a «veces xogado» se o xogo está na miña colección (só podo tocar a miña)
export async function bumpTimesPlayed(userId, gameId) {
  if (!userId || !gameId) return false
  const { data } = await supabase.from('user_games').select('times_played')
    .eq('user_id', userId).eq('game_id', gameId).maybeSingle()
  if (!data) return false
  const { error } = await supabase.from('user_games')
    .update({ times_played: (data.times_played || 0) + 1 })
    .eq('user_id', userId).eq('game_id', gameId)
  return !error
}

// Xogadores dunha partida xa creada: actualízanse polo nome (repetir non duplica)
async function upsertPlayersByName(matchId, players) {
  const { data: existing, error } = await supabase.from('match_players').select('id, guest_name').eq('match_id', matchId)
  if (error) return { error }
  const byName = new Map((existing || []).map(r => [r.guest_name, r.id]))
  for (const mp of players || []) {
    const id = byName.get(mp.guest_name)
    const res = id
      ? await supabase.from('match_players').update(mp).eq('id', id)
      : await supabase.from('match_players').insert({ match_id: matchId, ...mp })
    if (res.error) return { error: res.error }
  }
  return { error: null }
}

// Garda unha partida rematada no servidor.
// - `matchId`: partida retomada (ou xa creada nun intento anterior) → péchase e actualízanse os xogadores
// - se non, insírese `row` (co seu id) e os xogadores
// Se a base non tivese `photo_url` ou `expansion_ids` (columnas opcionais), repite sen elas
// (`photoLost`, `expansionsLost`).
// Os xogadores lígaos ás contas polo nome (`linkPlayersToAccounts`, 53.1).
// Devolve { id, error, playersPending } — `playersPending`: a partida xa existe pero faltan os xogadores.
const OPTIONAL_COLS = ['photo_url', 'expansion_ids']
export async function saveFinishedMatch(userId, entry) {
  const res = await saveFinishedMatchRaw(userId, entry)
  // 54.1: aviso na campá ás contas ligadas (non se espera por el)
  if (res.id && !res.error && res.linkedIds?.length) {
    try { queueMatchNotify(userId, res.id, res.linkedIds, entry.row?.game_name) } catch { /* nada */ }
  }
  return res
}

async function saveFinishedMatchRaw(userId, { row, players: rawPlayers, matchId }) {
  // 53.1: os nomes da miña xente (e o meu) gárdanse tamén coa súa conta
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false
  const players = offline ? rawPlayers : await linkPlayersToAccounts(userId, rawPlayers)
  const linkedIds = (players || []).map(p => p.user_id).filter(id => id && id !== userId)
  const withoutOptional = r => { const rest = { ...r }; for (const c of OPTIONAL_COLS) delete rest[c]; return rest }
  const optional = Object.fromEntries(OPTIONAL_COLS.filter(c => row[c] != null && !(Array.isArray(row[c]) && !row[c].length)).map(c => [c, row[c]]))
  const hasOptional = Object.keys(optional).length > 0
  let lost = false
  const flags = () => ({ linkedIds, photoLost: lost && !!optional.photo_url, expansionsLost: lost && !!optional.expansion_ids })
  if (matchId) {
    const closing = withoutOptional({ ...row })
    delete closing.id
    delete closing.game_id
    delete closing.game_name
    delete closing.started_at
    let { error } = await supabase.from('matches').update({ ...closing, ...optional }).eq('id', matchId)
    if (error && hasOptional && !isNetworkError(error)) {
      ;({ error } = await supabase.from('matches').update(closing).eq('id', matchId))
      if (!error) lost = true
    }
    if (error) return { id: matchId, error }
    const res = await upsertPlayersByName(matchId, players)
    return { id: matchId, error: res.error, playersPending: !!res.error, ...flags() }
  }

  const base = { ...withoutOptional(row), ...optional, created_by: userId }
  let { data, error } = await supabase.from('matches').insert(base).select('id').single()
  if (error && hasOptional && !isNetworkError(error) && error.code !== '23505') {
    ;({ data, error } = await supabase.from('matches').insert(withoutOptional(base)).select('id').single())
    if (!error) lost = true
  }
  // Xa estaba (un intento anterior chegou ao servidor): só faltan os xogadores
  if (error?.code === '23505' && row.id) {
    const res = await upsertPlayersByName(row.id, players)
    return { id: row.id, error: res.error, playersPending: !!res.error, ...flags() }
  }
  if (error) return { id: null, error }
  const id = data?.id || row.id
  if (players?.length) {
    const { error: pErr } = await supabase.from('match_players').insert(players.map(p => ({ match_id: id, ...p })))
    if (pErr) return { id, error: pErr, playersPending: true, ...flags() }
  }
  return { id, error: null, ...flags() }
}

// Sobe as partidas pendentes deste usuario. Para no primeiro erro de rede.
let flushing = null
export function flushPendingMatches(userId) {
  if (!userId) return Promise.resolve({ saved: [], failed: 0 })
  if (flushing) return flushing
  flushing = (async () => {
    const saved = []
    let failed = 0
    for (const entry of getPendingMatches(userId)) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) break
      let res
      try { res = await saveFinishedMatch(userId, entry) }
      catch (e) { res = { error: e } }
      if (!res.error) {
        discardPendingMatch(entry.localId)
        await bumpTimesPlayed(userId, entry.gameId).catch(() => false)
        saved.push({ localId: entry.localId, id: res.id, gameName: entry.row?.game_name || null })
        continue
      }
      // A partida creouse pero faltan os xogadores: o seguinte intento só os completa
      if (res.playersPending && res.id) updateEntry(entry.localId, { matchId: res.id })
      if (isNetworkError(res.error)) break
      failed++
      updateEntry(entry.localId, { tries: (entry.tries || 0) + 1, lastError: String(res.error?.message || res.error).slice(0, 200) })
    }
    return { saved, failed }
  })()
  flushing.finally(() => { flushing = null })
  return flushing
}

// Lista de pendentes do usuario, ao día (este separador e outros)
export function usePendingMatches(userId) {
  const [list, setList] = useState(() => getPendingMatches(userId))
  useEffect(() => {
    const update = () => setList(getPendingMatches(userId))
    update()
    const onStorage = e => { if (!e.key || e.key === KEY) update() }
    window.addEventListener(PENDING_EVENT, update)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(PENDING_EVENT, update)
      window.removeEventListener('storage', onStorage)
    }
  }, [userId])
  return list
}
