import { cumulative } from '../../lib/scoreRounds'
import { tx } from '../../i18n'

const W = 300, H = 150
const PAD = { l: 30, r: 10, t: 10, b: 20 }

// Gráfica sinxela da evolución dos puntos acumulados rolda a rolda (15.1).
// players: [{ name, color, rounds: [n, …] }]
export default function ScoreChart({ players = [], className = '' }) {
  const series = players
    .filter(p => Array.isArray(p.rounds) && p.rounds.length > 0)
    .map(p => ({ ...p, points: cumulative(p.rounds) }))
  if (!series.length) return null

  const rounds = Math.max(...series.map(s => s.points.length - 1))
  const all = series.flatMap(s => s.points)
  let min = Math.min(0, ...all), max = Math.max(1, ...all)
  if (max === min) max = min + 1
  const x = i => PAD.l + (rounds ? (i / rounds) * (W - PAD.l - PAD.r) : 0)
  const y = v => PAD.t + (1 - (v - min) / (max - min)) * (H - PAD.t - PAD.b)

  // Etiquetas do eixo X: como moito ~8 para que non se monten no móbil
  const step = Math.max(1, Math.ceil(rounds / 8))
  const xTicks = Array.from({ length: rounds + 1 }, (_, i) => i).filter(i => i > 0 && (i % step === 0 || i === rounds))
  const mid = Math.round((min + max) / 2)
  const yTicks = [...new Set([min, mid, max].map(v => Math.round(v)))]

  const final = [...series].sort((a, b) => b.points[b.points.length - 1] - a.points[a.points.length - 1])
  const summary = tx("Evolución dos puntos en {0} roldas: {1}", rounds,
    final.map(s => `${s.name} ${s.points[s.points.length - 1]}`).join(', '))

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={summary}>
        {yTicks.map(v => (
          <g key={`y${v}`}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)}
              stroke="currentColor" className={v === 0 ? 'text-xogun-muted/60' : 'text-xogun-border'} strokeWidth="0.6"
              strokeDasharray={v === 0 ? '' : '2 3'} />
            <text x={PAD.l - 4} y={y(v) + 3} textAnchor="end" fontSize="8" fill="currentColor" className="text-xogun-muted">{v}</text>
          </g>
        ))}
        {xTicks.map(i => (
          <text key={`x${i}`} x={x(i)} y={H - 6} textAnchor="middle" fontSize="8" fill="currentColor" className="text-xogun-muted">
            {tx("R")}{i}
          </text>
        ))}
        {series.map((s, si) => (
          <g key={si}>
            <polyline fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
              points={s.points.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
            <circle cx={x(s.points.length - 1)} cy={y(s.points[s.points.length - 1])} r="3" fill={s.color} />
          </g>
        ))}
      </svg>
      <figcaption className="flex flex-wrap gap-x-3 gap-y-1 mt-1 text-[11px]">
        {final.map((s, i) => (
          <span key={i} className="flex items-center gap-1 min-w-0">
            <span className="w-2.5 h-0.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
            <span className="truncate max-w-[8rem]">{s.name}</span>
            <span className="font-display font-bold" style={{ color: s.color }}>{s.points[s.points.length - 1]}</span>
          </span>
        ))}
      </figcaption>
    </figure>
  )
}
