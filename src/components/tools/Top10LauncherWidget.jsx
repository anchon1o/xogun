import { useNavigate } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import { tx } from '../../i18n'

const LAST_CODE_KEY = 'xogun-last-top10-code'
function loadLastCode() { try { return localStorage.getItem(LAST_CODE_KEY) } catch { return null } }

export default function Top10LauncherWidget() {
  const navigate = useNavigate()
  const lastCode = loadLastCode()

  return (
    <div className="text-center py-6 space-y-4">
      <span className="text-4xl">🔟</span>
      <p className="text-xogun-muted text-sm max-w-xs mx-auto">
        {tx("Top 10 — dise unha categoría, todos escriben unha resposta en segredo e o xuíz da rolda ordénaas de mellor a peor. Ábrese nunha pantalla propia, fóra de Ferramentas.")}
      </p>
      {lastCode && (
        <button onClick={() => navigate(`/top10/${lastCode}`)} className="btn-secondary flex items-center gap-1.5 text-xs mx-auto">
          {tx("Continuar sala")} {lastCode}
        </button>
      )}
      <button onClick={() => navigate('/top10')} className="btn-primary flex items-center gap-2 mx-auto">
        <ExternalLink size={15} /> {tx("Abrir Top 10")}
      </button>
    </div>
  )
}
