// Plan 27.1: expansións ligadas ao seu xogo base (games.base_game_id)

// Parte do nome antes de «:» (ou « - »): «Marvel United: Tales of Asgard» → «Marvel United»
export function familyName(name) {
  const m = String(name || '').match(/^(.+?)\s*(?::|\s[-–—]\s)/)
  return m ? m[1].trim() : null
}

// Plan 27.2: agrupar as expansións baixo o seu xogo base nunha lista de xogos.
// Só se agochan as expansións cuxo base tamén está na lista; devolve a lista sen elas
// e un Map baseId → [expansións] (na orde da lista orixinal).
export function groupExpansions(list, getGame = x => x) {
  const ids = new Set(list.map(x => getGame(x)?.id))
  const byBase = new Map()
  const rest = []
  for (const x of list) {
    const baseId = getGame(x)?.base_game_id
    if (baseId && ids.has(baseId)) {
      if (!byBase.has(baseId)) byBase.set(baseId, [])
      byBase.get(baseId).push(x)
    } else rest.push(x)
  }
  return { list: rest, byBase }
}
