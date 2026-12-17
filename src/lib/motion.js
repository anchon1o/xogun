// Movemento reducido: se a persoa o pediu no sistema (Accesibilidade →
// «Reducir movemento»), os desprazamentos por código fanse dun salto.
// O CSS (index.css) xa apaga as animacións; isto cobre scrollTo/scrollIntoView.

export function prefersReducedMotion() {
  try {
    return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  } catch { return false }
}

/** 'smooth' ou 'auto' segundo a preferencia do sistema. */
export function scrollBehavior() {
  return prefersReducedMotion() ? 'auto' : 'smooth'
}
