import { useEffect, useRef } from 'react'

// Pecha unha xanela coa tecla Escape (teclado de tablet/ordenador).
// Só responde a xanela aberta máis recente e nunca mentres hai un
// confirmDialog aberto (ese xa se pecha só co seu Escape).
// `enabled` = false mentres a xanela está pechada (p. ex. FeedbackButton).
const stack = []

function onKeyDown(e) {
  if (e.key !== 'Escape' || !stack.length) return
  if (document.querySelector('[role="alertdialog"]')) return
  const top = stack[stack.length - 1]
  top.current()
}

export default function useEscapeKey(onClose, enabled = true) {
  const handler = useRef(onClose)
  handler.current = onClose

  useEffect(() => {
    if (!enabled) return
    const entry = handler
    stack.push(entry)
    if (stack.length === 1) window.addEventListener('keydown', onKeyDown)
    return () => {
      const i = stack.indexOf(entry)
      if (i >= 0) stack.splice(i, 1)
      if (!stack.length) window.removeEventListener('keydown', onKeyDown)
    }
  }, [enabled])
}
