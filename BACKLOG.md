# BACKLOG — Xōgun

> Rexistro de melloras, ideas e bugs. Complementa o feedback que chega desde a app (Admin → Feedback).
> Estados: 🔵 Idea · 🟡 Pendente · 🟠 En progreso · 🧪 Feito, sen probar · ✅ Feito · ❌ Descartado

---

## 🐛 Bugs e débeda detectados

| # | Descrición | Estado | Notas |
|---|---|---|---|
| B01 | Escala: nos resultados só se ve a posición propia, non a do resto | 🟡 Pendente | `useWavelengthGame` só carga `myGuess`; hai que cargar todas as `wavelength_guesses` da rolda ao entrar en `results` |
| B02 | Escala e Top 10 usan `confirm()` nativo ao eliminar a partida | 🟡 Pendente | Substituír por modal propio, como en MusicWidget |
| B03 | `supabase-schema.sql` e `migration-ALL.sql` non inclúen wavelength, feedback nin top10 | ✅ | Substituídos por `sql/cousas-1..4` |
| B04 | Verificar se existe a función `wavelength_guess_avg()` | ❌ | Ningún código a usa |
| B05 | Verificar que a clave `tools_enabled` existe en `app_config` | ✅ | Créase en `cousas-1` |
| B06 | `/api/bgg-bulk-sync` non existe pero AdminBggSync chámao | 🟡 Pendente | Crear a función (con `BGG_TOKEN`) |
| B07 | A API de BGG esixe token desde 2025 | 🟡 Pendente | `bgg-import.js` xa usa `BGG_TOKEN` se existe; falta rexistrar a app en boardgamegeek.com/applications |

---

## ⭐ Propostas

| # | Proposta | Esforzo | Estado | Notas |
|---|---|---|---|---|
| P01 | Exportar CSV en GamesPage e StatsPage | Baixo | 🧪 | |
| P02 | Contador +/− de veces xogado nas tarxetas | Baixo | 🧪 | Só visible en modo colección |
| P03 | Modal propio en vez de `confirm()` en MusicWidget | Baixo | 🧪 | Ver B02 para o resto |
| P04 | Paxinación "Cargar máis" no catálogo | Medio | 🧪 | 60 por páxina |
| P05 | `ErrorBoundary` por widget en ToolsPage | Medio | 🧪 | |
| P06 | Sistema de feedback in-app | Alto | 🧪 | Táboa `feedback`, botón flotante, perfil, `/admin/feedback` |
| P07 | Top 10 — xogo party con xuíz rotativo | Medio | 🧪 | `/top10`, mín. 3 xogadores |
| P08 | Verificar o comparador de xogos | Baixo | 🟡 Revisar | `GameCompareModal` existe |
| P09 | PWA instalable | Alto | 🔵 | Push reais, audio en 2º plano |
| P10 | Modo torneo | Alto | 🔵 | Sobre o historial de partidas |
| P11 | Recomendacións | Medio | 🔵 | Heurística por categorías/mecánicas |
| P12 | Exportar calendario a `.ics` | Baixo | 🔵 | |
| P13 | Multi-comunidade | Moi alto | 🔵 | Decidir si/non antes de P14 |
| P14 | Mercado de plantillas comunitarias | Alto | 🔵 | |
| P15 | Top 10: permitir engadir categorías propias desde a sala ou o admin | Baixo | 🔵 | Agora hai 25 fixas en `top10_prompts` |
| P16 | Panel Admin → Usuarios: crear, cambiar contrasinal (xerar e copiar), activar/desactivar, eliminar con modal | Medio | 🧪 | APIs protexidas con `requireAdmin` |
| P17 | Migración a Supabase cousas (esquema `xogun`) con datos recuperados da base antiga (68 imaxes, valoracións) | Medio | 🧪 | |

---

## ✅ Feito e despregado

| Feito | Data |
|---|---|
| Widget Escala en Ferramentas + páxina `/escala` + hook + SQL | Ago 2026 |
| AdminBggSync (ruta + menú) | Ago 2026 |
| Notas de partida persistentes en localStorage | Ago 2026 |
| Bug presets aplicados sempre | Ago 2026 |

---

*Cando probes algo marcado 🧪, pásao a ✅ ou abre un bug. Ao iniciar sesión con Claude, pega este ficheiro xunto co PROJECT_CONTEXT.md.*
