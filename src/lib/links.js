// Plan 46.1: ligazóns dos avisos da campá ao elemento concreto (non á páxina xeral).
// GamesPage abre a ficha con ?xogo=, Perfil resalta un envío con ?envio=.
export function gameLink(gameId) {
  return gameId ? `/catalogo?xogo=${gameId}` : '/catalogo'
}

export function feedbackLink(feedbackId) {
  return feedbackId ? `/perfil?envio=${feedbackId}` : '/perfil'
}

export function collectionLink(userId) {
  return userId ? `/coleccion/${userId}` : '/amigos'
}
