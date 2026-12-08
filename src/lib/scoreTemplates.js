import { tx } from '../i18n'
export const TEMPLATE_PRESETS = [
  {
    name: tx("Xenérico (rondas simples)"),
    scoreSections: [],
  },
  {
    name: 'Catan',
    scoreSections: [
      { id: 'settlements', label: tx("Poboados"), type: 'number' },
      { id: 'cities',      label: tx("Cidades"),  type: 'number' },
      { id: 'roads',       label: tx("Estrada máis longa"), type: 'number' },
      { id: 'army',        label: tx("Exército máis grande"), type: 'number' },
      { id: 'cards',       label: tx("Cartas de desenvolvemento"), type: 'number' },
    ],
  },
  {
    name: 'Ticket to Ride',
    scoreSections: [
      { id: 'routes',    label: tx("Rutas completadas"), type: 'number' },
      { id: 'tickets',   label: tx("Billetes destino"), type: 'number' },
      { id: 'longest',   label: tx("Ruta máis longa (bonus)"), type: 'number' },
    ],
  },
  {
    name: 'Wingspan',
    scoreSections: [
      { id: 'birds',     label: tx("Paxaros"), type: 'number' },
      { id: 'bonus',     label: tx("Cartas bonus"), type: 'number' },
      { id: 'endround',  label: tx("Obxectivos de rolda"), type: 'number' },
      { id: 'eggs',      label: tx("Ovos"), type: 'number' },
      { id: 'food',      label: tx("Comida almacenada"), type: 'number' },
      { id: 'tucked',    label: tx("Cartas gardadas"), type: 'number' },
    ],
  },
]

export function calculateSectionTotal(sectionValues) {
  return Object.values(sectionValues || {}).reduce((sum, v) => sum + (Number(v) || 0), 0)
}
