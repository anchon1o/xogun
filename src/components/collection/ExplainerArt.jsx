import TableLayout, { hasLayout } from './TableLayout'
import { tx } from '../../i18n'

// Ilustracións das diapositivas «como se xoga». SVG propios, sen dependencias.
// Cada paso ten a súa infografía; se o paso ten foto (guide_images), amósase a foto.

const SEAT_COLORS = ['#e8b44a', '#5b8def', '#59c27a', '#e0645c', '#b57be0', '#4cc7c7', '#e88f4a', '#d6d6d6']

const MEEPLE = 'M12 2.2a3.1 3.1 0 0 1 3.1 3.1c0 1-.4 1.8-1 2.4 3 .4 6.4 1.7 6.4 3.9 0 1.2-1.7 1.7-3.4 1.8L20 21.8h-5.8L12 17.6l-2.2 4.2H4l2.9-8.4C5.2 13.3 3.5 12.8 3.5 11.6c0-2.2 3.4-3.5 6.4-3.9-.6-.6-1-1.4-1-2.4A3.1 3.1 0 0 1 12 2.2z'

function Meeple({ x, y, size = 30, color }) {
  const s = size / 24
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${s})`}>
      <path d={MEEPLE} fill={color} stroke="rgba(0,0,0,.35)" strokeWidth={1} />
    </g>
  )
}

// Resalta números (puntos, cantidades) para que se lean dun golpe de vista
export function Highlight({ text }) {
  const parts = String(text).split(/([+\-−]?\d+(?:[.,]\d+)?(?:\s?[×x]\s?\d+)?\s?(?:puntos?|pts|cartas?|min)?)/gi)
  return parts.map((p, i) => i % 2 === 1
    ? <b key={i} className="text-xogun-accent font-bold whitespace-nowrap">{p}</b>
    : <span key={i}>{p}</span>)
}

// ── Universo: a caixa do xogo ──
function ThemeArt({ game }) {
  const cover = game?.images?.[0]
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <div className="absolute w-56 h-56 rounded-full bg-xogun-accent/25 blur-3xl" />
      {cover ? (
        <img src={cover} alt="" className="relative max-h-full max-w-[85%] object-contain rounded-2xl shadow-2xl rotate-[-3deg] border-4 border-white/10" />
      ) : (
        <span className="relative text-[120px] leading-none drop-shadow-2xl">🎲</span>
      )}
    </div>
  )
}

// ── Obxectivo: diana cun trofeo ──
function GoalArt() {
  return (
    <svg viewBox="0 0 200 200" className="h-full max-w-full" aria-hidden="true">
      {[90, 68, 46, 24].map((r, i) => (
        <circle key={r} cx="100" cy="100" r={r} fill={i % 2 ? 'rgba(255,255,255,.08)' : 'rgba(200,169,110,.28)'} stroke="rgba(200,169,110,.6)" strokeWidth="2" />
      ))}
      <path d="M150 30 L106 94" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <path d="M150 30 l14 -4 l-4 14 z M150 30 l10 6 M150 30 l-6 -10" stroke="#fff" strokeWidth="3" fill="#fff" strokeLinejoin="round" />
      <text x="100" y="114" textAnchor="middle" fontSize="40">🏆</text>
    </svg>
  )
}

// ── Preparación: mesa vista desde arriba con xogadores e material ──
function SetupArt({ game }) {
  const max = game?.max_players || 4
  const min = game?.min_players || 2
  const n = Math.min(Math.max(min, Math.min(max, 4)), 8)
  const seats = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    return { x: 120 + Math.cos(a) * 92, y: 100 + Math.sin(a) * 72, a }
  })
  return (
    <svg viewBox="0 0 240 200" className="h-full max-w-full" aria-hidden="true">
      <ellipse cx="120" cy="104" rx="88" ry="66" fill="rgba(0,0,0,.35)" />
      <ellipse cx="120" cy="100" rx="88" ry="66" fill="#2f5d46" stroke="#c8a96e" strokeWidth="3" />
      {/* Material no centro */}
      <rect x="92" y="78" width="26" height="36" rx="3" fill="#f3ead8" stroke="#8a6d3b" transform="rotate(-8 105 96)" />
      <rect x="96" y="80" width="26" height="36" rx="3" fill="#fff8ea" stroke="#8a6d3b" />
      <circle cx="140" cy="88" r="7" fill="#e0645c" /><circle cx="152" cy="98" r="7" fill="#5b8def" /><circle cx="140" cy="108" r="7" fill="#e8b44a" />
      {/* Cartas fronte a cada xogador */}
      {seats.map((s, i) => {
        const cx = 120 + Math.cos(s.a) * 58, cy = 100 + Math.sin(s.a) * 42
        return <rect key={`c${i}`} x={cx - 8} y={cy - 11} width="16" height="22" rx="2" fill="#fff8ea" opacity=".85" transform={`rotate(${(s.a * 180) / Math.PI + 90} ${cx} ${cy})`} />
      })}
      {seats.map((s, i) => <Meeple key={i} x={s.x} y={s.y} size={32} color={SEAT_COLORS[i % SEAT_COLORS.length]} />)}
      <text x="120" y="194" textAnchor="middle" fontSize="13" fill="rgba(255,255,255,.75)">
        {min === max ? tx("{0} xogadores", min) : tx("de {0} a {1} xogadores", min, max)}
      </text>
    </svg>
  )
}

// ── Como se xoga: ciclo de pasos con frechas ──
function TurnArt({ items }) {
  const n = Math.max(2, Math.min(items.length, 6))
  const R = 68
  const nodes = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    return { x: 100 + Math.cos(a) * R, y: 100 + Math.sin(a) * R, a }
  })
  return (
    <svg viewBox="0 0 200 200" className="h-full max-w-full" aria-hidden="true">
      <defs>
        <marker id="xg-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#c8a96e" />
        </marker>
      </defs>
      <circle cx="100" cy="100" r={R} fill="none" stroke="rgba(200,169,110,.25)" strokeWidth="10" />
      {nodes.map((p, i) => {
        const a1 = p.a + 0.42, a2 = nodes[(i + 1) % n].a - 0.42 + (i === n - 1 ? Math.PI * 2 : 0)
        const x1 = 100 + Math.cos(a1) * R, y1 = 100 + Math.sin(a1) * R
        const x2 = 100 + Math.cos(a2) * R, y2 = 100 + Math.sin(a2) * R
        return <path key={`a${i}`} d={`M${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2}`} fill="none" stroke="#c8a96e" strokeWidth="3" markerEnd="url(#xg-arrow)" />
      })}
      {nodes.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="19" fill="#c8a96e" stroke="#1a1610" strokeWidth="3" />
          <text x={p.x} y={p.y + 7} textAnchor="middle" fontSize="20" fontWeight="700" fill="#1a1610">{i + 1}</text>
        </g>
      ))}
      <text x="100" y="108" textAnchor="middle" fontSize="26">🔄</text>
    </svg>
  )
}

// ── Fin: podio ──
function EndArt() {
  const steps = [
    { x: 30,  h: 58, place: 2, color: '#b9c0c9', emoji: '🥈' },
    { x: 80,  h: 86, place: 1, color: '#c8a96e', emoji: '🥇' },
    { x: 130, h: 40, place: 3, color: '#b07a4f', emoji: '🥉' },
  ]
  return (
    <svg viewBox="0 0 200 190" className="h-full max-w-full" aria-hidden="true">
      <text x="100" y="40" textAnchor="middle" fontSize="34">👑</text>
      {steps.map(s => (
        <g key={s.place}>
          <Meeple x={s.x + 20} y={170 - s.h - 18} size={34} color={SEAT_COLORS[s.place - 1]} />
          <rect x={s.x} y={170 - s.h} width="40" height={s.h} rx="4" fill={s.color} />
          <text x={s.x + 20} y={170 - s.h + 26} textAnchor="middle" fontSize="20" fontWeight="700" fill="#1a1610">{s.place}</text>
        </g>
      ))}
      <rect x="20" y="170" width="160" height="6" rx="3" fill="rgba(255,255,255,.25)" />
    </svg>
  )
}

// ── Ollo con: sinal de aviso ──
function TipsArt() {
  return (
    <svg viewBox="0 0 200 180" className="h-[70%] max-w-full" aria-hidden="true">
      <path d="M100 18 L182 160 H18 Z" fill="#e8b44a" stroke="#1a1610" strokeWidth="6" strokeLinejoin="round" />
      <rect x="92" y="62" width="16" height="56" rx="8" fill="#1a1610" />
      <circle cx="100" cy="138" r="9" fill="#1a1610" />
    </svg>
  )
}

export default function ExplainerArt({ field, game, items }) {
  const photo = game?.guide_images?.[field]
  if (photo) {
    return <img src={photo} alt="" className="max-h-full max-w-full object-contain rounded-2xl shadow-2xl border-2 border-white/10" />
  }
  switch (field) {
    case 'guide_theme': return <ThemeArt game={game} />
    case 'guide_goal':  return <GoalArt />
    case 'guide_setup': return hasLayout(game) ? <TableLayout game={game} /> : <SetupArt game={game} />
    case 'guide_turn':  return <TurnArt items={items} />
    case 'guide_end':   return <EndArt />
    case 'guide_tips':  return <TipsArt />
    default: return null
  }
}
