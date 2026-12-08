import { tx } from '../i18n'
export const BUILTIN_TEMPLATES = [
  {
    id: 'builtin-dnd5e',
    name: 'Dungeons & Dragons 5e',
    theme: 'fantasy',
    config: {
      stats: [
        { id: 'str', label: tx("Forza"), abbr: 'FOR' },
        { id: 'dex', label: tx("Destreza"), abbr: 'DES' },
        { id: 'con', label: tx("Constitución"), abbr: 'CON' },
        { id: 'int', label: tx("Intelixencia"), abbr: 'INT' },
        { id: 'wis', label: tx("Sabedoría"), abbr: 'SAB' },
        { id: 'cha', label: tx("Carisma"), abbr: 'CAR' },
      ],
      fields: [
        { id: 'class', label: tx("Clase"), type: 'text' },
        { id: 'race', label: tx("Raza"), type: 'text' },
        { id: 'level', label: tx("Nivel"), type: 'number' },
        { id: 'background', label: tx("Trasfondo"), type: 'text' },
        { id: 'hp', label: tx("Puntos de golpe"), type: 'number' },
        { id: 'ac', label: tx("Clase de armadura"), type: 'number' },
        { id: 'notes', label: tx("Notas / Equipo / Feitizos"), type: 'textarea' },
      ],
    },
  },
  {
    id: 'builtin-generic',
    name: tx("Xenérico (calquera xogo de rol)"),
    theme: 'fantasy',
    config: {
      stats: [
        { id: 'stat1', label: tx("Forza"), abbr: 'FOR' },
        { id: 'stat2', label: tx("Axilidade"), abbr: 'AXI' },
        { id: 'stat3', label: tx("Mente"), abbr: 'MEN' },
      ],
      fields: [
        { id: 'class', label: tx("Clase / Rol"), type: 'text' },
        { id: 'level', label: tx("Nivel"), type: 'number' },
        { id: 'hp', label: tx("Vida"), type: 'number' },
        { id: 'notes', label: tx("Notas / Inventario"), type: 'textarea' },
      ],
    },
  },
  {
    id: 'builtin-vampire',
    name: tx("Vampiro: A Mascarada"),
    theme: 'horror',
    config: {
      stats: [
        { id: 'strength', label: tx("Forza"), abbr: 'FOR' },
        { id: 'dexterity', label: tx("Destreza"), abbr: 'DES' },
        { id: 'charisma', label: tx("Carisma"), abbr: 'CAR' },
        { id: 'manipulation', label: tx("Manipulación"), abbr: 'MAN' },
        { id: 'intelligence', label: tx("Intelixencia"), abbr: 'INT' },
        { id: 'wits', label: tx("Astucia"), abbr: 'AST' },
      ],
      fields: [
        { id: 'clan', label: tx("Clan"), type: 'text' },
        { id: 'generation', label: tx("Xeración"), type: 'text' },
        { id: 'humanity', label: tx("Humanidade"), type: 'number' },
        { id: 'vitae', label: tx("Sangue (Vitae)"), type: 'number' },
        { id: 'notes', label: tx("Notas / Disciplinas / Vínculos"), type: 'textarea' },
      ],
    },
  },
  {
    id: 'builtin-cyberpunk',
    name: tx("Cyberpunk (xenérico sci-fi)"),
    theme: 'scifi',
    config: {
      stats: [
        { id: 'reflexes', label: tx("Reflexos"), abbr: 'REF' },
        { id: 'tech', label: tx("Técnica"), abbr: 'TEC' },
        { id: 'intelligence', label: tx("Intelixencia"), abbr: 'INT' },
        { id: 'will', label: tx("Vontade"), abbr: 'VON' },
      ],
      fields: [
        { id: 'role', label: tx("Rol (Solo, Netrunner, Fixer...)"), type: 'text' },
        { id: 'level', label: tx("Nivel"), type: 'number' },
        { id: 'hp', label: tx("Vida"), type: 'number' },
        { id: 'armor', label: tx("Armadura"), type: 'number' },
        { id: 'notes', label: tx("Notas / Ciberware / Equipo"), type: 'textarea' },
      ],
    },
  },
  {
    id: 'builtin-pbta',
    name: tx("Lixeiro tipo Apocalypse World"),
    theme: 'modern',
    config: {
      stats: [
        { id: 'cool', label: tx("Frialdade"), abbr: 'FRI' },
        { id: 'hard', label: tx("Dureza"), abbr: 'DUR' },
        { id: 'hot', label: tx("Atractivo"), abbr: 'ATR' },
        { id: 'sharp', label: tx("Perspicacia"), abbr: 'PER' },
        { id: 'weird', label: tx("Rareza"), abbr: 'RAR' },
      ],
      fields: [
        { id: 'playbook', label: tx("Arquetipo (Playbook)"), type: 'text' },
        { id: 'harm', label: tx("Dano acumulado"), type: 'number' },
        { id: 'notes', label: tx("Notas / Movementos / Vínculos"), type: 'textarea' },
      ],
    },
  },
]

export const THEME_STYLES = {
  fantasy: { bg: 'from-amber-950/40 to-xogun-card', accent: '#c8a96e', emoji: '🐉' },
  scifi:   { bg: 'from-cyan-950/40 to-xogun-card',  accent: '#6ec8c8', emoji: '🚀' },
  horror:  { bg: 'from-red-950/40 to-xogun-card',   accent: '#c86e6e', emoji: '🕯️' },
  modern:  { bg: 'from-slate-800/40 to-xogun-card',  accent: '#8e6ec8', emoji: '🎭' },
}

export function getThemeStyle(theme) {
  return THEME_STYLES[theme] || THEME_STYLES.fantasy
}
