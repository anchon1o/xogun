import { ArrowUp, ArrowDown, Eye, EyeOff, X, RotateCcw } from 'lucide-react'
import { tx } from '../../i18n'
import useEscapeKey from '../../hooks/useEscapeKey'
import { confirmDialog } from '../shared/ConfirmHost'

// Plan 48.1: xanela «Personalizar o Inicio»: agochar/amosar e subir/baixar seccións.
export function sectionLabel(id) {
  switch (id) {
    case 'quedadas': return tx("Quedadas do grupo")
    case 'cando': return tx("Marca cando podes")
    case 'levar': return tx("Para levar á quedada")
    case 'dubidas': return tx("Dúbidas antes da quedada")
    case 'explicacions': return tx("Explicacións que faltan")
    case 'ler': return tx("Para ler antes da quedada")
    case 'prestamos': return tx("Préstamos entre nós")
    case 'planner': return tx("Que xogamos?")
    case 'estanoite': return tx("Para esta noite")
    case 'cifras': return tx("Cifras")
    case 'vistos': return tx("Vistos hai pouco")
    case 'prestados': return tx("Prestados")
    case 'valorar': return tx("Valora o que xogaches")
    case 'esquecidos': return tx("Xogos esquecidos")
    case 'novo': return tx("Novo entre os teus")
    case 'reto': return tx("Retos do mes")
    case 'grupos': return tx("Os meus grupos")
    case 'instalar': return tx("Instalar Xōgun")
    case 'ultimos': return tx("Últimos na colección")
    case 'revisar': return tx("Por revisar")
    case 'portadas': return tx("Xogos sen portada")
    case 'ferramentas': return tx("Ferramentas")
    default: return id
  }
}

export default function HomeCustomize({ layout, available, onClose }) {
  useEscapeKey(onClose)
  const { order, hidden, setOrder, toggleHidden, reset, customized } = layout
  const list = order.filter(id => available.has(id))

  const move = (id, dir) => {
    const i = list.indexOf(id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= list.length) return
    const next = [...list]
    ;[next[i], next[j]] = [next[j], next[i]]
    // Volve meter a nova orde nos ocos das seccións dispoñibles (as de admin quedan onde estaban)
    let k = 0
    setOrder(order.map(x => (available.has(x) ? next[k++] : x)))
  }

  const doReset = async () => {
    if (await confirmDialog(tx("Volver ao Inicio de sempre? Vense outra vez todas as seccións na orde de orixe."))) reset()
  }

  const shown = list.filter(id => !hidden.has(id)).length

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal max-w-sm max-h-[88vh] flex flex-col" onClick={e => e.stopPropagation()}
        role="dialog" aria-modal="true" aria-labelledby="home-customize-title">
        <div className="modal-header">
          <h3 id="home-customize-title" className="font-display text-sm text-xogun-accent">{tx("Personalizar o Inicio")}</h3>
          <button onClick={onClose} aria-label={tx("Pechar")} className="p-1.5 -m-1.5"><X size={18} className="text-xogun-muted" /></button>
        </div>
        <div className="px-4 pt-3 pb-2 text-[11px] text-xogun-muted">
          {tx("Agocha o que non uses e sobe o que máis miras. Gárdase neste móbil. Algunhas seccións só saen cando teñen algo.")}
        </div>
        <ul className="px-2 pb-2 overflow-y-auto overscroll-contain flex-1">
          {list.map((id, i) => {
            const off = hidden.has(id)
            const name = sectionLabel(id)
            return (
              <li key={id} className={`flex items-center gap-1 px-2 py-1 rounded-lg ${off ? 'opacity-50' : ''}`}>
                <button type="button" onClick={() => toggleHidden(id)} role="switch" aria-checked={!off}
                  aria-label={off ? tx("Amosar «{0}»", name) : tx("Agochar «{0}»", name)}
                  className={`w-9 h-9 flex items-center justify-center rounded-lg flex-shrink-0 ${off ? 'text-xogun-muted' : 'text-xogun-accent'} hover:bg-xogun-surface`}>
                  {off ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                <span className={`flex-1 min-w-0 text-sm truncate ${off ? 'line-through' : ''}`}>{name}</span>
                <button type="button" onClick={() => move(id, -1)} disabled={i === 0}
                  aria-label={tx("Subir «{0}»", name)}
                  className="w-9 h-9 flex items-center justify-center rounded-lg text-xogun-muted hover:bg-xogun-surface disabled:opacity-25">
                  <ArrowUp size={16} />
                </button>
                <button type="button" onClick={() => move(id, 1)} disabled={i === list.length - 1}
                  aria-label={tx("Baixar «{0}»", name)}
                  className="w-9 h-9 flex items-center justify-center rounded-lg text-xogun-muted hover:bg-xogun-surface disabled:opacity-25">
                  <ArrowDown size={16} />
                </button>
              </li>
            )
          })}
        </ul>
        <div className="modal-footer flex items-center justify-between gap-2">
          <button type="button" onClick={doReset} disabled={!customized}
            className="btn-ghost text-xs flex items-center gap-1.5 disabled:opacity-40">
            <RotateCcw size={14} /> {tx("Como de orixe")}
          </button>
          <span className="text-[11px] text-xogun-muted">{tx("{0} de {1} á vista", shown, list.length)}</span>
          <button type="button" onClick={onClose} className="btn-primary text-sm">{tx("Feito")}</button>
        </div>
      </div>
    </div>
  )
}
