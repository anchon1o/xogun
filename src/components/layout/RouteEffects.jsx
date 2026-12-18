import { useEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { tx } from '../../i18n'

// Efectos ao cambiar de páxina (montado unha vez dentro de Layout):
// 1. Ao entrar nunha páxina nova (ligazón, barra inferior…) a pantalla
//    empeza arriba. Antes, desde o fondo do catálogo, «Partidas» abría
//    xa desprazada cara abaixo. Co botón «Atrás» (POP) non se toca: así
//    o navegador pode deixar a páxina onde estaba. Só conta o cambio de
//    ruta, non os filtros da URL (?xogo=…): esas páxinas desprázanse soas
//    ata a partida, sesión ou proposta resaltada.
// 2. O título da pestana (e da app no selector de apps do móbil e no
//    historial) di en que páxina se está: «Partidas · Xōgun».
const TITLES = {
  catalogo:      () => tx("Xogos"),
  ferramentas:   () => tx("Ferramentas"),
  partidas:      () => tx("Partidas"),
  'que-xogamos': () => tx("Que xogamos?"),
  grupos:        () => tx("Grupos"),
  coleccion:     () => tx("Colección"),
  perfil:        () => tx("O meu perfil"),
  amigos:        () => tx("Amigos"),
  estatisticas:  () => tx("Estatísticas"),
  fundas:        () => tx("Fundas"),
  retos:         () => tx("Retos"),
  calendario:    () => tx("Calendario"),
  social:        () => tx("Xogo social"),
  escala:        () => tx("Escala"),
  top10:         () => tx("Top 10"),
  admin:         () => tx("Administración"),
}

export function pageTitle(pathname, appName) {
  const first = pathname.split('/').filter(Boolean)[0]
  const label = first && TITLES[first]?.()
  return label ? `${label} · ${appName}` : appName
}

export default function RouteEffects({ appName }) {
  const { pathname } = useLocation()
  const navType = useNavigationType()
  const prevPath = useRef(pathname)

  useEffect(() => {
    if (prevPath.current === pathname) return
    prevPath.current = pathname
    if (navType !== 'POP') window.scrollTo(0, 0)
  }, [pathname, navType])

  useEffect(() => {
    document.title = pageTitle(pathname, appName)
  }, [pathname, appName])

  // Ao saír do Layout (p. ex. á pantalla de entrar) queda só o nome
  useEffect(() => () => { document.title = appName }, [appName])

  return null
}
