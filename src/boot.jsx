import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'

// Arrinca React. Cárgase desde main.jsx despois do dicionario do idioma,
// para que as constantes traducidas con tx() ao cargar os módulos xa saian no idioma bo.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
