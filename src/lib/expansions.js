// Plan 27.1: expansións ligadas ao seu xogo base (games.base_game_id)

// Parte do nome antes de «:» (ou « - »): «Marvel United: Tales of Asgard» → «Marvel United»
export function familyName(name) {
  const m = String(name || '').match(/^(.+?)\s*(?::|\s[-–—]\s)/)
  return m ? m[1].trim() : null
}
