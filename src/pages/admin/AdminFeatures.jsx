import { useAppConfig } from '../../contexts/AppConfigContext'
import { tx } from '../../i18n'

function Toggle({ label, description, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-xogun-border last:border-0">
      <div>
        <p className="text-sm font-medium text-xogun-text">{label}</p>
        {description && <p className="text-xogun-muted text-xs mt-0.5">{description}</p>}
      </div>
      <button onClick={() => onChange(!checked)} type="button" role="switch" aria-checked={!!checked} aria-label={label}
        className={`relative w-12 h-7 rounded-full transition-colors flex-shrink-0 shrink-0 ${checked ? 'bg-xogun-accent' : 'bg-xogun-border'}`}>
        <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
      </button>
    </div>
  )
}

export default function AdminFeatures() {
  const { config, updateConfig } = useAppConfig()

  function updateFeature(key, value) {
    updateConfig('features', { ...config.features, [key]: value })
  }
  function updateTool(key, value) {
    updateConfig('tools_enabled', { ...config.tools_enabled, [key]: value })
  }

  const features = config.features || {}
  const tools = config.tools_enabled || {}

  return (
    <div className="space-y-6">
      <h2 className="font-display text-xl text-xogun-accent">{tx("Funcionalidades")}</h2>

      <div className="card">
        <h3 className="font-medium text-sm text-xogun-muted uppercase tracking-wider mb-2">{tx("Colección e catálogo")}</h3>
        <Toggle label={tx("Catálogo público")} description={tx("Calquera pode ver o catálogo sen iniciar sesión")}
          checked={features.catalog_public} onChange={v => updateFeature('catalog_public', v)} />
        <Toggle label={tx("Coleccións públicas")} description={tx("Os usuarios poden facer as súas coleccións visibles")}
          checked={features.collections_public} onChange={v => updateFeature('collections_public', v)} />
        <Toggle label={tx("Lista de desexos")} description={tx("Os usuarios poden marcar xogos que queren ter")}
          checked={features.wishlist} onChange={v => updateFeature('wishlist', v)} />
        <Toggle label={tx("Importación de BGG")} description={tx("Permite importar colecciones desde BoardGameGeek")}
          checked={features.bgg_import} onChange={v => updateFeature('bgg_import', v)} />
        <Toggle label={tx("Moderación de xogos")} description={tx("Os xogos novos requiren aprobación do admin")}
          checked={features.game_moderation} onChange={v => updateFeature('game_moderation', v)} />
      </div>

      <div className="card">
        <h3 className="font-medium text-sm text-xogun-muted uppercase tracking-wider mb-2">{tx("Partidas")}</h3>
        <Toggle label={tx("Historial de partidas")}
          checked={features.match_history} onChange={v => updateFeature('match_history', v)} />
        <Toggle label={tx("Partidas planificadas")} description={tx("Permite crear quedadas e eventos futuros")}
          checked={features.planned_matches} onChange={v => updateFeature('planned_matches', v)} />
        <Toggle label={tx("Logros")}
          checked={features.achievements} onChange={v => updateFeature('achievements', v)} />
        <Toggle label={tx("Plantillas de marcador")}
          checked={features.score_templates} onChange={v => updateFeature('score_templates', v)} />
      </div>

      <div className="card">
        <h3 className="font-medium text-sm text-xogun-muted uppercase tracking-wider mb-2">{tx("Ferramentas")}</h3>
        <Toggle label={tx("Ferramentas públicas")} description={tx("Calquera pode usar as ferramentas sen conta")}
          checked={features.tools_public} onChange={v => updateFeature('tools_public', v)} />
        <Toggle label={tx("🎲 Dados 3D")}       checked={tools.dice}             onChange={v => updateTool('dice', v)} />
        <Toggle label={tx("🏆 Marcador")}        checked={tools.scoreboard}       onChange={v => updateTool('scoreboard', v)} />
        <Toggle label={tx("⏱️ Temporizador")}    checked={tools.timer}            onChange={v => updateTool('timer', v)} />
        <Toggle label={tx("🔄 Orde de turnos")}  checked={tools.turns}            onChange={v => updateTool('turns', v)} />
        <Toggle label={tx("🎴 Repartidor de roles")} checked={tools.role_dealer}  onChange={v => updateTool('role_dealer', v)} />
        <Toggle label={tx("🏦 Banco de recursos")}   checked={tools.resource_bank} onChange={v => updateTool('resource_bank', v)} />
        <Toggle label={tx("🎯 Contador de obxectivos")} checked={tools.objective_counter} onChange={v => updateTool('objective_counter', v)} />
        <Toggle label={tx("📝 Notas de partida")} checked={tools.match_notes} onChange={v => updateTool('match_notes', v)} />
        <Toggle label={tx("👥 Xerador de equipos")} checked={tools.team_generator} onChange={v => updateTool('team_generator', v)} />
        <Toggle label={tx("🔊 Botonera de sons")} checked={tools.soundboard} onChange={v => updateTool('soundboard', v)} />
        <Toggle label={tx("📜 Follas de personaxe")} checked={tools.character_sheet} onChange={v => updateTool('character_sheet', v)} />
        <Toggle label={tx("🐺 Xogo social (acceso rápido)")} checked={tools.social_game_launcher} onChange={v => updateTool('social_game_launcher', v)} />
        <Toggle label={tx("🎰 Selector de xogador inicial")} checked={tools.first_player} onChange={v => updateTool('first_player', v)} />
        <Toggle label={tx("📅 Planificador de sesión")} checked={tools.session_planner} onChange={v => updateTool('session_planner', v)} />
        <Toggle label={tx("🎵 Reprodutor de música")} checked={tools.music} onChange={v => updateTool('music', v)} />
      </div>

      <div className="card">
        <h3 className="font-medium text-sm text-xogun-muted uppercase tracking-wider mb-2">{tx("Sistema")}</h3>
        <Toggle label={tx("🚧 Modo mantemento")} description={tx("Bloquea o acceso á app para usuarios non-admin, amosando unha pantalla de aviso")}
          checked={config.maintenance_mode === true} onChange={v => updateConfig('maintenance_mode', v)} />
      </div>
    </div>
  )
}
