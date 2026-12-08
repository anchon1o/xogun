import { tx } from '../../i18n'
// Disposición na mesa: vista cenital con xogadores, material común e o que ten cada persoa diante.
// Descríbese en texto, unha peza por liña:   zona: tipo [cantidade] etiqueta
//   zonas:  centro · arriba · abaixo · esquerda · dereita · xogador (o que ten cada persoa)
//   xogadores: 4      (opcional: cantas persoas debuxar)
//   ex.:   centro: taboleiro Illa de Catan
//          arriba: mazo Cartas de desenvolvemento
//          xogador: man 7 cartas
//          centro: cuadricula 5x5 Palabras

const SEAT_COLORS = ['#e8b44a', '#5b8def', '#59c27a', '#e0645c', '#b57be0', '#4cc7c7', '#e88f4a', '#d6d6d6']
const MEEPLE = 'M12 2.2a3.1 3.1 0 0 1 3.1 3.1c0 1-.4 1.8-1 2.4 3 .4 6.4 1.7 6.4 3.9 0 1.2-1.7 1.7-3.4 1.8L20 21.8h-5.8L12 17.6l-2.2 4.2H4l2.9-8.4C5.2 13.3 3.5 12.8 3.5 11.6c0-2.2 3.4-3.5 6.4-3.9-.6-.6-1-1.4-1-2.4A3.1 3.1 0 0 1 12 2.2z'
const TILE_COLORS = ['#5b8def', '#e8b44a', '#e0645c', '#2b2b2b', '#59c27a']

const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

const ZONES = {
  centro: 'centro', medio: 'centro', centre: 'centro',
  arriba: 'arriba', enriba: 'arriba', riba: 'arriba',
  abaixo: 'abaixo', abajo: 'abaixo', baixo: 'abaixo',
  esquerda: 'esquerda', izquierda: 'esquerda',
  dereita: 'dereita', derecha: 'dereita',
  xogador: 'xogador', xogadores: 'xogador', jugador: 'xogador', 'cada xogador': 'xogador', persoa: 'xogador',
  equipo: 'xogador',
}

// palabra (sen acentos) → tipo de debuxo
const TYPES = [
  [['taboleiro', 'tablero', 'board', 'mapa', 'illa'], 'board'],
  [['taboleiro-persoal', 'persoal', 'personal'], 'mat'],
  [['mazo', 'baralla', 'baraja', 'pila', 'monton'], 'deck'],
  [['fila', 'cartas', 'carta', 'mercado', 'piramide'], 'row'],
  [['cuadricula', 'grella', 'reixa', 'grid'], 'grid'],
  [['man', 'mano'], 'hand'],
  [['fichas', 'cubos', 'recursos', 'marcadores', 'tokens', 'comida', 'ovos'], 'tokens'],
  [['moedas', 'diñeiro', 'dinero', 'cartos', 'monedas'], 'coins'],
  [['losetas', 'loseta', 'pezas', 'piezas'], 'tiles'],
  [['hexagonos', 'hexagono', 'hex'], 'hex'],
  [['figuras', 'figura', 'miniaturas', 'meeples', 'peons', 'peones', 'seguidores', 'pezas-xogador'], 'figures'],
  [['dados', 'dado'], 'dice'],
  [['bolsa', 'saco'], 'bag'],
  [['expositores', 'fabricas', 'circulos'], 'factories'],
  [['marcador', 'puntuacion', 'contador', 'track'], 'track'],
  [['ampulleta', 'reloxo', 'reloj', 'temporizador'], 'timer'],
  [['descarte', 'descartes', 'lixo'], 'discard'],
  [['taboa', 'tarxeta', 'tarjeta', 'clave', 'referencia', 'axuda'], 'card'],
]
function typeOf(word) {
  const w = norm(word)
  for (const [keys, t] of TYPES) if (keys.includes(w)) return t
  return null
}

export function parseLayout(text) {
  const items = []
  let seats = null
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trim().replace(/^[-•*]\s*/, '')
    const m = line.match(/^([^:]+):\s*(.+)$/)
    if (!m) continue
    const zoneKey = norm(m[1])
    if (zoneKey === 'xogadores' && /^\d+$/.test(m[2].trim())) { seats = Math.min(8, Math.max(1, +m[2])); continue }
    const zone = ZONES[zoneKey]
    if (!zone) continue
    const words = m[2].trim().split(/\s+/)
    let type = typeOf(words[0])
    let rest = type ? words.slice(1) : words
    if (!type) type = 'card'
    let count = null, cols = null, rows = null
    const g = rest[0]?.match(/^(\d+)\s*[x×]\s*(\d+)$/i)
    if (g) { cols = +g[1]; rows = +g[2]; rest = rest.slice(1) }
    else if (/^[×x]?\d+$/.test(rest[0] || '')) count = +rest[0].replace(/[×x]/, '')
    // a etiqueta conserva a cantidade («7 cartas»), pero non a reixa
    items.push({ zone, type, count, cols, rows, label: rest.join(' ') || m[2].trim() })
  }
  return { items, seats }
}

export function hasLayout(game) { return parseLayout(game?.guide_layout).items.length > 0 }

// ── Pezas debuxadas nunha caixa (cx, cy, w, h) ──
function Card({ x, y, w, h, fill = '#fff8ea', stroke = '#8a6d3b', rot = 0 }) {
  return <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={Math.min(w, h) * 0.12} fill={fill} stroke={stroke} strokeWidth="1"
    transform={rot ? `rotate(${rot} ${x} ${y})` : undefined} />
}

function Piece({ it, cx, cy, w, h }) {
  const s = Math.min(w, h)
  switch (it.type) {
    case 'board': {
      const bw = w * 0.95, bh = h * 0.9
      return (
        <g>
          <rect x={cx - bw / 2} y={cy - bh / 2} width={bw} height={bh} rx="4" fill="#d9b779" stroke="#7b5a2c" strokeWidth="1.5" />
          {[1, 2, 3].map(i => <line key={`v${i}`} x1={cx - bw / 2 + (bw * i) / 4} y1={cy - bh / 2 + 3} x2={cx - bw / 2 + (bw * i) / 4} y2={cy + bh / 2 - 3} stroke="rgba(123,90,44,.35)" />)}
          {[1, 2].map(i => <line key={`h${i}`} x1={cx - bw / 2 + 3} y1={cy - bh / 2 + (bh * i) / 3} x2={cx + bw / 2 - 3} y2={cy - bh / 2 + (bh * i) / 3} stroke="rgba(123,90,44,.35)" />)}
        </g>
      )
    }
    case 'mat': return <rect x={cx - w * 0.45} y={cy - h * 0.35} width={w * 0.9} height={h * 0.7} rx="3" fill="#cfa86a" stroke="#7b5a2c" />
    case 'deck': {
      const ch = Math.min(h * 0.85, w * 1.1), cw = ch * 0.7
      return <g>{[4, 2, 0].map(o => <Card key={o} x={cx + o} y={cy - o} w={cw} h={ch} fill="#6d4a8c" stroke="#2a1838" />)}</g>
    }
    case 'row': case 'hand': {
      const n = Math.min(Math.max(it.count || (it.type === 'hand' ? 3 : 4), 1), 7)
      const ch = Math.min(h * 0.8, (w / n) * 1.25), cw = ch * 0.7
      if (it.type === 'hand') {
        return <g>{Array.from({ length: n }, (_, i) => {
          const a = (i - (n - 1) / 2) * 12
          return <Card key={i} x={cx + (i - (n - 1) / 2) * cw * 0.35} y={cy} w={cw} h={ch} rot={a} />
        })}</g>
      }
      const gap = Math.min(cw * 1.15, w / n)
      return <g>{Array.from({ length: n }, (_, i) => <Card key={i} x={cx + (i - (n - 1) / 2) * gap} y={cy} w={cw} h={ch} />)}</g>
    }
    case 'grid': {
      const c = Math.min(it.cols || 4, 8), r = Math.min(it.rows || 3, 6)
      const cell = Math.min((w * 0.95) / c, (h * 0.9) / r)
      return <g>{Array.from({ length: c * r }, (_, k) => {
        const i = k % c, j = Math.floor(k / c)
        return <rect key={k} x={cx - (c * cell) / 2 + i * cell + 0.8} y={cy - (r * cell) / 2 + j * cell + 0.8} width={cell - 1.6} height={cell - 1.6} rx="1.5" fill="#fff8ea" stroke="#8a6d3b" strokeWidth=".6" />
      })}</g>
    }
    case 'tokens': case 'coins': {
      const n = Math.min(it.count || 5, 7)
      const r = s * 0.14
      return <g>{Array.from({ length: n }, (_, i) => {
        const a = i * 2.4, d = i ? r * 1.3 * Math.sqrt(i) : 0
        return <circle key={i} cx={cx + Math.cos(a) * d} cy={cy + Math.sin(a) * d * 0.8} r={r}
          fill={it.type === 'coins' ? '#e8c14a' : TILE_COLORS[i % TILE_COLORS.length]} stroke="rgba(0,0,0,.4)" />
      })}</g>
    }
    case 'tiles': {
      const t = s * 0.42
      return <g>{[6, 3, 0].map(o => <rect key={o} x={cx - t / 2 + o} y={cy - t / 2 - o} width={t} height={t} rx="2" fill={o ? '#8fbf7a' : '#a8d48f'} stroke="#3c6b2f" />)}</g>
    }
    case 'hex': {
      const r = Math.min(h / 5.2, w / 6.4)
      const hex = (x, y, f) => <polygon key={`${x}${y}`} points={Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 6 + (i * Math.PI) / 3; return `${x + r * Math.cos(a)},${y + r * Math.sin(a)}` }).join(' ')} fill={f} stroke="#3b2f1e" strokeWidth=".8" />
      const dx = r * Math.sqrt(3), dy = r * 1.5
      const pts = [[0, 0], [dx, 0], [-dx, 0], [dx / 2, -dy], [-dx / 2, -dy], [dx / 2, dy], [-dx / 2, dy]]
      const cols = ['#e8c14a', '#59c27a', '#b5763c', '#9aa3ad', '#7cc06a', '#c9b36a', '#e0645c']
      return <g>{pts.map(([x, y], i) => hex(cx + x, cy + y, cols[i]))}</g>
    }
    case 'figures': {
      const n = Math.min(it.count || 3, 5), sz = Math.min(s * 0.5, w / n)
      return <g>{Array.from({ length: n }, (_, i) => (
        <g key={i} transform={`translate(${cx + (i - (n - 1) / 2) * sz * 0.8 - sz / 2} ${cy - sz / 2}) scale(${sz / 24})`}>
          <path d={MEEPLE} fill={SEAT_COLORS[i % SEAT_COLORS.length]} stroke="rgba(0,0,0,.4)" />
        </g>
      ))}</g>
    }
    case 'dice': {
      const d = s * 0.34
      return <g>{[-1, 1].map(k => (
        <g key={k} transform={`rotate(${k * 10} ${cx + k * d * 0.6} ${cy})`}>
          <rect x={cx + k * d * 0.6 - d / 2} y={cy - d / 2} width={d} height={d} rx={d * 0.18} fill="#fff" stroke="#333" />
          <circle cx={cx + k * d * 0.6} cy={cy} r={d * 0.1} fill="#333" />
          {k > 0 && <><circle cx={cx + d * 0.6 - d * 0.25} cy={cy - d * 0.25} r={d * 0.09} fill="#333" /><circle cx={cx + d * 0.6 + d * 0.25} cy={cy + d * 0.25} r={d * 0.09} fill="#333" /></>}
        </g>
      ))}</g>
    }
    case 'bag': return (
      <g>
        <path d={`M${cx - s * 0.25} ${cy - s * 0.18} Q${cx} ${cy - s * 0.3} ${cx + s * 0.25} ${cy - s * 0.18} L${cx + s * 0.32} ${cy + s * 0.3} Q${cx} ${cy + s * 0.4} ${cx - s * 0.32} ${cy + s * 0.3} Z`} fill="#8a5a3b" stroke="#3b2414" />
        <path d={`M${cx - s * 0.2} ${cy - s * 0.2} L${cx + s * 0.2} ${cy - s * 0.2}`} stroke="#e8c14a" strokeWidth="2" />
      </g>
    )
    case 'factories': {
      const n = Math.min(it.count || 5, 9), r = Math.min(h * 0.32, (w / n) * 0.45)
      return <g>{Array.from({ length: n }, (_, i) => {
        const x = cx + (i - (n - 1) / 2) * r * 2.15
        return <g key={i}>
          <circle cx={x} cy={cy} r={r} fill="#f3ead8" stroke="#8a6d3b" />
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], k) => <rect key={k} x={x + a * r * 0.32 - r * 0.22} y={cy + b * r * 0.32 - r * 0.22} width={r * 0.44} height={r * 0.44} fill={TILE_COLORS[(i + k) % 5]} />)}
        </g>
      })}</g>
    }
    case 'track': {
      const tw = w * 0.95, th = Math.min(h * 0.4, 14), n = 10
      return <g>{Array.from({ length: n }, (_, i) => <rect key={i} x={cx - tw / 2 + (tw / n) * i} y={cy - th / 2} width={tw / n - 1} height={th} fill={i % 2 ? '#f3ead8' : '#e5d6b6'} stroke="#8a6d3b" strokeWidth=".5" />)}
        <circle cx={cx - tw / 2 + tw / n / 2} cy={cy} r={th * 0.3} fill="#e0645c" /></g>
    }
    case 'timer': return (
      <g>
        <path d={`M${cx - s * 0.2} ${cy - s * 0.3} H${cx + s * 0.2} L${cx} ${cy} L${cx + s * 0.2} ${cy + s * 0.3} H${cx - s * 0.2} L${cx} ${cy} Z`} fill="#f3ead8" stroke="#8a6d3b" strokeWidth="1.5" />
        <path d={`M${cx - s * 0.1} ${cy + s * 0.28} L${cx} ${cy + s * 0.12} L${cx + s * 0.1} ${cy + s * 0.28} Z`} fill="#e8c14a" />
      </g>
    )
    case 'discard': {
      const ch = Math.min(h * 0.8, w * 1.1), cw = ch * 0.7
      return <rect x={cx - cw / 2} y={cy - ch / 2} width={cw} height={ch} rx="3" fill="none" stroke="rgba(255,255,255,.6)" strokeDasharray="3 2" />
    }
    default: {
      const ch = Math.min(h * 0.8, w * 0.9), cw = Math.min(ch * 1.3, w * 0.9)
      return <Card x={cx} y={cy} w={cw} h={ch} fill="#e5ecf5" stroke="#4a5f7a" />
    }
  }
}

const W = 360, H = 300, CX = 180, CY = 150

export default function TableLayout({ game, layout, legend = true, className = '' }) {
  const { items, seats: seatsLine } = layout || parseLayout(game?.guide_layout)
  const min = game?.min_players || 2, max = game?.max_players || 4
  const n = seatsLine || Math.min(Math.max(min, Math.min(max, 4)), 8)
  const shared = items.filter(i => i.zone !== 'xogador')
  const own = items.filter(i => i.zone === 'xogador')

  // Asentos arredor da mesa, empezando por abaixo (ti)
  const seats = Array.from({ length: n }, (_, i) => {
    const a = Math.PI / 2 + (i / n) * Math.PI * 2
    return { a, x: CX + Math.cos(a) * 166, y: CY + Math.sin(a) * 136, mx: CX + Math.cos(a) * 110, my: CY + Math.sin(a) * 86 }
  })
  const hasSide = seats.some(s => Math.abs(Math.cos(s.a)) > 0.7)
  const inner = { x0: hasSide ? 92 : 50, x1: hasSide ? 268 : 310, y0: own.length ? 80 : 48, y1: own.length ? 220 : 252 }

  // Filas do material común
  const center = [...shared.filter(i => i.zone === 'esquerda'), ...shared.filter(i => i.zone === 'centro'), ...shared.filter(i => i.zone === 'dereita')]
  const rows = [shared.filter(i => i.zone === 'arriba'), center, shared.filter(i => i.zone === 'abaixo')].filter(r => r.length)
  const weight = it => (it.type === 'board' || it.type === 'grid' || it.type === 'hex' ? 2.2 : it.type === 'factories' || it.type === 'track' || (it.type === 'row' && (it.count || 4) > 4) ? 1.8 : 1)
  const rowWeight = r => Math.max(...r.map(weight))
  const totalH = rows.reduce((a, r) => a + rowWeight(r), 0)
  const placed = []
  let y = inner.y0
  rows.forEach(r => {
    const rh = ((inner.y1 - inner.y0) * rowWeight(r)) / totalH
    const tw = r.reduce((a, it) => a + weight(it), 0)
    let x = inner.x0
    r.forEach(it => {
      const iw = ((inner.x1 - inner.x0) * weight(it)) / tw
      placed.push({ it, cx: x + iw / 2, cy: y + rh / 2, w: iw - 6, h: rh - 6 })
      x += iw
    })
    y += rh
  })
  const num = new Map(shared.map((it, i) => [it, i + 1]))

  return (
    <div className={`w-full h-full flex flex-col items-center justify-center gap-2 ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`} className="flex-1 min-h-0 max-w-full" aria-hidden="true">
        <rect x="24" y="26" width="312" height="252" rx="26" fill="rgba(0,0,0,.35)" />
        <rect x="24" y="22" width="312" height="252" rx="26" fill="#2f5d46" stroke="#c8a96e" strokeWidth="3" />
        {/* O que ten cada persoa diante */}
        {own.length > 0 && seats.map((s, i) => {
          const rot = (s.a * 180) / Math.PI - 90
          const mw = 86, mh = 30
          return (
            <g key={`m${i}`} transform={`translate(${s.mx} ${s.my}) rotate(${rot})`}>
              <rect x={-mw / 2} y={-mh / 2} width={mw} height={mh} rx="5" fill="rgba(255,255,255,.08)" stroke={SEAT_COLORS[i % 8]} strokeOpacity=".7" strokeDasharray="4 2" />
              {own.slice(0, 3).map((it, k, arr) => {
                const cw = mw / arr.length
                return <Piece key={k} it={it} cx={-mw / 2 + cw * k + cw / 2} cy={0} w={cw - 4} h={mh - 4} />
              })}
            </g>
          )
        })}
        {/* Material común */}
        {placed.map(({ it, cx, cy, w, h }, i) => (
          <g key={i}>
            <Piece it={it} cx={cx} cy={cy} w={w} h={h} />
            {legend && (
              <g>
                <circle cx={cx - w / 2 + 8} cy={cy - h / 2 + 8} r="8" fill="#c8a96e" stroke="#1a1610" strokeWidth="1.5" />
                <text x={cx - w / 2 + 8} y={cy - h / 2 + 11.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#1a1610">{num.get(it)}</text>
              </g>
            )}
          </g>
        ))}
        {seats.map((s, i) => (
          <g key={i} transform={`translate(${s.x - 13} ${s.y - 13}) scale(${26 / 24})`}>
            <path d={MEEPLE} fill={SEAT_COLORS[i % 8]} stroke="rgba(0,0,0,.45)" />
          </g>
        ))}
      </svg>
      {legend && (shared.length > 0 || own.length > 0) && (
        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] md:text-xs leading-tight px-2">
          {shared.map((it, i) => (
            <span key={i} className="flex items-center gap-1">
              <b className="w-4 h-4 rounded-full bg-xogun-accent text-xogun-bg text-[10px] flex items-center justify-center flex-shrink-0">{i + 1}</b>
              <span className="opacity-90">{it.label}</span>
            </span>
          ))}
          {own.length > 0 && (
            <span className="flex items-center gap-1">
              <span className="w-4 h-4 rounded border border-dashed border-xogun-accent flex-shrink-0" />
              <span className="opacity-90">{tx("Cada xogador:")} {own.map(o => o.label).join(' · ')}</span>
            </span>
          )}
        </div>
      )}
    </div>
  )
}
