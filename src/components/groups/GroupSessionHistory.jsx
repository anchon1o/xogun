import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { History, Trophy, ChevronDown, CalendarDays } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { tx, locale } from '../../i18n'
import { MatchPhotoThumb } from '../matches/MatchPhoto'
import { SessionMatchList, sessionChampion, fmtMins } from './SessionSummary'

const MAX = 12       // quedadas pasadas que se len (as máis recentes)
const SHOWN = 3      // á vista; o resto con «Ver máis»
const THUMBS = 4     // fotos á vista en cada quedada
const DONE_MS = 6 * 3600 * 1000 // unha quedada pasa ao historial 6 h despois da hora

function fmtDay(iso) {
  try {
    return new Date(iso).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: new Date(iso).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined })
  } catch { return '' }
}

/**
 * Plan 26.1 · «Historial de quedadas» (páxina do grupo): as propostas pechadas cuxa sesión
 * xa pasou, da máis recente á máis antiga, co resumo de cada unha (partidas, tempo, quen
 * gañou máis, fotos) e arriba o total e quen máis gañou en todas. Usa as funcións
 * `session_matches` e `session_match_photos` (sql/cousas-17 e -18): só saen as sesións que
 * podes ver (creaches ou te convidaron). Sen quedadas pasadas non sae nada.
 */
export default function GroupSessionHistory({ groupId, userId }) {
  const [items, setItems] = useState(null)
  const [all, setAll] = useState(false)
  const [open, setOpen] = useState(null)

  useEffect(() => {
    let alive = true
    setItems(null)
    ;(async () => {
      const { data: props, error } = await supabase.from('group_proposals')
        .select('id, title, match_id, closed_at')
        .eq('group_id', groupId).not('match_id', 'is', null)
        .order('closed_at', { ascending: false }).limit(40)
      if (error || !props?.length) { if (alive) setItems([]); return }
      const { data: sessions } = await supabase.from('matches')
        .select('id, planned_at').in('id', props.map(p => p.match_id))
      const byId = Object.fromEntries((sessions || []).map(s => [s.id, s]))
      const now = Date.now()
      const past = props
        .filter(p => byId[p.match_id]?.planned_at && new Date(byId[p.match_id].planned_at).getTime() + DONE_MS <= now)
        .map(p => ({ ...p, planned_at: byId[p.match_id].planned_at }))
        .sort((a, b) => new Date(b.planned_at) - new Date(a.planned_at))
        .slice(0, MAX)
      const full = await Promise.all(past.map(async p => {
        const [m, ph] = await Promise.all([
          supabase.rpc('session_matches', { p_session: p.match_id }),
          supabase.rpc('session_match_photos', { p_session: p.match_id }),
        ])
        if (m.error) return null
        return {
          ...p,
          rows: m.data || [],
          photos: ph.error ? {} : Object.fromEntries((ph.data || []).filter(r => r.photo_url).map(r => [r.id, r.photo_url])),
        }
      }))
      if (alive) setItems(full.filter(Boolean))
    })()
    return () => { alive = false }
  }, [groupId])

  const totals = useMemo(() => {
    if (!items?.length) return null
    const wins = {}
    let matches = 0, mins = 0
    for (const it of items) {
      matches += it.rows.length
      for (const r of it.rows) {
        mins += r.duration_mins || 0
        for (const p of r.players || []) if (p.winner) wins[p.name] = (wins[p.name] || 0) + 1
      }
    }
    const top = Object.entries(wins).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], locale)).slice(0, 3)
    return { matches, mins, top }
  }, [items])

  if (!items?.length) return null
  const shown = all || items.length <= SHOWN + 1 ? items : items.slice(0, SHOWN)

  return (
    <section className="space-y-2" aria-labelledby="group-history">
      <h2 id="group-history" className="font-display text-lg text-xogun-accent flex items-center gap-2">
        <History size={16} aria-hidden="true" /> {tx("Historial de quedadas")}
      </h2>

      <div className="card py-2.5 space-y-1.5">
        <p className="text-sm">
          {items.length === 1 ? tx("1 quedada") : tx("{0} quedadas", items.length)}
          <span className="text-xogun-muted">
            {' · '}{totals.matches === 1 ? tx("1 partida") : tx("{0} partidas", totals.matches)}
            {totals.mins > 0 && ` · ${fmtMins(totals.mins)}`}
          </span>
        </p>
        {totals.top.length > 0 && (
          <p className="text-xs flex items-start gap-1.5">
            <Trophy size={12} className="text-xogun-accent flex-shrink-0 mt-0.5" aria-hidden="true" />
            <span className="min-w-0">
              <span className="text-xogun-muted">{tx("Quen máis gañou:")} </span>
              {totals.top.map(([name, n], i) => (
                <span key={name}>{i > 0 && ', '}<span className={i === 0 ? 'text-xogun-accent font-medium' : ''}>{name}</span> ({n})</span>
              ))}
            </span>
          </p>
        )}
      </div>

      <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 items-start">
        {shown.map(it => {
          const champ = sessionChampion(it.rows)
          const mins = it.rows.reduce((s, r) => s + (r.duration_mins || 0), 0)
          const games = [...new Set(it.rows.map(r => r.game_name).filter(Boolean))]
          const photos = it.rows.map(r => it.photos[r.id] && { id: r.id, url: it.photos[r.id], name: r.game_name }).filter(Boolean)
          const isOpen = open === it.id
          return (
            <li key={it.id} className="card min-w-0 space-y-2 py-3">
              <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-xogun-accent flex items-center gap-1">
                    <CalendarDays size={11} aria-hidden="true" /> <span className="first-letter:uppercase">{fmtDay(it.planned_at)}</span>
                  </p>
                  <p className="text-sm font-medium truncate">{it.title}</p>
                  <p className="text-[11px] text-xogun-muted">
                    {it.rows.length === 0 ? tx("Sen partidas gardadas")
                      : <>{it.rows.length === 1 ? tx("1 partida") : tx("{0} partidas", it.rows.length)}{mins > 0 && ` · ${fmtMins(mins)}`}</>}
                  </p>
                </div>
                <Link to={`/calendario?sesion=${it.match_id}`} className="text-[11px] text-xogun-accent flex-shrink-0 py-1">{tx("Calendario")}</Link>
              </div>

              {champ && (
                <p className="text-[11px] text-xogun-accent flex items-center gap-1">
                  <Trophy size={11} aria-hidden="true" /> {tx("{0} gañou {1} partidas", champ[0], champ[1])}
                </p>
              )}
              {games.length > 0 && !isOpen && (
                <p className="text-[11px] text-xogun-muted truncate">{games.join(' · ')}</p>
              )}
              {photos.length > 0 && !isOpen && (
                <div className="flex gap-1.5">
                  {photos.slice(0, THUMBS).map(p => (
                    <MatchPhotoThumb key={p.id} url={p.url} className="w-14 h-10" alt={tx("Foto da mesa: {0}", p.name || tx("Partida"))} />
                  ))}
                  {photos.length > THUMBS && <span className="text-[11px] text-xogun-muted self-center">+{photos.length - THUMBS}</span>}
                </div>
              )}
              {isOpen && <SessionMatchList rows={it.rows} photos={it.photos} userId={userId} />}
              {it.rows.length > 0 && (
                <button type="button" onClick={() => setOpen(isOpen ? null : it.id)} aria-expanded={isOpen}
                  className="text-xs text-xogun-accent flex items-center gap-1 py-1 -my-1">
                  <ChevronDown size={13} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                  {isOpen ? tx("Ver menos") : tx("Ver as partidas")}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {items.length > SHOWN + 1 && (
        <button type="button" onClick={() => setAll(v => !v)} aria-expanded={all} className="text-sm text-xogun-accent py-1">
          {all ? tx("Ver menos") : tx("Ver anteriores ({0})", items.length - SHOWN)}
        </button>
      )}
    </section>
  )
}
