// Conta única de Cagando: a lóxica común vive en https://cagar.vercel.app/conta.js
export const cagandoLib = () => new Promise((resolve, reject) => {
  if (window.Cagando) return resolve(window.Cagando)
  const s = document.createElement('script')
  s.src = 'https://cagar.vercel.app/conta.js'
  s.onload = () => (window.Cagando ? resolve(window.Cagando) : reject(new Error('conta.js')))
  s.onerror = () => reject(new Error('conta.js'))
  document.head.appendChild(s)
})
