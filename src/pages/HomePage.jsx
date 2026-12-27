import { useState, Fragment } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useCollection } from '../hooks/useCollection'
import { useGroups } from '../hooks/useGroups'
import { useGameSession } from '../contexts/GameSessionContext'
import { Library, Wrench, Sparkles, Play, UsersRound, ChevronRight, Package, Camera, SlidersHorizontal } from 'lucide-react'
import Logo from '../components/shared/Logo'
import InstallHint from '../components/shared/InstallHint'
import { tx } from '../i18n'
import { daysSince, LONG_LOAN_DAYS } from '../hooks/useLoanHistory'
import { loanAge } from '../components/collection/LoanHistory'
import GroupReminders from '../components/groups/GroupReminders'
import BringReminder from '../components/groups/BringReminder'
import RuleQuestionsReminder from '../components/groups/RuleQuestionsReminder'
import MissingGuidesReminder from '../components/groups/MissingGuidesReminder'
import ReadBeforeSession from '../components/groups/ReadBeforeSession'
import ForgottenGames from '../components/collection/ForgottenGames'
import RatePlayedGames from '../components/collection/RatePlayed'
import LoanRequests from '../components/collection/LoanRequests'
import GameDetail from '../components/collection/GameDetail'
import NewInCircle from '../components/groups/NewInCircle'
import ChallengeReminder from '../components/groups/ChallengeReminder'
import AvailabilityReminder from '../components/groups/AvailabilityReminder'
import AdminReview from '../components/admin/AdminReview'
import RecentGames from '../components/collection/RecentGames'
import HomeCustomize from '../components/home/HomeCustomize'
import TonightPick from '../components/home/TonightPick'
import { HOME_SECTIONS, useHomeLayout } from '../lib/homeLayout'
import { useMonthMatches, newThisMonth } from '../hooks/useMonthActivity'

const MAX_LOANS = 3 // prestados á vista no Inicio; o resto con «Ver todos»

// Inicio con sesión: un panel útil en vez da portada de dúas metades
function Dashboard({ user, username, isAdmin }) {
  const navigate = useNavigate()
  const { collection, stats } = useCollection(user.id)
  const { groups } = useGroups(user.id)
  const session = useGameSession()
  const [detail, setDetail] = useState(null)
  const [showAllLoans, setShowAllLoans] = useState(false)
  const [customizing, setCustomizing] = useState(false)
  const layout = useHomeLayout()
  // Plan 48.2: actividade deste mes debaixo das cifras
  const monthMatches = useMonthMatches(user.id)
  const monthNew = newThisMonth(collection)
  // Prestados: os que levan máis tempo fóra primeiro
  const loaned = collection.filter(x => x.loaned_to)
    .sort((a, b) => (a.loaned_at || '').localeCompare(b.loaned_at || ''))
  const longLoans = loaned.filter(x => daysSince(x.loaned_at) > LONG_LOAN_DAYS).length
  const noCover = collection.filter(x => x.games && !(x.games.images?.length)).length
  const recent = [...collection]
    .filter(x => x.games && ['owned', 'favorite'].includes(x.status))
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .slice(0, 8)

  const shownLoans = showAllLoans ? loaned : loaned.slice(0, MAX_LOANS)
  // [etiqueta, número, ligazón, liña de debaixo, en vermello]
  const statLinks = [
    [tx("Teño"), stats.owned + stats.favorite, '/catalogo?ver=coleccion',
      monthNew > 0 ? tx("+{0} este mes", monthNew) : null],
    [tx("Partidas"), stats.timesPlayed, '/partidas',
      monthMatches == null ? null : monthMatches === 1 ? tx("1 este mes") : tx("{0} este mes", monthMatches)],
    [tx("Prestados"), stats.loaned, stats.loaned ? '/catalogo?ver=coleccion&estado=prestados' : '/catalogo?ver=coleccion',
      longLoans > 0 ? (longLoans === 1 ? tx("1 atrasado") : tx("{0} atrasados", longLoans)) : null, true],
  ]

  // Seccións do Inicio (orde por defecto P100 en src/lib/homeLayout.js; cada persoa pode
  // agochalas ou cambialas de orde con «Personalizar», Plan 48.1). null = non sae.
  const blocks = {
    quedadas: <GroupReminders groups={groups} userId={user.id} />,
    cando: <AvailabilityReminder groups={groups} userId={user.id} />,
    levar: <BringReminder userId={user.id} collection={collection} />,
    dubidas: <RuleQuestionsReminder userId={user.id} onOpen={setDetail} />,
    explicacions: <MissingGuidesReminder userId={user.id} isAdmin={isAdmin} />,
    ler: <ReadBeforeSession userId={user.id} myName={username} onOpen={setDetail} />,
    prestamos: <LoanRequests userId={user.id} myName={username} onOpen={setDetail} />,
    planner: (
      <button onClick={() => navigate('/que-xogamos')}
        className="w-full rounded-2xl p-4 sm:p-5 text-left bg-gradient-to-br from-xogun-accent/25 to-xogun-accent/5 border border-xogun-accent/40 hover:border-xogun-accent transition-colors flex sm:block items-center gap-3">
        <Sparkles size={26} className="text-xogun-accent sm:mb-2 flex-shrink-0" />
        <span className="block min-w-0">
          <span className="block font-display text-xl sm:text-2xl">{tx("Que xogamos?")}</span>
          <span className="block text-xs sm:text-sm text-xogun-muted mt-0.5 sm:mt-1">{tx("Dime cantos sodes e canto tempo tedes, e propóñovos xogos das vosas coleccións.")}</span>
        </span>
      </button>
    ),
    estanoite: <TonightPick collection={collection} myName={username} onOpen={setDetail} />,
    cifras: (
      <div className="grid grid-cols-3 gap-2">
        {statLinks.map(([label, n, to, sub, subRed]) => (
          <Link key={label} to={to} className="card p-3 text-center hover:border-xogun-accent transition-colors">
            <p className="font-display text-2xl text-xogun-accent">{n}</p>
            <p className="text-[11px] text-xogun-muted">{label}</p>
            {sub && <p className={`text-[10px] mt-0.5 leading-tight ${subRed ? 'text-xogun-red' : 'text-xogun-accent/80'}`}>{sub}</p>}
          </Link>
        ))}
      </div>
    ),
    vistos: <RecentGames onOpen={setDetail} />,
    prestados: loaned.length > 0 ? (
      <section className="card p-4">
        <h2 className="text-sm font-medium mb-2 flex items-center gap-2"><Package size={14} className="text-xogun-accent" /> {tx("Prestados")}</h2>
        {longLoans > 0 && (
          <p className="text-xs text-xogun-red mb-2">
            {longLoans === 1 ? tx("1 leva máis dun mes fóra. Quizais toque pedilo.") : tx("{0} levan máis dun mes fóra. Quizais toque pedilos.", longLoans)}
          </p>
        )}
        <ul className="space-y-0.5">
          {shownLoans.map(x => {
            const late = daysSince(x.loaned_at) > LONG_LOAN_DAYS
            return (
              <li key={x.id}>
                <button type="button" onClick={() => x.games && setDetail(x.games)}
                  className="w-[calc(100%+1rem)] text-sm flex justify-between items-baseline gap-2 -mx-2 px-2 py-1.5 rounded-lg text-left hover:bg-xogun-surface transition-colors">
                  <span className="truncate">{x.games?.name}</span>
                  <span className="text-xs whitespace-nowrap text-right">
                    <span className="text-xogun-muted">{x.loaned_to}</span>
                    {x.loaned_at && <span className={late ? 'text-xogun-red' : 'text-xogun-muted'}> · {loanAge(x.loaned_at)}</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        {loaned.length > MAX_LOANS && (
          <button type="button" onClick={() => setShowAllLoans(v => !v)}
            className="text-xs text-xogun-accent mt-1 py-1.5 -my-0.5">
            {showAllLoans ? tx("Ver menos") : tx("Ver todos ({0})", loaned.length)}
          </button>
        )}
      </section>
    ) : null,
    valorar: <RatePlayedGames userId={user.id} onOpen={setDetail} />,
    esquecidos: <ForgottenGames collection={collection} onOpen={setDetail} />,
    novo: <NewInCircle userId={user.id} groups={groups} collection={collection} onOpen={setDetail} />,
    reto: <ChallengeReminder groups={groups} />,
    grupos: (
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-medium flex items-center gap-2"><UsersRound size={14} className="text-xogun-accent" /> {tx("Os meus grupos")}</h2>
          <Link to="/grupos" className="text-xs text-xogun-accent py-1">{tx("Ver todos")}</Link>
        </div>
        {groups.length === 0 ? (
          <Link to="/grupos" className="card p-4 block text-sm text-xogun-muted hover:border-xogun-accent transition-colors">
            {tx("Crea un grupo coa túa xente de xogo ou únete cun código para ver as súas coleccións.")}
          </Link>
        ) : (
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 snap-x">
            {groups.map(g => (
              <Link key={g.id} to={`/grupos/${g.id}`}
                className="card px-4 py-3 flex-shrink-0 w-[140px] snap-start hover:border-xogun-accent transition-colors">
                <p className="text-xl" aria-hidden="true">{g.emoji || '🎲'}</p>
                <p className="text-sm font-medium truncate">{g.name}</p>
                <p className="text-[11px] text-xogun-muted">{(g.group_members?.length || 0) === 1 ? tx("1 persoa") : tx("{0} persoas", g.group_members?.length || 0)}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    ),
    instalar: <InstallHint />,
    ultimos: (
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-medium flex items-center gap-2"><Library size={14} className="text-xogun-accent" /> {tx("Últimos na colección")}</h2>
          <Link to="/catalogo?ver=coleccion" className="text-xs text-xogun-accent py-1">{tx("Ver colección")}</Link>
        </div>
        {recent.length === 0 ? (
          <Link to="/catalogo" className="card p-4 block text-sm text-xogun-muted hover:border-xogun-accent transition-colors">
            {tx("Aínda non tes xogos. Busca no catálogo e marca os que tes.")}
          </Link>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {recent.map(x => (
              <button key={x.id} type="button" onClick={() => setDetail(x.games)} title={x.games.name}
                aria-label={x.games.name}
                className="aspect-square rounded-lg overflow-hidden bg-xogun-card border border-xogun-border hover:border-xogun-accent transition-colors">
                {x.games.images?.[0]
                  ? <img src={x.games.images[0]} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
                  : <span className="w-full h-full flex items-center justify-center text-[10px] text-center p-1 text-xogun-muted">{x.games.name}</span>}
              </button>
            ))}
          </div>
        )}
      </section>
    ),
    // Plan 44.2: xogos e suxestións pendentes de aprobar
    revisar: isAdmin ? <AdminReview userId={user.id} onOpen={setDetail} /> : null,
    portadas: isAdmin && noCover > 0 ? (
      <Link to="/admin/imaxes" className="card p-4 flex items-center gap-3 hover:border-xogun-accent transition-colors">
        <Camera size={18} className="text-xogun-accent flex-shrink-0" />
        <span className="text-sm flex-1"><b>{noCover}</b> {tx("xogos da túa colección sen portada. Complétaas en ráfaga.")}</span>
        <ChevronRight size={16} className="text-xogun-muted" />
      </Link>
    ) : null,
    ferramentas: (
      <Link to="/ferramentas" className="card p-4 flex items-center gap-3 hover:border-xogun-accent transition-colors">
        <Wrench size={18} className="text-xogun-accent flex-shrink-0" />
        <span className="text-sm flex-1">{tx("Ferramentas: dados, marcadores, temporizador e quendas")}</span>
        <ChevronRight size={16} className="text-xogun-muted" />
      </Link>
    ),
  }
  // Seccións que pode ter esta persoa (as de admin só para admins)
  const available = new Set(HOME_SECTIONS.filter(s => !s.admin || isAdmin).map(s => s.id))
  const visibleIds = layout.order.filter(id => available.has(id) && !layout.hidden.has(id))

  return (
    <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xogun-muted text-sm">{tx("Ola,")}</p>
          <h1 className="font-display text-3xl text-xogun-accent truncate">{username}</h1>
        </div>
        <button type="button" onClick={() => setCustomizing(true)}
          className="flex items-center gap-1.5 text-xs text-xogun-muted hover:text-xogun-accent py-2 px-1 -mr-1 flex-shrink-0"
          aria-label={tx("Personalizar o Inicio")}>
          <SlidersHorizontal size={14} />
          <span>{tx("Personalizar")}</span>
          {layout.customized && <span className="w-1.5 h-1.5 rounded-full bg-xogun-accent" aria-hidden="true" />}
        </button>
      </div>

      {session?.hasActiveSession && (
        <button onClick={() => navigate('/ferramentas')}
          className="card w-full p-4 flex items-center gap-3 text-left border-xogun-green/40 hover:border-xogun-green transition-colors">
          <div className="w-10 h-10 rounded-full bg-xogun-green/20 text-xogun-green flex items-center justify-center flex-shrink-0"><Play size={18} /></div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">{tx("Continuar partida")}</p>
            <p className="text-xs text-xogun-muted truncate">
              {session.game?.name || tx("Sen xogo")} · {session.players.map(p => p.name).join(', ')}
            </p>
          </div>
          <ChevronRight size={16} className="text-xogun-muted" />
        </button>
      )}

      {visibleIds.map(id => <Fragment key={id}>{blocks[id]}</Fragment>)}

      {visibleIds.length === 0 && (
        <button type="button" onClick={() => setCustomizing(true)}
          className="card w-full p-4 text-sm text-xogun-muted text-left hover:border-xogun-accent transition-colors">
          {tx("Agochaches todas as seccións do Inicio. Toca aquí para volver amosar algunha.")}
        </button>
      )}

      {customizing && <HomeCustomize layout={layout} available={available} onClose={() => setCustomizing(false)} />}

      {detail && <GameDetail game={detail} onClose={() => setDetail(null)} canEdit={false} />}
    </div>
  )
}

export default function HomePage() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const username = profile?.display_name || profile?.email?.replace('@xogun.app', '')

  if (user) return <Dashboard user={user} username={username} isAdmin={!!profile?.is_admin} />

  return (
    <div className="fixed inset-0 top-14 flex flex-col md:flex-row">
      {/* Colección block */}
      <button onClick={() => navigate('/catalogo')}
        className="group relative flex-1 flex flex-col items-center justify-center gap-4 border-b md:border-b-0 md:border-r border-xogun-border
                   hover:bg-xogun-card/40 transition-colors duration-300 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b md:bg-gradient-to-r from-xogun-accent/0 to-xogun-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <Library size={56} className="text-xogun-accent relative z-10" strokeWidth={1.5} />
        <div className="text-center relative z-10 px-6">
          <h2 className="font-display text-3xl text-xogun-text mb-2">{tx("Xogos")}</h2>
          <p className="text-xogun-muted text-sm max-w-xs leading-relaxed">
            {tx("Catálogo completo, a túa colección persoal e historial de partidas.")}
          </p>
          {!user && (
            <span className="mt-4 inline-block text-xs text-xogun-muted border border-xogun-border rounded-full px-3 py-1">
              {tx("Require conta para coleccionar")}
            </span>
          )}
        </div>
      </button>

      {/* Centered logo seal */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
        <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-xogun-bg border-2 border-xogun-accent flex items-center justify-center shadow-2xl">
          <Logo size={56} className="md:w-14 md:h-14" />
        </div>
      </div>

      {/* Ferramentas block */}
      <button onClick={() => navigate('/ferramentas')}
        className="group relative flex-1 flex flex-col items-center justify-center gap-4
                   hover:bg-xogun-card/40 transition-colors duration-300 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-l from-xogun-accent/0 to-xogun-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <Wrench size={56} className="text-xogun-accent relative z-10" strokeWidth={1.5} />
        <div className="text-center relative z-10 px-6">
          <h2 className="font-display text-3xl text-xogun-text mb-2">{tx("Ferramentas")}</h2>
          <p className="text-xogun-muted text-sm max-w-xs leading-relaxed">
            {tx("Dados 3D, marcadores, temporizadores e orde de turnos para as túas partidas.")}
          </p>
          <span className="mt-4 inline-block text-xs text-xogun-green border border-xogun-green/30 rounded-full px-3 py-1">
            {tx("Acceso libre")}
          </span>
        </div>
      </button>

      {/* Welcome message, small, top corner */}
      {user && (
        <p className="absolute top-3 left-1/2 -translate-x-1/2 text-xogun-muted text-xs z-20">
          {tx("Benvido,")} <span className="text-xogun-accent">{username}</span>
        </p>
      )}
    </div>
  )
}
