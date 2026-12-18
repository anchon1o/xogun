import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Plus, Copy, Share2, LogIn, Play, Trophy, GripVertical } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useTop10Game, createTop10Game } from '../hooks/useTop10Game'
import { confirmDialog } from '../components/shared/ConfirmHost'
import { tx } from '../i18n'
import { shareOrCopy, copyText } from '../lib/share'

const LAST_CODE_KEY = 'xogun-last-top10-code'
function saveLastCode(code) { try { localStorage.setItem(LAST_CODE_KEY, code) } catch {} }
function loadLastCode() { try { return localStorage.getItem(LAST_CODE_KEY) } catch { return null } }

function EntryScreen() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [joinCode, setJoinCode] = useState('')
  const [creating, setCreating] = useState(false)
  const lastCode = loadLastCode()

  function handleJoin() {
    if (joinCode.trim().length < 4) return
    navigate(`/top10/${joinCode.trim().toUpperCase()}`)
  }

  async function handleCreate() {
    if (!user) return
    setCreating(true)
    const { data, error } = await createTop10Game(user.id)
    setCreating(false)
    if (error || !data) return
    navigate(`/top10/${data.code}`)
  }

  return (
    <div className="max-w-sm mx-auto py-10 text-center space-y-6">
      <div>
        <span className="text-4xl">🔟</span>
        <h1 className="font-display text-2xl text-xogun-accent mt-2">{tx("Top 10")}</h1>
        <p className="text-xogun-muted text-sm mt-1">
          {tx("Dise unha categoría, todos escriben unha resposta en segredo, e o xuíz da rolda ordénaas de mellor a peor. O xuíz vai rotando entre todos.")}
        </p>
      </div>

      {lastCode && (
        <button onClick={() => navigate(`/top10/${lastCode}`)}
          className="w-full card flex items-center justify-between hover:border-xogun-accent/50 transition-colors">
          <span className="text-sm text-xogun-muted">{tx("Última sala")}</span>
          <span className="font-display text-lg tracking-widest text-xogun-accent">{lastCode}</span>
        </button>
      )}

      {user && (
        <button onClick={handleCreate} disabled={creating}
          className="btn-primary w-full flex items-center justify-center gap-2 py-3 disabled:opacity-50">
          <Plus size={16} /> {creating ? tx("Creando...") : tx("Crear nova partida")}
        </button>
      )}

      <div className="flex items-center gap-2">
        <div className="flex-1 h-px bg-xogun-border" />
        <span className="text-xogun-muted text-xs">ou</span>
        <div className="flex-1 h-px bg-xogun-border" />
      </div>

      <div className="space-y-2">
        <input className="input text-center tracking-widest font-display text-lg uppercase"
          placeholder={tx("CÓDIGO")} maxLength={8}
          value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())}
          onKeyDown={e => e.key === 'Enter' && handleJoin()} />
        <button onClick={handleJoin} disabled={joinCode.trim().length < 4}
          className="btn-secondary w-full flex items-center justify-center gap-2 disabled:opacity-50">
          <LogIn size={15} /> {tx("Unirse cunha sala")}
        </button>
      </div>
    </div>
  )
}

function Leaderboard({ leaderboard, judgeId, userId }) {
  return (
    <div className="space-y-1.5">
      {leaderboard.map((p, i) => (
        <div key={p.id} className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-2 text-xogun-text">
            <span className="text-xogun-muted text-xs w-4">{i + 1}.</span>
            {p.profiles?.display_name || tx("Xogador")}
            {p.user_id === userId && <span className="text-xogun-muted text-xs">{tx("(ti)")}</span>}
            {p.user_id === judgeId && <span className="text-xs">🔨</span>}
          </span>
          <span className="text-xogun-accent font-display text-base">{p.score}</span>
        </div>
      ))}
    </div>
  )
}

function RoomScreen({ code }) {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const t = useTop10Game(code, user?.id)
  const [copied, setCopied] = useState(false)

  useEffect(() => { saveLastCode(code.toUpperCase()) }, [code])

  if (t.loading) return <p className="text-xogun-muted text-sm text-center py-16">{tx("Cargando sala...")}</p>

  if (t.notFound) {
    return (
      <div className="text-center py-16 space-y-3">
        <p className="text-xogun-muted text-sm">
          {tx("Non se atopou ningunha sala co código")} <strong>{code}</strong>.
        </p>
        <button onClick={() => navigate('/top10')} className="btn-primary">{tx("Volver")}</button>
      </div>
    )
  }

  const { game, players, isHost, isJudge, myAnswer, roundAnswers, answeredCount, nonJudgePlayers, allSubmitted, rankOrder, leaderboard } = t

  async function copyCode() {
    if (!(await copyText(code))) { toast.error(tx("Non se puido copiar")); return }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function shareLink() {
    const url = `${window.location.origin}/top10/${code}`
    const r = await shareOrCopy(url)
    if (r === 'copied') toast.success(tx("Enlace copiado — compárteo cos xogadores"))
    else if (r === 'failed') toast.error(tx("Non se puido copiar"))
  }

  async function handleStart() {
    const { error } = await t.startGame()
    if (error) toast.error(error.message || tx("Non se puido iniciar"))
  }

  async function handleSubmit() {
    const { error } = await t.submitAnswer()
    if (error) toast.error(error.message || tx("Non se puido enviar"))
  }

  async function handleClose() {
    const { error } = await t.closeSubmissions()
    if (error) toast.error(tx("Non se puido pechar as respostas"))
  }

  async function handleConfirmRanking() {
    const { error } = await t.confirmRanking()
    if (error) toast.error(error.message || tx("Non se puido confirmar a orde"))
  }

  async function handleNextRound() {
    const { error } = await t.nextRound()
    if (error) toast.error(error.message || tx("Non se puido avanzar"))
  }

  async function handleDelete() {
    if (!(await confirmDialog(tx("Rematar e eliminar esta partida para todos?"), { confirmLabel: tx("Eliminar"), danger: true }))) return
    await t.deleteGame()
    navigate('/top10')
  }

  function resetRanking() {
    // Vai quitando un a un ata baleirar (toggleRank quita se xa está incluído)
    ;[...t.rankOrder].forEach(id => t.toggleRank(id))
  }

  const judgeName = players.find(p => p.user_id === game?.judge_id)?.profiles?.display_name || tx("alguén")
  // Orde estable e barallada das respostas para o xuíz (sen nomes)
  const shuffledForJudge = [...roundAnswers].sort((a, b) => a.id.localeCompare(b.id))

  return (
    <div className="max-w-md mx-auto space-y-5">
      {/* Cabeceira */}
      <div className="text-center space-y-1">
        <h1 className="font-display text-xl text-xogun-text">{tx("Top 10")}</h1>
        {game?.round > 0 && <p className="text-xogun-muted text-xs">{tx("Rolda")} {game.round}</p>}
        <div className="flex items-center justify-center gap-2 mt-2">
          <span className="font-display text-2xl tracking-widest text-xogun-accent">{code}</span>
          <button onClick={copyCode} aria-label={tx("Copiar o código")} className="p-1.5 -m-1 text-xogun-muted hover:text-xogun-accent"><Copy size={15} /></button>
          <button onClick={shareLink} aria-label={tx("Compartir a ligazón")} className="p-1.5 -m-1 text-xogun-muted hover:text-xogun-accent"><Share2 size={15} /></button>
        </div>
        {copied && <p className="text-xogun-accent text-[10px]">{tx("Código copiado")}</p>}
      </div>

      {/* Sala de espera */}
      {game?.status === 'waiting' && (
        <div className="card text-center space-y-3">
          <p className="text-xogun-muted text-sm">
            {players.length === 1 ? tx("1 xogador") : tx("{0} xogadores", players.length)} {tx("na sala.")}
          </p>
          {isHost && (
            <>
              <button onClick={handleStart} disabled={players.length < 3}
                className="btn-primary flex items-center gap-2 mx-auto disabled:opacity-50">
                <Play size={15} /> {tx("Iniciar partida")}
              </button>
              {players.length < 3 && (
                <p className="text-xogun-muted text-xs">{tx("Precísanse polo menos 3 xogadores")}</p>
              )}
            </>
          )}
        </div>
      )}

      {/* Categoría actual */}
      {game?.status !== 'waiting' && game?.prompt && (
        <div className="card text-center space-y-1">
          <p className="text-xogun-muted text-xs">{tx("Categoría")}</p>
          <p className="text-xogun-text font-medium">{tx(game.prompt)}</p>
          <p className="text-xogun-accent text-xs mt-1">{tx("🔨 Xuíz:")} {judgeName}</p>
        </div>
      )}

      {/* Fase: respondendo */}
      {game?.status === 'submitting' && (
        isJudge ? (
          <div className="card text-center space-y-2">
            <p className="text-xogun-text text-sm">{tx("Es o xuíz desta rolda")}</p>
            <p className="text-xogun-muted text-xs">
              {answeredCount}/{nonJudgePlayers.length} responderon
            </p>
            {allSubmitted && (
              <button onClick={handleClose} className="btn-primary w-full mt-2">
                {tx("Pechar respostas e ordear")}
              </button>
            )}
          </div>
        ) : myAnswer ? (
          <div className="card text-center border-green-400/30 bg-green-400/5">
            <p className="text-green-400 text-sm">{tx("✓ Resposta enviada")}</p>
            <p className="text-xogun-muted text-xs mt-1">
              {tx("Agardando ao resto (")}{answeredCount}/{nonJudgePlayers.length})...
            </p>
          </div>
        ) : (
          <div className="card space-y-3">
            <label className="label mb-0">{tx("A túa resposta")}</label>
            <input className="input" placeholder={tx("Escribe a túa resposta...")} value={t.draft}
              onChange={e => t.setDraft(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()} maxLength={140} />
            <button onClick={handleSubmit} disabled={!t.draft.trim()} className="btn-primary w-full disabled:opacity-50">
              {tx("Enviar resposta")}
            </button>
          </div>
        )
      )}

      {/* Fase: xulgando */}
      {game?.status === 'judging' && (
        isJudge ? (
          <div className="card space-y-3">
            <p className="text-xogun-muted text-xs">
              {tx("Toca as respostas en orde, da")} <strong>{tx("mellor")}</strong> {tx("á")} <strong>{tx("peor")}</strong>.
            </p>
            <div className="space-y-2">
              {shuffledForJudge.map(a => {
                const pos = rankOrder.indexOf(a.id)
                return (
                  <button key={a.id} onClick={() => t.toggleRank(a.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border text-left transition-colors
                      ${pos >= 0 ? 'border-xogun-accent bg-xogun-accent/10' : 'border-xogun-border hover:border-xogun-accent/50'}`}>
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0
                      ${pos >= 0 ? 'bg-xogun-accent text-xogun-bg' : 'bg-xogun-surface text-xogun-muted'}`}>
                      {pos >= 0 ? pos + 1 : <GripVertical size={12} />}
                    </span>
                    <span className="text-sm text-xogun-text flex-1">{a.text}</span>
                  </button>
                )
              })}
            </div>
            <div className="flex gap-2">
              {rankOrder.length > 0 && (
                <button onClick={resetRanking} className="btn-secondary text-xs">{tx("Reiniciar")}</button>
              )}
              <button onClick={handleConfirmRanking} disabled={rankOrder.length !== shuffledForJudge.length}
                className="btn-primary flex-1 disabled:opacity-50">
                {tx("Confirmar orde")}
              </button>
            </div>
          </div>
        ) : (
          <div className="card text-center">
            <p className="text-xogun-muted text-sm">🔨 {judgeName} {tx("está a decidir a orde...")}</p>
          </div>
        )
      )}

      {/* Fase: resultados */}
      {game?.status === 'results' && (
        <div className="card space-y-2">
          <p className="label mb-1">{tx("Resultados da rolda")}</p>
          {[...roundAnswers].sort((a, b) => (a.rank || 99) - (b.rank || 99)).map(a => (
            <div key={a.id} className="flex items-center gap-2 text-sm">
              <span className="w-6 h-6 rounded-full bg-xogun-accent/20 text-xogun-accent flex items-center justify-center text-xs font-bold flex-shrink-0">
                {a.rank}
              </span>
              <span className="flex-1 text-xogun-text">{a.text}</span>
              <span className="text-xogun-muted text-xs">{a.profiles?.display_name || tx("Xogador")}</span>
            </div>
          ))}
          {isHost && (
            <button onClick={handleNextRound} className="btn-primary w-full mt-3">
              {tx("Seguinte rolda")}
            </button>
          )}
        </div>
      )}

      {/* Marcador acumulado */}
      {game?.status !== 'waiting' && leaderboard.length > 0 && (
        <div className="card space-y-2">
          <p className="label mb-1 flex items-center gap-1.5"><Trophy size={11} /> {tx("Marcador")}</p>
          <Leaderboard leaderboard={leaderboard} judgeId={game?.judge_id} userId={user?.id} />
        </div>
      )}

      {/* Lista de xogadores (só en espera) */}
      {game?.status === 'waiting' && (
        <div className="space-y-2">
          <p className="label">{tx("Xogadores (")}{players.length})</p>
          {players.map(p => (
            <div key={p.id} className="card flex items-center justify-between py-2.5">
              <span className="text-sm text-xogun-text">
                {p.profiles?.display_name || tx("Xogador")}
                {p.user_id === user?.id && <span className="text-xogun-muted text-xs ml-1">{tx("(ti)")}</span>}
              </span>
              {isHost && p.user_id === game?.created_by && (
                <span className="text-xs text-xogun-muted">{tx("anfitrión")}</span>
              )}
            </div>
          ))}
        </div>
      )}

      {isHost && (
        <button onClick={handleDelete} className="btn-ghost w-full text-xogun-red text-xs">
          {tx("Rematar partida")}
        </button>
      )}

      <button onClick={() => navigate('/top10')} className="btn-ghost w-full text-xs">
        {tx("← Saír da sala")}
      </button>
    </div>
  )
}

export default function Top10GamePage() {
  const { code } = useParams()
  return code ? <RoomScreen code={code} /> : <EntryScreen />
}
