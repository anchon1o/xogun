import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Minus, X, Trophy, Swords, ChevronLeft, ChevronRight, Trash2, Gamepad2, Users, Crown, RotateCcw } from 'lucide-react'
import { useTournaments } from '../../hooks/useTournaments'
import { useGames, normalizeText } from '../../hooks/useGames'
import SearchInput from '../shared/SearchInput'
import { useGameSession } from '../../contexts/GameSessionContext'
import { useToast } from '../../contexts/ToastContext'
import { confirmDialog } from '../shared/ConfirmHost'
import { leagueStandings, tablesStandings, tableSizes, tablePoints, tableLabel, roundLabel, canEdit, isPlayable } from '../../lib/tournament'
import { scrollBehavior } from '../../lib/motion'
import { tx, locale } from '../../i18n'
import useEscapeKey from '../../hooks/useEscapeKey'

// Torneos sinxelos (Plan 6.2): todos contra todos ou eliminatoria, 1 contra 1.
// Plan 7.3: por mesas (3+ xogadores por partida, varias roldas, puntos por posto).
// Cada emparellamento pódese xogar no Marcador (o resultado anótase só ao «Rematar partida»)
// ou anotar a man tocando o nome de quen gañou.

const MAX_PLAYERS = 16
const formatLabel = f => (f === 'league' ? tx("Todos contra todos") : f === 'tables' ? tx("Por mesas") : tx("Eliminatoria"))
const ordinal = n => tx("{0}º", n)

function Stepper({ label, value, min, max, onChange }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-sm">{label}</span>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={tx("Menos")}
          className="w-9 h-9 flex items-center justify-center rounded-lg border border-xogun-border disabled:opacity-40"><Minus size={14} /></button>
        <span className="w-8 text-center font-display font-bold" aria-live="polite">{value}</span>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={tx("Máis")}
          className="w-9 h-9 flex items-center justify-center rounded-lg border border-xogun-border disabled:opacity-40"><Plus size={14} /></button>
      </div>
    </div>
  )
}

function NewTournamentModal({ suggestions, groups, onClose, onCreate }) {
  const [name, setName] = useState('')
  const [format, setFormat] = useState('league')
  const [players, setPlayers] = useState([])
  const [draft, setDraft] = useState('')
  const [groupId, setGroupId] = useState('')
  const [search, setSearch] = useState('')
  const [game, setGame] = useState(null)
  const [saving, setSaving] = useState(false)
  const [tableSize, setTableSize] = useState(4)
  const [roundsCount, setRoundsCount] = useState(3)
  useEscapeKey(() => { if (!saving) onClose() })
  // Catálogo cargado unha vez e filtrado aquí, sen acentos («avalon» atopa «Ávalon»)
  const { games, loading: gamesLoading } = useGames()

  const group = groups.find(g => g.id === groupId)
  const has = n => players.some(p => p.toLowerCase() === n.toLowerCase())
  const pool = useMemo(() => {
    const names = [...(group?.members || []).map(m => m.display_name).filter(Boolean), ...suggestions]
    const seen = new Set()
    return names.filter(n => { const k = n.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true })
  }, [group, suggestions])
  const searchResults = useMemo(() => {
    const q = normalizeText(search)
    if (!q) return []
    return games.filter(g => normalizeText(g.name).includes(q)).slice(0, 6)
  }, [games, search])

  function add(n) {
    const v = (n || '').trim().slice(0, 40)
    if (!v || has(v) || players.length >= MAX_PLAYERS) return
    setPlayers(p => [...p, v])
  }

  const minOk = players.length >= 3
  const matchesCount = format === 'league'
    ? (players.length * (players.length - 1)) / 2
    : Math.max(players.length - 1, 0)
  const sizes = format === 'tables' && players.length ? tableSizes(players.length, tableSize) : []

  async function submit() {
    if (!minOk) return
    setSaving(true)
    const finalName = name.trim() || (game ? tx("Torneo de {0}", game.name) : tx("Torneo"))
    await onCreate({ name: finalName, format, players, game, groupId, tableSize, roundsCount })
    setSaving(false)
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal max-w-md" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="font-display text-sm text-xogun-accent">{tx("Novo torneo")}</h3>
          <button onClick={onClose} aria-label={tx("Pechar")}><X size={18} className="text-xogun-muted" /></button>
        </div>
        <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
          <div>
            <label className="label" htmlFor="t-name">{tx("Nome")}</label>
            <input id="t-name" className="input" maxLength={80} value={name} onChange={e => setName(e.target.value)}
              placeholder={game ? tx("Torneo de {0}", game.name) : tx("Torneo")} />
          </div>

          <div>
            <p className="label">{tx("Formato")}</p>
            <div className="grid grid-cols-2 gap-2">
              {[['league', tx("Todos contra todos"), tx("Cada persoa xoga contra todas. Vitoria 3 puntos, empate 1.")],
                ['knockout', tx("Eliminatoria"), tx("Quen perde queda fóra. Se non dá a parella, alguén pasa directo.")],
                ['tables', tx("Por mesas"), tx("Partidas de 3 ou máis. En cada rolda a app reparte as mesas; 1º 3 puntos, 2º 2, 3º 1.")]].map(([id, label, hint]) => (
                <button key={id} type="button" onClick={() => setFormat(id)} aria-pressed={format === id}
                  className={`${id === 'tables' ? 'col-span-2 ' : ''}text-left p-2.5 rounded-lg border text-sm ${format === id ? 'border-xogun-accent bg-xogun-accent/10 text-xogun-accent' : 'border-xogun-border text-xogun-text'}`}>
                  <span className="block font-medium">{label}</span>
                  <span className="block text-[11px] text-xogun-muted mt-0.5 leading-snug">{hint}</span>
                </button>
              ))}
            </div>
            {format === 'tables' && (
              <div className="mt-3 space-y-2 border border-xogun-border rounded-lg p-3">
                <Stepper label={tx("Xogadores por mesa")} value={tableSize} min={3} max={6} onChange={setTableSize} />
                <Stepper label={tx("Roldas")} value={roundsCount} min={1} max={6} onChange={setRoundsCount} />
                <p className="text-[11px] text-xogun-muted">{tx("Ninguén descansa: as mesas axústanse ao número de xogadores e a app intenta non repetir compañeiros.")}</p>
              </div>
            )}
          </div>

          <div>
            <label className="label">{tx("Xogo (opcional)")}</label>
            {game ? (
              <div className="flex items-center gap-2 card py-2">
                <span className="text-sm flex-1 truncate">{game.name}</span>
                <button onClick={() => setGame(null)} aria-label={tx("Quitar xogo")} className="text-xogun-muted hover:text-xogun-red p-2 -m-1"><X size={14} /></button>
              </div>
            ) : (
              <>
                <SearchInput placeholder={tx("Buscar xogo...")} value={search} onChange={setSearch} />
                {search && (
                  <div className="mt-1 space-y-1 max-h-40 overflow-y-auto">
                    {searchResults.map(g => (
                      <button key={g.id} onClick={() => { setGame(g); setSearch('') }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-xogun-card text-sm text-left">
                        {g.images?.[0] ? <img loading="lazy" src={g.images[0]} alt="" className="w-6 h-6 rounded object-cover" /> : <span>🎲</span>}
                        {g.name}
                      </button>
                    ))}
                    {searchResults.length === 0 && <p className="text-xogun-muted text-xs py-2 px-1" role="status">{gamesLoading ? tx("Cargando...") : tx("Sen resultados")}</p>}
                  </div>
                )}
              </>
            )}
          </div>

          {groups.length > 0 && (
            <div>
              <label className="label" htmlFor="t-group">{tx("Compartir co grupo")}</label>
              <select id="t-group" className="input" value={groupId} onChange={e => setGroupId(e.target.value)}>
                <option value="">{tx("Só eu")}</option>
                {groups.map(g => <option key={g.id} value={g.id}>{g.emoji ? `${g.emoji} ` : ''}{g.name}</option>)}
              </select>
              <p className="text-[11px] text-xogun-muted mt-1">{tx("Os membros do grupo poden velo e anotar resultados.")}</p>
            </div>
          )}

          <div>
            <p className="label">{tx("Xogadores")} <span className="text-xogun-muted font-normal">· {players.length}/{MAX_PLAYERS}</span></p>
            {players.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {players.map(p => (
                  <span key={p} className="text-xs pl-2.5 pr-1 py-1 rounded-full border border-xogun-accent/40 bg-xogun-accent/10 flex items-center gap-1">
                    {p}
                    <button onClick={() => setPlayers(list => list.filter(x => x !== p))} aria-label={tx("Quitar {0}", p)}
                      className="w-6 h-6 flex items-center justify-center text-xogun-muted hover:text-xogun-red"><X size={12} /></button>
                  </span>
                ))}
              </div>
            )}
            <form className="flex gap-2" onSubmit={e => { e.preventDefault(); add(draft); setDraft('') }}>
              <input className="input flex-1" value={draft} onChange={e => setDraft(e.target.value)} placeholder={tx("Nome e Intro")} maxLength={40} />
              <button type="submit" className="btn-secondary px-3" aria-label={tx("Engadir xogador")}><Plus size={16} /></button>
            </form>
            {pool.filter(n => !has(n)).length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {pool.filter(n => !has(n)).slice(0, 14).map(n => (
                  <button key={n} onClick={() => add(n)} className="text-xs px-2.5 py-1.5 rounded-full border border-xogun-border text-xogun-muted hover:text-xogun-text hover:border-xogun-accent/50">
                    + {n}
                  </button>
                ))}
              </div>
            )}
          </div>

          <p className="text-xs text-xogun-muted">
            {!minOk ? tx("Fan falta polo menos 3 xogadores.")
              : format === 'tables' ? tx("{0} roldas · mesas de {1}", roundsCount, sizes.join(' + '))
              : tx("{0} partidas de 2 xogadores", matchesCount)}
          </p>
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="btn-secondary">{tx("Cancelar")}</button>
          <button onClick={submit} disabled={!minOk || saving} className="btn-primary disabled:opacity-50 flex items-center gap-1.5">
            <Swords size={14} /> {saving ? tx("Creando...") : tx("Crear torneo")}
          </button>
        </div>
      </div>
    </div>
  )
}

function PairingRow({ t, pairing, editable, onResult, onPlay }) {
  const p = pairing
  if (p.b === null) {
    return (
      <li className="py-2 text-xs text-xogun-muted flex items-center gap-2">
        <span className="text-xogun-text">{p.a}</span>
        {t.format === 'knockout' ? tx("pasa directo") : tx("descansa nesta rolda")}
      </li>
    )
  }
  const side = s => {
    const name = s === 'a' ? p.a : p.b
    const won = p.winner === s
    const lost = p.winner && p.winner !== s && p.winner !== 'draw'
    return (
      <button disabled={!editable} onClick={() => onResult(p.id, won ? null : s)}
        aria-pressed={won} aria-label={won ? tx("{0} gañou (toca para borrar)", name) : tx("Gañou {0}", name)}
        className={`flex-1 min-w-0 min-h-[44px] px-2 rounded-lg border text-sm truncate transition-colors ${won ? 'border-xogun-accent/60 bg-xogun-accent/15 text-xogun-accent font-medium' : lost ? 'border-xogun-border text-xogun-muted line-through decoration-xogun-muted/50' : 'border-xogun-border text-xogun-text'} ${editable ? 'hover:border-xogun-accent/50' : 'cursor-default'}`}>
        {won && '🏆 '}{name}
      </button>
    )
  }
  return (
    <li className="py-2">
      <div className="flex items-center gap-1.5">
        {side('a')}
        <span className="text-[11px] text-xogun-muted flex-shrink-0 w-6 text-center">vs</span>
        {side('b')}
        {editable && !p.winner && (
          <button onClick={() => onPlay(p)} aria-label={tx("Xogar no Marcador: {0} contra {1}", p.a, p.b)}
            className="w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-lg border border-xogun-border text-xogun-accent hover:border-xogun-accent/50">
            <Gamepad2 size={16} />
          </button>
        )}
      </div>
      {editable && t.format === 'league' && (
        <button onClick={() => onResult(p.id, p.winner === 'draw' ? null : 'draw')}
          className={`mt-1 text-[11px] min-h-[28px] px-2 rounded ${p.winner === 'draw' ? 'text-xogun-accent' : 'text-xogun-muted hover:text-xogun-text'}`}>
          {p.winner === 'draw' ? tx("✓ Empate (toca para borrar)") : tx("Empate")}
        </button>
      )}
    </li>
  )
}

// Unha mesa (7.3): tocar os nomes na orde en que quedaron (1º, 2º…). O último pónse só.
function TableRow({ pairing, index, editable, onResult, onPlay }) {
  const p = pairing
  const [order, setOrder] = useState([])
  const placed = p.places
  const n = p.table.length

  function tap(name) {
    if (!editable || placed || order.includes(name)) return
    const next = [...order, name]
    if (next.length >= n - 1) {
      const last = p.table.find(x => !next.includes(x))
      const full = last ? [...next, last] : next
      onResult(p.id, Object.fromEntries(full.map((x, i) => [x, i + 1])))
      setOrder([])
    } else setOrder(next)
  }

  const sorted = placed ? [...p.table].sort((x, y) => (placed[x] || 99) - (placed[y] || 99)) : p.table
  return (
    <li className="py-2.5">
      <div className="flex items-center gap-2 mb-1.5">
        <span className="text-xs text-xogun-muted flex-1">{tableLabel(index, tx)} · {tx("{0} xogadores", n)}</span>
        {editable && placed && (
          <button onClick={() => onResult(p.id, null)} className="text-[11px] text-xogun-muted hover:text-xogun-text min-h-[28px] px-1 flex items-center gap-1">
            <RotateCcw size={11} /> {tx("Borrar resultado")}
          </button>
        )}
        {editable && !placed && order.length > 0 && (
          <button onClick={() => setOrder([])} className="text-[11px] text-xogun-muted hover:text-xogun-text min-h-[28px] px-1">{tx("Desfacer")}</button>
        )}
      </div>
      <div className="flex items-start gap-1.5">
        <div className="flex flex-wrap gap-1.5 flex-1 min-w-0">
          {sorted.map(name => {
            const place = placed ? placed[name] : (order.indexOf(name) + 1 || null)
            const first = place === 1
            return (
              <button key={name} disabled={!editable || !!placed} onClick={() => tap(name)}
                aria-label={place ? tx("{0}: {1} posto", name, ordinal(place)) : tx("{0} quedou no posto {1}", name, ordinal(order.length + 1))}
                className={`min-h-[40px] px-2.5 rounded-lg border text-sm max-w-full truncate flex items-center gap-1.5 ${first ? 'border-xogun-accent/60 bg-xogun-accent/15 text-xogun-accent font-medium' : place ? 'border-xogun-accent/30 text-xogun-text' : 'border-xogun-border text-xogun-text'} ${editable && !placed ? 'hover:border-xogun-accent/50' : 'cursor-default'}`}>
                {place && <span className="text-[11px] font-display">{first ? '🏆' : ordinal(place)}</span>}
                <span className="truncate">{name}</span>
                {placed && <span className="text-[10px] text-xogun-muted">+{tablePoints(place)}</span>}
              </button>
            )
          })}
        </div>
        {editable && !placed && (
          <button onClick={() => onPlay(p)} aria-label={tx("Xogar no Marcador: {0}", p.table.join(', '))}
            className="w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-lg border border-xogun-border text-xogun-accent hover:border-xogun-accent/50">
            <Gamepad2 size={16} />
          </button>
        )}
      </div>
      {editable && !placed && order.length > 0 && (
        <p className="text-[11px] text-xogun-muted mt-1">{tx("Toca quen quedou {0}", ordinal(order.length + 1))}</p>
      )}
    </li>
  )
}

function TournamentDetail({ t, userId, groups, onBack, onResult, onDelete }) {
  const navigate = useNavigate()
  const session = useGameSession()
  const toast = useToast()
  const group = groups.find(g => g.id === t.group_id)
  const tables = t.format === 'tables'
  const standings = t.format === 'league' ? leagueStandings(t) : null
  const tableStandings = tables ? tablesStandings(t) : null
  const doneCount = t.rounds.flat().filter(p => isPlayable(p) && (p.places || p.winner)).length
  const totalCount = t.format === 'knockout' ? Math.max(t.players.length - 1, 0) : t.rounds.flat().filter(isPlayable).length

  async function play(p) {
    if (session?.hasActiveSession && !(await confirmDialog(tx("Hai unha sesión aberta en Ferramentas. Empezar esta partida do torneo no seu lugar?"), { confirmLabel: tx("Empezar") }))) return
    const game = t.game_id ? { id: t.game_id, name: t.game_name } : null
    const link = p.table
      ? { id: t.id, name: t.name, pairingId: p.id, players: p.table }
      : { id: t.id, name: t.name, pairingId: p.id, a: p.a, b: p.b }
    const sid = session.startSession(game, p.table || [p.a, p.b], null, { tournament: link })
    try { localStorage.setItem('xogun.tools.active', JSON.stringify({ sid, ids: ['scoreboard'] })) } catch { /* sen almacenamento */ }
    toast.info(tx("Ao «Rematar partida» no Marcador anótase o resultado no torneo"))
    navigate('/ferramentas')
  }

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="btn-ghost text-xs flex items-center gap-1 -ml-2 min-h-[36px]">
        <ChevronLeft size={14} /> {tx("Torneos")}
      </button>

      <div className="card">
        <div className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-lg text-xogun-accent leading-tight">{t.name}</h2>
            <p className="text-xs text-xogun-muted mt-1 flex flex-wrap gap-x-3 gap-y-1">
              <span>{formatLabel(t.format)}</span>
              {t.game_name && <span>{t.game_name}</span>}
              <span className="flex items-center gap-1"><Users size={11} />{t.players.length}</span>
              {group && <span>{group.emoji} {group.name}</span>}
            </p>
          </div>
          {t.created_by === userId && (
            <button onClick={() => onDelete(t)} aria-label={tx("Eliminar torneo")}
              className="w-9 h-9 -mr-2 -mt-1 flex items-center justify-center rounded-lg text-xogun-muted hover:text-xogun-red">
              <Trash2 size={15} />
            </button>
          )}
        </div>
        <div className="mt-3 h-1.5 rounded-full bg-xogun-border overflow-hidden" aria-hidden="true">
          <div className="h-full bg-xogun-accent transition-all" style={{ width: `${totalCount ? (doneCount / totalCount) * 100 : 0}%` }} />
        </div>
        <p className="text-[11px] text-xogun-muted mt-1">{tx("{0} de {1} partidas xogadas", doneCount, totalCount)}</p>
      </div>

      {t.status === 'finished' && t.champion && (
        <div className="card border-xogun-accent/50 bg-xogun-accent/10 text-center py-5">
          <Crown size={28} className="text-xogun-accent mx-auto mb-1" />
          <p className="text-xs text-xogun-muted">{tx("Campión do torneo")}</p>
          <p className="font-display text-xl text-xogun-accent mt-0.5">{t.champion}</p>
        </div>
      )}

      {standings && (
        <div className="card p-0 overflow-hidden">
          <p className="text-sm font-medium flex items-center gap-1.5 px-4 pt-3 pb-2"><Trophy size={14} className="text-xogun-accent" />{tx("Clasificación")}</p>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] text-xogun-muted border-y border-xogun-border">
                <th scope="col" className="text-left font-normal py-1.5 pl-4 w-8">#</th>
                <th scope="col" className="text-left font-normal py-1.5">{tx("Persoa")}</th>
                <th scope="col" className="text-right font-normal py-1.5 px-1.5" title={tx("Partidas")}>{tx("Part.")}</th>
                <th scope="col" className="text-right font-normal py-1.5 px-1.5" title={tx("Vitorias")}>{tx("V")}</th>
                <th scope="col" className="text-right font-normal py-1.5 px-1.5" title={tx("Empates")}>{tx("E")}</th>
                <th scope="col" className="text-right font-normal py-1.5 px-1.5" title={tx("Derrotas")}>{tx("D")}</th>
                <th scope="col" className="text-right font-normal py-1.5 pr-4" title={tx("Puntos")}>{tx("Pt.")}</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((r, i) => (
                <tr key={r.name} className={`border-b border-xogun-border/50 last:border-0 ${i === 0 && r.points > 0 ? 'bg-xogun-accent/10' : ''}`}>
                  <td className="py-2 pl-4 text-xogun-muted">{i + 1}</td>
                  <td className={`py-2 truncate max-w-[8rem] ${i === 0 && r.points > 0 ? 'text-xogun-accent font-medium' : ''}`}>{r.name}</td>
                  <td className="py-2 px-1.5 text-right text-xogun-muted">{r.played}</td>
                  <td className="py-2 px-1.5 text-right">{r.wins}</td>
                  <td className="py-2 px-1.5 text-right text-xogun-muted">{r.draws}</td>
                  <td className="py-2 px-1.5 text-right text-xogun-muted">{r.losses}</td>
                  <td className="py-2 pr-4 text-right font-display font-bold">{r.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tableStandings && (
        <div className="card p-0 overflow-hidden">
          <p className="text-sm font-medium flex items-center gap-1.5 px-4 pt-3 pb-2"><Trophy size={14} className="text-xogun-accent" />{tx("Clasificación")}</p>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] text-xogun-muted border-y border-xogun-border">
                <th scope="col" className="text-left font-normal py-1.5 pl-4 w-8">#</th>
                <th scope="col" className="text-left font-normal py-1.5">{tx("Persoa")}</th>
                <th scope="col" className="text-right font-normal py-1.5 px-1.5" title={tx("Partidas")}>{tx("Part.")}</th>
                <th scope="col" className="text-right font-normal py-1.5 px-1.5" title={tx("Vitorias")}>{tx("V")}</th>
                <th scope="col" className="text-right font-normal py-1.5 pr-4" title={tx("Puntos")}>{tx("Pt.")}</th>
              </tr>
            </thead>
            <tbody>
              {tableStandings.map((r, i) => (
                <tr key={r.name} className={`border-b border-xogun-border/50 last:border-0 ${i === 0 && r.points > 0 ? 'bg-xogun-accent/10' : ''}`}>
                  <td className="py-2 pl-4 text-xogun-muted">{i + 1}</td>
                  <td className={`py-2 truncate max-w-[10rem] ${i === 0 && r.points > 0 ? 'text-xogun-accent font-medium' : ''}`}>{r.name}</td>
                  <td className="py-2 px-1.5 text-right text-xogun-muted">{r.played}</td>
                  <td className="py-2 px-1.5 text-right">{r.wins}</td>
                  <td className="py-2 pr-4 text-right font-display font-bold">{r.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[11px] text-xogun-muted px-4 py-2 border-t border-xogun-border">{tx("Puntos por mesa: 1º 3, 2º 2, 3º 1. Empate: máis vitorias.")}</p>
        </div>
      )}

      {t.rounds.map((round, ri) => {
        const editable = canEdit(t, ri)
        return (
          <div key={ri} className="card">
            <p className="text-sm font-medium mb-1">{roundLabel(t, ri, tx)}</p>
            <ul className="divide-y divide-xogun-border/50">
              {round.map((p, pi) => p.table ? (
                <TableRow key={p.id} pairing={p} index={pi} editable={editable}
                  onResult={(id, places) => onResult(t, id, places)} onPlay={play} />
              ) : (
                <PairingRow key={p.id} t={t} pairing={p} editable={editable}
                  onResult={(id, w) => onResult(t, id, w)} onPlay={play} />
              ))}
            </ul>
          </div>
        )
      })}
      {t.status !== 'finished' && (
        <p className="text-[11px] text-xogun-muted">
          {tables
            ? tx("En cada mesa toca os nomes na orde en que quedaron (primeiro quen gañou) ou o mando para xogala no Marcador.")
            : t.format === 'league'
            ? tx("Toca o nome de quen gañou ou o mando para xogala no Marcador.")
            : tx("Toca o nome de quen gañou ou o mando para xogala no Marcador. Cando remata unha rolda créase a seguinte.")}
        </p>
      )}
    </div>
  )
}

export default function Tournaments({ userId, groups, suggestions, initialId }) {
  const toast = useToast()
  const { tournaments, loading, isLocal, createTournament, updateResult, deleteTournament } = useTournaments(userId)
  const [openId, setOpenId] = useState(initialId || null)
  const [showNew, setShowNew] = useState(false)
  useEffect(() => { if (initialId) setOpenId(initialId) }, [initialId])

  const open = tournaments.find(t => t.id === openId)

  async function handleCreate(data) {
    const { data: t, error } = await createTournament(data)
    if (error) { toast.error(tx("Non se puido crear o torneo")); return }
    setShowNew(false)
    setOpenId(t.id)
    window.scrollTo({ top: 0, behavior: scrollBehavior() })
  }

  async function handleResult(t, pairingId, winner) {
    const { data, error } = await updateResult(t, pairingId, winner)
    if (error) { toast.error(tx("Non se puido gardar o resultado")); return }
    if (data.status === 'finished' && t.status !== 'finished' && data.champion) toast.success(tx("🏆 {0} gaña o torneo!", data.champion))
  }

  async function handleDelete(t) {
    if (!(await confirmDialog(tx("Eliminar o torneo «{0}»? As partidas xa gardadas en Partidas non se borran.", t.name), { confirmLabel: tx("Eliminar"), danger: true }))) return
    const { error } = await deleteTournament(t.id)
    if (error) { toast.error(tx("Non se puido eliminar")); return }
    setOpenId(null)
  }

  if (loading) return <div className="text-center text-xogun-muted py-20">{tx("Cargando torneos...")}</div>

  if (open) {
    return <TournamentDetail t={open} userId={userId} groups={groups} onBack={() => setOpenId(null)}
      onResult={handleResult} onDelete={handleDelete} />
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-xogun-muted">{tx("1 contra 1 ou por mesas: a app fai os emparellamentos.")}</p>
        <button onClick={() => setShowNew(true)} className="btn-primary text-xs flex items-center gap-1.5 flex-shrink-0">
          <Plus size={13} /> {tx("Novo torneo")}
        </button>
      </div>
      {isLocal && (
        <p className="text-[11px] text-xogun-muted border border-xogun-border rounded-lg px-3 py-2">
          {tx("Os torneos gárdanse só neste dispositivo ata que se active a táboa de torneos.")}
        </p>
      )}

      {tournaments.length === 0 ? (
        <div className="text-center py-12">
          <Swords size={32} className="text-xogun-muted mx-auto mb-2" />
          <p className="text-xogun-muted text-sm mb-3">{tx("Aínda non hai torneos.")}</p>
          <button onClick={() => setShowNew(true)} className="btn-primary">{tx("Crear o primeiro")}</button>
        </div>
      ) : (
        <ul className="space-y-2">
          {tournaments.map(t => {
            const g = groups.find(x => x.id === t.group_id)
            const pending = (t.rounds || []).flat().filter(p => isPlayable(p) && !(p.places || p.winner)).length
            return (
              <li key={t.id}>
                <button onClick={() => { setOpenId(t.id); window.scrollTo({ top: 0 }) }}
                  className="card w-full text-left flex items-center gap-3 hover:border-xogun-accent/40 min-h-[64px]">
                  <span className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${t.status === 'finished' ? 'bg-xogun-accent/15 text-xogun-accent' : 'bg-xogun-surface text-xogun-muted'}`}>
                    {t.status === 'finished' ? <Crown size={18} /> : <Swords size={18} />}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-medium truncate">{t.name}</span>
                    <span className="block text-[11px] text-xogun-muted truncate">
                      {formatLabel(t.format)}
                      {' · '}{tx("{0} xogadores", t.players.length)}
                      {g ? ` · ${g.emoji || ''} ${g.name}` : ''}
                      {t.created_at ? ` · ${new Date(t.created_at).toLocaleDateString(locale)}` : ''}
                    </span>
                    <span className="block text-xs mt-0.5">
                      {t.status === 'finished'
                        ? <span className="text-xogun-accent">🏆 {t.champion || '—'}</span>
                        : <span className="text-xogun-muted">{tx("Faltan {0} partidas", pending)}</span>}
                    </span>
                  </span>
                  <ChevronRight size={16} className="text-xogun-muted flex-shrink-0" />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {showNew && <NewTournamentModal suggestions={suggestions} groups={groups} onClose={() => setShowNew(false)} onCreate={handleCreate} />}
    </div>
  )
}
