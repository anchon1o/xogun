// Categorías e mecánicas de BGG → as de Xōgun (game_categories / game_mechanics).
// O guión baixo inicial fai que Vercel NON o publique como ruta /api.
// As claves son os nomes en galego gardados na base de datos; os valores, os nomes
// en inglés que usa BGG (categorías, mecánicas e subdominios) ou expresións regulares.

const CATEGORY_MAP = {
  'Abstracto': ['Abstract Strategy', 'Abstract Games'],
  'Aventura': ['Adventure', 'Exploration'],
  'Cooperativo': ['Cooperative Game', 'Cooperative Play'],
  'Deducción': ['Deduction', 'Murder/Mystery'],
  'Económico': ['Economic', 'Industry / Manufacturing'],
  'Estratexia': ['Strategy Games', 'Civilization', 'Territory Building'],
  'Familiar': ['Family Games', "Children's Game", "Children's Games"],
  'Fantasía': ['Fantasy', 'Mythology'],
  'Ficción científica': ['Science Fiction', 'Space Exploration'],
  'Guerra': ['Wargame', 'Wargames', 'World War I', 'World War II', 'Modern Warfare', 'Napoleonic', 'American Civil War', 'Civil War', 'Pike and Shot', 'Vietnam War', 'Korean War'],
  'Historia': ['Ancient', 'Medieval', 'Renaissance', 'Age of Reason', 'Napoleonic', 'Post-Napoleonic', 'American West', 'Prehistoric', 'World War I', 'World War II', 'American Revolutionary War', 'American Civil War', 'American Indian Wars'],
  'Horror': ['Horror'],
  'Natureza': ['Animals', 'Environmental', 'Farming'],
  'Party': ['Party Game', 'Party Games'],
  'Piratas': ['Pirates'],
  'Rol': ['Role Playing'],
  'Trens': ['Trains'],
  'Zombis': ['Zombies'],
}

const MECHANIC_MAP = {
  'Colocación de traballadores': [/^Worker Placement/i],
  'Construción de mazo': ['Deck, Bag, and Pool Building', 'Deck Building', 'Deck / Pool Building'],
  'Control de territorios': ['Area Majority / Influence', 'Area Control / Area Influence'],
  'Cooperativo': ['Cooperative Game', 'Cooperative Play'],
  'Dados': ['Dice Rolling', 'Dice'],
  'Deducción': ['Deduction', 'Hidden Roles', 'Traitor Game'],
  'Draft': ['Open Drafting', 'Closed Drafting', 'Card Drafting'],
  'Fuga': [/escape room/i],
  'Xestión de recursos': ['Income', 'Market', 'Resource to Move', 'Contracts', 'Increase Value of Unchosen Resources', 'Trading'],
  'Movemento en reixa': ['Grid Movement', 'Square Grid', 'Hexagon Grid'],
  'Programación de ordes': ['Programmed Movement'],
  'Push your luck': ['Push Your Luck', 'Press Your Luck'],
  'Rol': ['Role Playing', 'Narrative Choice / Paragraph'],
  'Ruta/Rede': ['Network and Route Building', 'Route/Network Building'],
  'Subasta': [/^Auction/i],
  'Toma e dá': ['Take That'],
  'Trivia': ['Trivia'],
  'Votación': ['Voting'],
  'Xogo de cartas': ['Card Game'],
  'Xogo de figuras': ['Miniatures'],
}

// Nomes de BGG dun item de geekitems (categorías, mecánicas, subdominios e familias)
function tagNamesFrom(item) {
  const links = item?.links || {}
  const keys = ['boardgamecategory', 'boardgamemechanic', 'boardgamesubdomain', 'boardgamefamily']
  const out = []
  for (const k of keys) for (const x of (links[k] || [])) if (x?.name) out.push(String(x.name).replace(/&amp;/g, '&').trim())
  return out
}

function matches(names, patterns) {
  return patterns.some(p => p instanceof RegExp
    ? names.some(n => p.test(n))
    : names.some(n => n.toLowerCase() === p.toLowerCase()))
}

// names: nomes de BGG; rows: [{ id, name }] de game_categories ou game_mechanics
function mapIds(names, rows, map) {
  const ids = []
  for (const r of rows || []) {
    const patterns = map[r.name]
    if (patterns && matches(names, patterns)) ids.push(r.id)
  }
  return ids.sort((a, b) => a - b)
}

// Devolve { category_ids, mechanic_ids } a partir dos nomes de BGG, lendo as listas da base de datos
async function bggTagsToIds(admin, names) {
  const [{ data: cats }, { data: mechs }] = await Promise.all([
    admin.from('game_categories').select('id, name'),
    admin.from('game_mechanics').select('id, name'),
  ])
  return {
    category_ids: mapIds(names, cats, CATEGORY_MAP),
    mechanic_ids: mapIds(names, mechs, MECHANIC_MAP),
  }
}

module.exports = { tagNamesFrom, bggTagsToIds, CATEGORY_MAP, MECHANIC_MAP }
