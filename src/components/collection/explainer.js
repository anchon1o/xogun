import { Compass, Target, Package, RotateCw, Flag, Lightbulb } from 'lucide-react'
import { tx, lang } from '../../i18n'

// Estrutura común de todas as explicacións «como se xoga».
// Cada paso: frases curtas, unha por liña («- » ao principio). Nada de parrafadas.
export const GUIDE_SECTIONS = [
  { field: 'guide_theme', label: tx("De que vai"),     icon: Compass,   hint: tx("O universo ou temática, en unha ou dúas frases"), max: 2 },
  { field: 'guide_goal',  label: tx("Obxectivo"),      icon: Target,    hint: tx("Que hai que conseguir e, en resumo, quen gaña"), max: 3 },
  { field: 'guide_setup', label: tx("Preparación"),    icon: Package,   hint: tx("Que se reparte e como se monta a mesa (o que cambia segundo cantos sodes)"), max: 5 },
  { field: 'guide_turn',  label: tx("Como se xoga"),   icon: RotateCw,  hint: tx("As fases ou o que fas na túa quenda, en orde"), max: 5 },
  { field: 'guide_end',   label: tx("Fin e quen gaña"), icon: Flag,     hint: tx("Cando remata e como se decide quen gaña"), max: 4 },
  { field: 'guide_tips',  label: tx("Ollo con…"),      icon: Lightbulb, hint: tx("As regras que sempre se esquecen"), max: 3 },
]

// Texto → lista de frases
export function parseGuide(text) {
  return String(text || '')
    .split('\n')
    .map(l => l.trim().replace(/^([-•*]|\d+[.)])\s+/, ''))
    .filter(Boolean)
}

// Segundos de pantalla para unha diapositiva (lectura cómoda)
export function slideSeconds(slide) {
  const words = slide.items.join(' ').split(/\s+/).filter(Boolean).length
  return Math.max(6, Math.round(words * 0.42 + 2.5))
}

export function explainerSeconds(game) {
  return GUIDE_SECTIONS
    .filter(s => game?.[s.field]?.trim())
    .reduce((acc, s) => acc + slideSeconds({ items: parseGuide(game[s.field]) }), 0)
}

export function hasExplainer(game) {
  return GUIDE_SECTIONS.filter(s => game?.[s.field]?.trim()).length >= 2
}

export function fmtDuration(secs) {
  if (secs < 60) return `${secs} s`
  const m = Math.round(secs / 60)
  return `${m} min`
}

// En castelán, usa as versións *_es das explicacións cando existen (se non, queda o galego).
const LOCALIZABLE = ['guide_theme', 'guide_goal', 'guide_setup', 'guide_turn', 'guide_end', 'guide_tips', 'guide_layout']
export function localizeGuide(game) {
  if (!game || lang !== 'es') return game ? { ...game, guide_lang: 'gl' } : game
  const hasEs = !!game.guide_goal_es?.trim()
  if (!hasEs) return { ...game, guide_lang: 'gl' }
  const g = { ...game, guide_lang: 'es' }
  for (const f of LOCALIZABLE) if (game[`${f}_es`]?.trim()) g[f] = game[`${f}_es`]
  return g
}
