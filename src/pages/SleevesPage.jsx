import { useMemo } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useCollection } from '../hooks/useCollection'
import { sleeveShopping, sleeveName, sizeLabel } from '../lib/sleeves'
import { Layers, HelpCircle } from 'lucide-react'
import { tx } from '../i18n'

// Lista da compra de fundas para os xogos que tes
export default function SleevesPage() {
  const { user } = useAuth()
  const { collection, loading } = useCollection(user?.id)
  const owned = useMemo(() => collection.filter(e => ['owned', 'favorite'].includes(e.status) && e.games).map(e => e.games), [collection])
  const { sizes, unknown } = useMemo(() => sleeveShopping(owned), [owned])
  const withData = owned.filter(g => g.sleeves?.length).length
  const total = sizes.reduce((a, s) => a + s.count, 0)

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="section-title flex items-center gap-2"><Layers size={20} /> {tx("Fundas")}</h1>
        <p className="text-sm text-xogun-muted mt-1">
          {loading ? tx("Cargando…") : tx("Sabemos as fundas de {0} dos teus {1} xogos. Engade as que faltan dende «Editar ficha».", withData, owned.length)}
        </p>
      </div>

      {sizes.length > 0 && (
        <div className="card">
          <div className="flex items-baseline justify-between mb-3">
            <p className="label">{tx("Que mercar")}</p>
            <p className="text-xs text-xogun-muted">{total} {tx("fundas en total")}</p>
          </div>
          <ul className="space-y-3">
            {sizes.map(s => (
              <li key={`${s.w}x${s.h}`} className="border-b border-xogun-border last:border-0 pb-3 last:pb-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-medium">{sizeLabel(s)} <span className="text-xs text-xogun-muted">{sleeveName(s.w, s.h) || ''}</span></p>
                  <p className="font-display text-xl text-xogun-accent">{s.count}</p>
                </div>
                <p className="text-[11px] text-xogun-muted mt-0.5">{s.games.map(g => `${g.name} (${g.count})`).join(' · ')}</p>
              </li>
            ))}
          </ul>
          <p className="text-[10px] text-xogun-muted mt-3">{tx("As medidas son as das cartas; a funda adoita ser uns 2–3 mm máis grande. Mira a táboa do fabricante.")}</p>
        </div>
      )}

      {unknown.length > 0 && (
        <div className="card">
          <p className="label mb-2 flex items-center gap-1"><HelpCircle size={12} /> {tx("Sabemos cantas cartas, pero non a medida")}</p>
          <ul className="text-sm space-y-1">
            {unknown.map((u, i) => <li key={i}>{u.game}: <span className="text-xogun-muted">{u.count} cartas{u.label ? ` (${u.label.replace(/\s*\(medida por confirmar\)/, '')})` : ''}</span></li>)}
          </ul>
          <p className="text-[10px] text-xogun-muted mt-2">{tx("Mide unha carta coa regra e engádea na ficha («110 63.5x88»).")}</p>
        </div>
      )}
    </div>
  )
}
