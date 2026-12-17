// Para bloques que se abren cun toque pero levan botóns dentro (tarxetas de xogo,
// filas de avisos, cancións): non poden ser <button> (non se aniñan botóns), así
// que se fan accesibles co teclado: Tab chega a eles e Intro ou Espazo os abre.
// Só reacciona se a tecla se preme no propio bloque, non nun botón de dentro.
export function clickableProps(onActivate) {
  return {
    tabIndex: 0,
    'data-clickable': '',
    onClick: onActivate,
    onKeyDown: e => {
      if (e.target !== e.currentTarget) return
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onActivate(e)
      }
    },
  }
}
