import { useState, useEffect, useRef, useMemo } from 'react'
import { Gamepad2, Plus, X, Users, LayoutList } from 'lucide-react'
import { useGames, normalizeText } from '../../hooks/useGames'
import { useGameSession } from '../../contexts/GameSessionContext'
import { useToolPresets } from '../../hooks/useToolPresets'
import { tx } from '../../i18n'
import SearchInput from '../shared/SearchInput'
import { useAuth } from '../../contexts/AuthContext'
import { scoreTemplatesOf, pickTemplate, rememberTemplate } from '../../lib/scoreTemplatePick'

export default function SessionSetup({ onDone, onSkip }) {
  const { startSession } = useGameSession()
  const [search, setSearch] = useState('')
  const [selectedGame, setSelectedGame] = useState(null)
  const [names, setNames] = useState(['', ''])
  const [selectedTemplateId, setSelectedTemplateId] = useState(null)
  // O catálogo cárgase unha vez e fíltrase aquí, sen acentos (antes pedíase enteiro en cada letra)
  const { games, loading: gamesLoading, error: gamesError } = useGames()
  const results = useMemo(() => {
    const q = normalizeText(search)
    if (!q) return []
    const found = games.filter(g => normalizeText(g.name).includes(q))
    // Primeiro os que empezan polo texto escrito
    found.sort((a, b) => (normalizeText(b.name).startsWith(q) ? 1 : 0) - (normalizeText(a.name).startsWith(q) ? 1 : 0))
    return found.slice(0, 6)
  }, [games, search])
  const { user } = useAuth()
  const { presets, loading: presetsLoading } = useToolPresets(selectedGame?.id, user?.id)

  const scoreTemplates = useMemo(() => scoreTemplatesOf(presets), [presets])
  // Plantilla suxerida (25.1): a última usada con este xogo ou a primeira aprobada
  const [suggestedId, setSuggestedId] = useState(null)

  useEffect(() => { setSelectedTemplateId(null); setSuggestedId(null) }, [selectedGame?.id])
  useEffect(() => {
    if (!selectedGame || presetsLoading) return
    const { template } = pickTemplate(scoreTemplates, selectedGame.id)
    setSelectedTemplateId(template?.id || null)
    setSuggestedId(template?.id || null)
  }, [selectedGame?.id, presetsLoading, scoreTemplates])

  function updateName(i, val) { setNames(n => n.map((x, j) => j === i ? val : x)) }
  // Intro nun nome: vai ao seguinte; no último, engade outro e ponse nel
  const inputRefs = useRef([])
  const focusNext = useRef(null)
  useEffect(() => {
    if (focusNext.current == null) return
    inputRefs.current[focusNext.current]?.focus()
    focusNext.current = null
  }, [names.length])
  function addSlot() { focusNext.current = names.length; setNames(n => [...n, '']) }
  function onNameKey(e, i) {
    if (e.key !== 'Enter' || e.nativeEvent?.isComposing) return
    e.preventDefault()
    if (i < names.length - 1) inputRefs.current[i + 1]?.focus()
    else if (names[i].trim()) addSlot()
  }
  function removeSlot(i) { setNames(n => n.filter((_, j) => j !== i)) }

  function confirm() {
    const validNames = names.map(n => n.trim()).filter(Boolean)
    const finalNames = validNames.length > 0 ? validNames : [tx("Xogador 1"), tx("Xogador 2")]
    const template = scoreTemplates.find(t => t.id === selectedTemplateId) || null
    if (selectedGame && scoreTemplates.length > 0) rememberTemplate(selectedGame.id, template?.id || null)
    startSession(selectedGame, finalNames, template)
    onDone?.()
  }

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="text-center mb-6">
        <Gamepad2 size={40} className="text-xogun-accent mx-auto mb-3" />
        <h2 className="font-display text-xl text-xogun-text mb-1">{tx("Configurar sesión")}</h2>
        <p className="text-xogun-muted text-sm">{tx("O xogo e os xogadores compartiranse en todas as ferramentas.")}</p>
      </div>

      {/* Game picker */}
      <div className="mb-5">
        <label className="label">{tx("Xogo (opcional)")}</label>
        {selectedGame ? (
          <div className="flex items-center gap-2 card py-2">
            {selectedGame.images?.[0]
              ? <img src={selectedGame.images[0]} alt="" className="w-8 h-8 rounded object-cover" />
              : <span className="text-lg">🎲</span>}
            <span className="text-sm flex-1">{selectedGame.name}</span>
            <button onClick={() => setSelectedGame(null)} aria-label={tx("Quitar o xogo")} className="text-xogun-muted hover:text-xogun-red p-2 -m-1"><X size={16} /></button>
          </div>
        ) : (
          <>
            <SearchInput placeholder={tx("Buscar xogo...")} value={search} onChange={setSearch} />
            {search && (
              <div className="mt-1 space-y-1 max-h-40 overflow-y-auto">
                {results.map(g => (
                  <button key={g.id} onClick={() => { setSelectedGame(g); setSearch('') }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-xogun-card transition-colors text-sm text-left">
                    {g.images?.[0] ? <img src={g.images[0]} alt="" loading="lazy" className="w-6 h-6 rounded object-cover" /> : <span>🎲</span>}
                    {g.name}
                  </button>
                ))}
                {results.length === 0 && (
                  <p className="text-xogun-muted text-xs py-2 px-1" role="status">
                    {gamesLoading ? tx("Cargando...")
                      : gamesError ? tx("Non se puido cargar o catálogo. Podes seguir sen xogo.")
                      : tx("Sen resultados")}
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Score template picker (only if game selected and has templates) */}
      {selectedGame && scoreTemplates.length > 0 && (
        <div className="mb-5">
          <label className="label flex items-center gap-1.5"><LayoutList size={11} /> {tx("Plantilla de marcador")}</label>
          <div className="space-y-1.5">
            <button onClick={() => setSelectedTemplateId(null)} aria-pressed={!selectedTemplateId}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm border transition-colors ${!selectedTemplateId ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
              {tx("Xenérico (rondas simples)")}
            </button>
            {scoreTemplates.map(t => (
              <button key={t.id} onClick={() => setSelectedTemplateId(t.id)} aria-pressed={selectedTemplateId === t.id}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm border transition-colors flex items-center gap-2 ${selectedTemplateId === t.id ? 'border-xogun-accent text-xogun-accent bg-xogun-accent/10' : 'border-xogun-border text-xogun-muted hover:border-xogun-accent'}`}>
                <span className="flex-1 min-w-0 truncate">{t.name}</span>
                {t.id === suggestedId && <span className="text-[10px] uppercase tracking-wide opacity-80 flex-shrink-0">{tx("Suxerida")}</span>}
                {!t.approved && <span className="text-[10px] opacity-70 flex-shrink-0">{tx("pendente")}</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Players */}
      <div className="mb-6">
        <label className="label flex items-center gap-1.5"><Users size={11} /> {tx("Xogadores")}</label>
        <div className="space-y-2">
          {names.map((n, i) => (
            <div key={i} className="flex gap-2">
              <input className="input flex-1" placeholder={tx("Xogador {0}", i + 1)} aria-label={tx("Xogador {0}", i + 1)} value={n}
                ref={el => { inputRefs.current[i] = el }}
                enterKeyHint="next" autoCapitalize="words"
                onChange={e => updateName(i, e.target.value)}
                onKeyDown={e => onNameKey(e, i)} />
              {names.length > 1 && (
                <button onClick={() => removeSlot(i)} aria-label={tx("Quitar xogador {0}", i + 1)} className="text-xogun-muted hover:text-xogun-red px-3 min-w-[40px] flex items-center justify-center"><X size={16} /></button>
              )}
            </div>
          ))}
        </div>
        <button onClick={addSlot} className="btn-ghost flex items-center gap-1 text-xs mt-2">
          <Plus size={12} /> {tx("Engadir xogador")}
        </button>
      </div>

      <div className="flex gap-2">
        {onSkip && <button onClick={onSkip} className="btn-secondary flex-1">{tx("Omitir")}</button>}
        <button onClick={confirm} className="btn-primary flex-1">{tx("Comezar sesión")}</button>
      </div>
    </div>
  )
}
