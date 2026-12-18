# BACKLOG — Xōgun

> Rexistro de melloras, ideas e bugs. Complementa o feedback que chega desde a app (Admin → Feedback).
> Estados: 🔵 Idea · 🟡 Pendente · 🟠 En progreso · 🧪 Feito, sen probar · ✅ Feito · ❌ Descartado

---

## 🐛 Bugs e débeda detectados

| # | Descrición | Estado | Notas |
|---|---|---|---|
| B01 | Escala: nos resultados só se ve a posición propia, non a do resto | 🧪 | `useWavelengthGame` carga todas as `wavelength_guesses` da rolda (`guesses`); resultados de todos e «✓ Respondeu» na lista (M6) |
| B02 | Escala e Top 10 usan `confirm()` nativo ao eliminar a partida | 🧪 | Toda a app usa agora `confirmDialog` |
| B03 | `supabase-schema.sql` e `migration-ALL.sql` non inclúen wavelength, feedback nin top10 | ✅ | Substituídos por `sql/cousas-1..4` |
| B04 | Verificar se existe a función `wavelength_guess_avg()` | ❌ | Ningún código a usa |
| B05 | Verificar que a clave `tools_enabled` existe en `app_config` | ✅ | Créase en `cousas-1` |
| B06 | `/api/bgg-bulk-sync` non existe pero AdminBggSync chámao | ❌ | Decidido non usar a API de BGG: retirados AdminBggSync, bgg-import e bgg-bulk-sync |
| B07 | A API de BGG esixe token desde 2025 | ❌ | Non se usa a API de BGG |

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
| P08 | Verificar o comparador de xogos | Baixo | 🧪 | Plan 1.5 |
| P09 | PWA instalable | Alto | 🧪 | Instalable e abre sen rede (Plan 2.1) e aviso «Instalar» no inicio (2.2). Push reais e audio en 2º plano: fóra do plan |
| P10 | Modo torneo | Alto | 🧪 | Plan 6.1 clasificación e 6.2 torneos (`cousas-11`) |
| P11 | Recomendacións | Medio | 🧪 | Plan 3.1: familia, notas compartidas, perfil e categorías/mecánicas cando as haxa |
| P12 | Exportar calendario a `.ics` | Baixo | 🧪 | Botón por sesión en `/calendario` (aviso 2 h antes) |
| P13 | Multi-comunidade | Moi alto | 🔵 | Decidir si/non antes de P14 |
| P14 | Mercado de plantillas comunitarias | Alto | 🔵 | |
| P15 | Top 10: permitir engadir categorías propias desde a sala ou o admin | Baixo | 🔵 | Agora hai 25 fixas en `top10_prompts` |
| P16 | Panel Admin → Usuarios: crear, cambiar contrasinal (xerar e copiar), activar/desactivar, eliminar con modal | Medio | 🧪 | APIs protexidas con `requireAdmin` |
| P18 | Valoracións propias 1–10 sen ter o xogo e «Media Xōgun» en tarxetas, listas, ficha e comparador | Medio | 🧪 | `game_ratings`, `cousas-5` |
| P19 | Foto da caixa desde o móbil (ficha, formulario e Admin → Imaxes) | Medio | 🧪 | Bucket `xogun-capas` |
| P20 | Guía rápida na ficha (preparación, turno, fin de partida) | Medio | 🧪 | `cousas-6`, `QuickGuide`, botón Guía en Ferramentas |
| P22 | Ferramentas lembran a partida (recarga, bloqueo, cambio de ferramenta) e pantalla acesa | Medio | 🧪 | `useToolState`, `useWakeLock` |
| P23 | Partidas visibles para todos os que xogaron | Baixo | 🧪 | `cousas-6` |
| P25 | «Que xogamos?»: plan por persoas, tempo, quen leva xogos e tipo; programa para días longos, dúas mesas, gardar como lista e copiar para o grupo | Medio | 🧪 | `/que-xogamos` |
| P26 | Vídeo «como se xoga» dentro da ficha e botón de buscar en YouTube | Baixo | 🧪 | `VideoEmbed` en `QuickGuide` |
| P27 | Préstamos de xogos (a quen e desde cando) e historial | Baixo | 🧪 | `cousas-7`, `cousas-13` (Plan 9.1) |
| P28 | Ordenar catálogo e colección (nome, media Xōgun, duración, recentes) | Baixo | 🧪 | |
| P29 | Grupos de colegas con código de 6 letras; ludoteca combinada; «Só amigos» inclúe compañeiros de grupo | Medio | 🧪 | `cousas-8`, `/grupos` |
| P30 | Ver a colección doutra persoa (`/coleccion/:id`), con «Ti tamén» | Baixo | 🧪 | |
| P31 | Explicación «como se xoga» en 6 pasos tipo historias, con voz | Medio | 🧪 | `ExplainerPlayer`; 5 exemplos (Azul, Dixit, The Mind, Just One, Codenames) |
| P32 | Ficha nova: pantalla completa no móbil, 2 columnas en tablet/ordenador, pestanas Xogar/Notas/Partidas/Info | Medio | 🧪 | |
| P33 | Estatísticas por xogo (partidas, quen gaña máis, récord, duración media) | Baixo | 🧪 | `useGameStats` |
| P34 | Menú inferior no móbil e tarxetas táctiles (botóns visibles sen rato) | Medio | 🧪 | Feito en nov 2026 (barra inferior e botóns visibles sen hover) |
| P35 | Engadir moitos xogos dunha vez: selección múltiple, pegar lista/CSV, «eu tamén o teño» | Medio | 🧪 | Plan 1.4, 8.1 e 8.2 |
| P24 | Escáner de códigos de barras con táboa propia `game_barcodes` | Medio | 🧪 Plan 1.1–1.3 | Sen BGG: vincular código ↔ xogo a man a primeira vez |
| P21 | Quitar do menú Xogo social, Escala, Top 10 e Retos | Baixo | 🧪 | Retos fóra do menú; lanzadores desactivados en `cousas-5` |
| P17 | Migración a Supabase cousas (esquema `xogun`) con datos recuperados da base antiga (68 imaxes, valoracións) | Medio | 🧪 | |

---

## 🗺️ Plan de traballo (decidido por Antonio, dec 2026)

Orde: **1 Colección → 2 Ferramentas para a partida → 3 Organizar a que xogar**. A tarefa diaria fai o primeiro paso pendente (⬜) da fase activa, márcao ✔️ aquí e pasa ao seguinte. Os contidos das fichas (guías, vídeos, regras, fundas) complétaos á parte a tarefa horaria «completar xogos».

**Fase 1 · Colección**
- ✔️ 1.0 Comprobar Supabase: `cousas-6`, `-7`, `-8` e `-9` xa están aplicados (dec 2026)
- ✔️ 1.1 Escáner, base de datos: `sql/cousas-10-codigos-de-barras.sql` (táboa `game_barcodes` código ↔ xogo), aplicado en Supabase (dec 2026)
- ✔️ 1.2 Escáner, interface (P24, `BarcodeScan.jsx`, pestana «Escanear»): botón «Escanear» en Engadir xogo. Cámara con `BarcodeDetector` (Chrome/Android); se o navegador non o ten (iPhone), escribir os números. Código coñecido → ficha e «Engadir á miña colección»; descoñecido → buscar o xogo no catálogo e vincular (insert en `game_barcodes`)
- ✔️ 1.3 Escáner na ficha (`GameBarcodes.jsx`, pestana Info): ver os códigos gardados, «Vincular» coa cámara ou os números; se o código xa é doutro xogo, quen o vinculou ou un admin pode «Movelo a este xogo»; lapis para corrixir os números (dec 2026)
- ✔️ 1.4 «Eu tamén o teño» cun toque (`AlsoHaveButton`, botón «+ Teño» na tarxeta) na ludoteca do grupo e na colección doutra persoa; se o tiñas como Quero/Favorito pasa a Teño. «Ti tamén» e «en común» contan só os «Teño» (dec 2026)
- ✔️ 1.5 Comparador (P08) revisado: xa non descarga o catálogo enteiro en cada letra; pantalla completa no móbil sen táboa ancha (etiqueta enriba, un valor por columna); resalta a mellor Media Xōgun e as categorías/mecánicas en común; botóns de quitar grandes e con aria-label; Escape pecha (dec 2026)

**Fase 2 · Ferramentas para a partida**
- ✔️ 2.1 PWA instalable (P09, sen push): `public/manifest.webmanifest`, iconas 192/512/maskable e apple-touch-icon (casco centrado) en `public/icons/`, `theme-color` e metas de iPhone, `public/sw.js` (páxinas: primeiro a rede; `/assets/`: caché e limpeza da versión vella en cada despregue; nunca `/api` nin outros dominios). Rexístrase desde `index.html`, non en localhost (dec 2026)
- ✔️ 2.2 Aviso «Instalar Xōgun» discreto no inicio (`InstallHint.jsx` no panel): Android/Chrome usa `beforeinstallprompt` (capturado en `index.html` antes de que monte React); iPhone/iPad amosa «Compartir → Engadir á pantalla de inicio». Non sae se xa se abre como app; a X escóndeo 30 días (dec 2026)
- ✔️ 2.3 Editor de guías con vista previa en directo (`GuidePreview.jsx` en `GameForm`): a pantalla do paso que se edita vese ao lado (tablet/ordenador, fiado ao desprazar) ou debaixo do paso (móbil), coa mesma ilustración e frases; «Ver desde aquí» e «Ver toda» abren o ExplainerPlayer co texto sen gardar (dec 2026)
- ✔️ 2.4 Editor das explicacións en castelán no mesmo editor (`GameForm`): pestanas GL/ES (punto = ten texto), cada pestana edita os seus campos (`guide_*` / `guide_*_es`, tamén a disposición); a vista previa, a duración e «Ver toda» usan o idioma da pestana (voz en castelán); «Copiar o galego para traducilo» enche só os pasos baleiros; aviso se falta o «Obxectivo» en castelán (sen el amósase o galego). Por defecto abre na pestana do idioma da app (dec 2026)

**Fase 3 · Organizar a que xogar**
- ✔️ 3.1 Recomendacións (P11) na ficha (`GameRecommendations.jsx`, ao final da pestana Xogar): «Se che gusta este…» con ata 8 xogos en fila lateral. Sinais: mesma familia («Flip 7» ↔ «Flip 7: With a Vengeance»), mecánicas/categorías en común, «a quen lle gusta este tamén lle gusta» (notas ≥ 7 das mesmas persoas) e perfil parecido (complexidade ±0,5, duración, xogadores); a Media Xōgun empurra os ben valorados. Expansións só se son da mesma familia. Tocar un abre a súa ficha e «Volver» regresa (dec 2026). **Ollo:** no catálogo ningún xogo ten aínda categorías nin mecánicas, así que hoxe recomenda por familia, notas e perfil
- ✔️ 3.2 «Que xogamos?»: etiqueta «✨ Sen estrear» nos xogos que ninguén dos escollidos marcou como xogado (`times_played`) nin teñen partida rematada visible, e filtro «Só sen estrear» xunto ao tipo de xogo (dec 2026)
- ❌ 3.3 Subscrición ao calendario (enlace .ics que se actualiza só): Antonio deixou a decisión a Claude (dec 2026) → non se fai polo de agora. O botón «Engadir ao meu calendario» de cada sesión xa o cobre e un enlace secreto por usuario engade risco (quen o teña ve as túas quedadas) para pouco beneficio nun grupo pequeno

**Fase 4 · Na mesa** (aprobada: Antonio deixou a decisión a Claude, dec 2026)
- ✔️ 4.0 Cor de acento con opacidade: en `tailwind.config.js` as cores `xogun-*` con `var(--…)` pasan por `withAlpha()`, que xera `color-mix(in srgb, var(--…) N%, transparent)` cando a clase leva `/N` (bg-xogun-accent/10, border-xogun-accent/30, degradados…) e a variable tal cal se non. Agora vense os fondos e bordos dourados tinguidos que o deseño xa pedía (chips, avisos, botóns activos). Comprobado a 390×844 (dec 2026)
- ✔️ 4.1 Marcador → botón «Rematar partida» (`FinishMatchModal` en `ScoreWidget`): xogo da sesión, duración en minutos desde o inicio da sesión (`startedAt` no contexto; editable), xogadores ordenados por puntos e gañador = máis puntos, cambiable tocando (varios ou ningún). Garda `matches` (finished, started_at, finished_at, duration_mins, scores) + `match_players`; se era unha partida retomada, péchaa e actualiza os seus xogadores. Suma +1 a `times_played` se o xogo está na túa colección. **Límite:** só a túa colección (RLS); os xogadores da sesión son nomes, non contas (dec 2026)
- ✔️ 4.2 Despois de gardar (`ScoreWidget`): aviso «Partida gardada · xogo» co gañador e dous botóns: «Outra partida» (mesmos xogadores, marcador a cero, a duración conta desde ese momento con `score.startedAt`) e «Ver en Partidas» (`/partidas?partida=<id>`: a partida sae resaltada e a pantalla baixa ata ela). Mentres o aviso está, escóndense «Rematar» e «Gardar e continuar» para non gardala dúas veces; a X ou «Reiniciar» quítano. Lémbrase ao recargar (`useToolState`). Comprobado a 390×844 (dec 2026)

**Fase 5 · Despois da partida** (proposta en P59; Antonio deixou as decisións a Claude, dec 2026)
- ✔️ 5.1 Editar e eliminar unha partida gardada (`EditMatchModal`, lapis en cada partida de Partidas, só quen a creou): data, duración, puntos, gañadores (copa), nome dos convidados e notas (as notas vense tamén na tarxeta). «Eliminar» pide confirmación con confirmDialog; as veces xogado da colección non se tocan. Comprobado a 390×844 (dec 2026)
- ✔️ 5.2 Partidas: dous selectores «Todos os xogos» / «Todas as persoas» (con número de partidas, ordenados por uso) e resumo arriba das partidas rematadas que se ven: total, tempo xogado, xogo máis xogado e vitorias de cada persoa (vitorias/partidas). «Quitar filtros». O Exportar CSV leva só o filtrado. Comprobado a 390×844 (dec 2026)
- ✔️ 5.3 Ligazóns ficha ↔ Partidas: en Partidas o nome do xogo abre a súa ficha; na ficha → pestana Partidas cada «Última partida» leva a Partidas filtrada por ese xogo e coa partida resaltada (`?xogo=<id>&partida=<id>`), e «Ver todas en Partidas» abre o historial filtrado. Fase 5 rematada (dec 2026)

**Fase 6 · Liga do grupo** (proposta dec 2026 por delegación, P56/P62)
- ✔️ 6.1 Clasificación (P10, `Leaderboard.jsx`): pestana «Clasificación» en Partidas cos selectores de xogo e de grupo. Táboa por persoa (vitorias, partidas, %; orde vitorias → % → menos partidas; medallas aos 3 primeiros) e, sen xogo escollido, «Campións por xogo» (xogos con 2+ partidas; tocar un filtra a clasificación por ese xogo). Grupo: só partidas con 2+ membros e só membros (por conta ou por nome igual, porque o Marcador garda nomes). Sen táboas novas. Comprobado a 390×844 (dec 2026)
- ✔️ 6.2 Torneo sinxelo (`Tournaments.jsx`, `lib/tournament.js`, `useTournaments`): pestana «Torneos» en Partidas. «Novo torneo»: nome, formato (todos contra todos: vitoria 3, empate 1; eliminatoria: se non cadran as parellas alguén pasa directo), xogo opcional, compartir cun grupo (os membros ven e anotan) e 3–16 xogadores (suxestións de quen xa xogou e dos membros do grupo). A app fai os emparellamentos 1 contra 1. Resultado: tocar o nome de quen gañou (ou «Empate» na liga), ou o mando → abre o Marcador con eses dous; ao «Rematar partida» anótase só (gañador por nome; os dous ou ningún = empate) e o aviso leva a «Ver o torneo». Na eliminatoria créase a rolda seguinte ao completar unha (só se cambia a última). Campión ao rematar. Eliminar só quen o creou (confirmDialog; as partidas non se borran). Táboa `tournaments` (`sql/cousas-11-torneos.sql`, aplicado); se faltase, gárdase no dispositivo. Comprobado a 390×844 (dec 2026). Fase 6 rematada

**Fase 7 · Catálogo máis rico** (proposta en P64; Antonio non dixo nada, así que se empeza polas categorías/mecánicas, dec 2026)
- ✔️ 7.1 Categorías e mecánicas desde BGG sen API: `api/_bggTags.js` traduce as categorías, mecánicas e subdominios da ficha pública de BGG (geekitems, o mesmo ca Engadir xogo) ás 18 categorías e 20 mecánicas de Xōgun. Admin → «Categorías e mecánicas» (`AdminTags.jsx`, `/api/admin-game-tags` con requireAdmin): «Completar N xogos» un por un con barra, Parar, a túa colección ou todo o catálogo, só enche os campos baleiros (o posto a man non se toca), lista «Para facer a man». Os xogos novos de Engadir xogo xa entran con categorías e mecánicas. **Falta que Antonio prema o botón** (desde aquí non se chega a BGG): agora 0 de 421 teñen (dec 2026)
- ✔️ 7.2 «Que xogamos?»: bloque «Categorías e mecánicas» debaixo do tipo de xogo con chips das etiquetas que teñen os xogos dispoñibles (as máis frecuentes primeiro, co número; 10 á vista e «Ver todas»). Tocar varias = xogos que teñen todas; «Quitar» límpaas; lémbranse coas outras preferencias. Categoría e mecánica co mesmo nome (Cooperativo, Deducción, Rol) son un só chip. Cada suxestión leva ata 3 etiquetas (as do filtro, resaltadas, primeiro). **Non se ve ata que o catálogo teña categorías** (hoxe 0 de 421: falta premer o botón da 7.1). Comprobado a 390×844 con datos de proba (dec 2026)
- ✔️ 7.3 Torneos por mesas (formato «Por mesas» en Partidas → Torneos): partidas de 3+ xogadores, 1–6 roldas e 3–6 por mesa. En cada rolda xogan todos (mesas axustadas: como moito o tamaño escollido e nunca menos de 3; 7 con mesas de 4 = 4+3) e a app escolle, entre 200 repartos ao chou, o que menos repite compañeiros. Resultado: tocar os nomes na orde en que quedaron (o último pónse só; «Desfacer» / «Borrar resultado») ou o mando → Marcador coa mesa; ao «Rematar partida» os postos saen dos gañadores e da puntuación (iguais = mesmo posto). Puntos 1º 3, 2º 2, 3º 1, resto 0; desempate vitorias → menos partidas; campión ao completar todas as mesas. **Base de datos:** o CHECK de `format` só admite league/knockout; mentres non se execute `sql/cousas-12-torneos-mesas.sql` gárdanse como 'league' e recoñécense polas roldas (funciona igual). Comprobado a 390×844 (dec 2026). Fase 7 rematada

**Fase 8 · Colección máis cómoda** (proposta en P68; Antonio non dixo nada, así que se empeza pola 8.1, dec 2026)
- ✔️ 8.1 Engadir xogo → «Varios» acepta unha lista pegada ou un ficheiro («Abrir ficheiro», .csv/.txt): un nome por liña (quítanse guións e números de lista) ou un CSV con cabeceira de nome (`objectname`, `name`, `nome`, `nombre`…; separador `,` `;` ou tabulador, aspas con comas e saltos de liña). Na exportación da colección de BGG úsase `objectid` (sen buscar) e `own`/`wishlist` para poñer «Teño» ou «Quero ter» en cada xogo; os que xa non tes saen sen marcar. Ata 150 por vez (antes 40), sen repetidos; os que xa están na túa colección saen sen marcar; resumo (no catálogo / xa túas / en BGG / sen atopar), botón «Parar» ao buscar e ao engadir, e aviso de erros. Non crea dúas veces o mesmo xogo se se repite. `src/lib/parseGameList.js`. Comprobado a 390×844 (dec 2026)
- ✔️ 8.2 Selección múltiple en «A miña colección» (`BulkSelectBar.jsx`): botón «Seleccionar» (só na colección); cada xogo leva un círculo e tocalo márcao (sen abrir a ficha), en mosaico, tarxetas e lista. Barra inferior: «N escollidos», «Todos (N)» (os que se ven co filtro actual), «Ningún», X (ou Escape) para saír, e catro accións: Estado, Visibilidade, «A unha lista» (listas existentes ou «Crear e engadir» unha nova; non repite os que xa estaban) e «Quitar» (confirmDialog). Cada cambio vai nunha soa consulta (`updateMany`/`removeMany` en `useCollection`, `addGamesToList` en `useGameLists`). Só se tocan os escollidos que seguen á vista. Tamén: «Que xogamos?» dicía «escollidos» sen traducir. Comprobado a 390×844 (dec 2026). Fase 8 rematada

**Fase 9 · Colección ao día** (proposta en P70; Antonio non dixo nada, así que se empeza pola 9.1, dec 2026)
- ✔️ 9.1 Historial de préstamos: táboa `game_loans` (`sql/cousas-13-historial-prestamos.sql`, aplicado; os préstamos abertos pasaron ao historial). «Prestar» abre unha fila e «Devolto» péchaa (`useLoanHistory`, chamado desde `lendGame`); se a táboa faltase, o préstamo funciona igual sen historial. Ficha: o préstamo actual di «hai N días» (en vermello se pasa de 30), suxire os nomes aos que xa prestaches e debaixo sae «Prestado antes» (quen, de que data a que data e cantos días; 3 á vista e «Ver todos»). Inicio: os prestados ordenados polo que leva máis tempo fóra, cos días, e aviso «N levan máis dun mes fóra». Comprobado a 390×844 (dec 2026)
- ✔️ 9.2 «Xogos esquecidos» no Inicio (`ForgottenGames.jsx`, debaixo de Prestados): os teus «Teño»/favoritos que están na casa (non prestados) e cuxa última partida rematada foi hai máis de 6 meses (primeiro os máis antigos, «hai 9 meses») ou que nunca se xogaron (`times_played` 0 e sen partidas; barallados cada día). 4 á vista con portada, «Outros» pasa aos seguintes e tocar un abre a súa ficha alí mesmo. Se un xogo ten veces xogado pero ningunha partida gardada non se sabe cando foi e non sae. Hoxe (0 partidas gardadas) saen todos como «nunca xogado». Comprobado a 390×844 con datos de proba (dec 2026). Fase 9 rematada

**Fase 10 · Quedada do grupo** (proposta en P72; Antonio non dixo nada, así que se empeza pola 10.1, dec 2026)
- ✔️ 10.1 Lista «Quero xogar»: táboa `play_wishes` (`sql/cousas-14-quero-xogar.sql`, aplicado; ven a lista as amizades e os compañeiros de grupo). Ficha: botón «🎯 Quero xogalo» (calquera xogo, teu ou non) e debaixo «Tamén queren xogalo: …». Xogos → catálogo: chip «🎯 Quero xogar (N)» para ver a túa lista. «Que xogamos?»: os xogos que queren os escollidos van primeiro (máis canto máis persoas), saen máis no programa (+1,5 por persoa), levan «🎯 Queren xogalo: Ana, Brais» e hai filtro «Só os que queredes xogar». Sen a táboa, o botón non sae e todo funciona igual. Comprobado a 390×844 con datos de proba (dec 2026)
- ✔️ 10.2 Propostas para o grupo e votos: en «Que xogamos?», cos xogos escollidos, botón «Mandar ao grupo» (escoller grupo, título e día da quedada opcional). Cada membro recibe un aviso 🗳️ que leva á páxina do grupo, onde a nova sección «Propostas para xogar» amosa as últimas (3 á vista e «Ver anteriores»), cada xogo con quen o leva, botón 👍 co número de votos e os nomes de quen votou; ordénanse polos máis votados (copa no primeiro). Elimina a proposta quen a mandou ou un admin do grupo (confirmDialog). Táboas `group_proposals` e `group_proposal_votes` (`sql/cousas-15-propostas-grupo.sql`, aplicado); se faltasen, o botón falla cun aviso e a sección non sae. Comprobado a 390×844 con datos de proba (dec 2026). Fase 10 rematada

**Fase 11 · Despois da quedada** (proposta en P74; Antonio non dixo nada, así que se empeza pola 11.1, dec 2026)
- ✔️ 11.1 Pechar unha proposta e poñela no Calendario: na páxina do grupo, quen mandou a proposta (ou un admin do grupo) ten «Pechar e poñer no calendario». Abre unha xanela con día (o da proposta) e hora (18:00), os xogos (marcados os que teñen votos; se ninguén votou, o primeiro) e a quen convidar (todos os do grupo marcados) e notas. Crea a sesión no Calendario (un xogo → ese xogo; varios → «Azul · The Mind»; nas notas van o grupo e o título), convida e avisa a cada un («X pechou a quedada en «grupo»» → `/calendario?sesion=<id>`, que resalta a sesión e baixa ata ela). A proposta queda «Quedada pechada» co día e hora, «Ver no calendario», os xogos escollidos cun visto e primeiro, o resto esvaído e sen votar. **Arranxo:** os convidados non vían as sesións do Calendario (RLS de `matches`); agora si, e tamén ven quen máis vai. Ademais, a hora das sesións novas gárdase coa zona horaria do móbil (antes podía saír 1 h desprazada). `sql/cousas-16-pechar-proposta.sql` (aplicado). Comprobado a 390×844 con datos de proba (dec 2026)
- ✔️ 11.2 Lembrete no Inicio (`GroupReminders.jsx`, sección «Quedadas do grupo» debaixo das cifras): as propostas dos teus grupos dos últimos 30 días, doutras persoas, sen pechar, sen día pasado e nas que aínda non votaches ningún xogo (grupo, día e nº de xogos, «Votar» → páxina do grupo coa proposta resaltada; «Tes N propostas sen votar»), e as quedadas pechadas que veñen nas próximas 3 semanas (título, día e hora, xogos, e se vas / non vas / por confirmar → Calendario coa sesión resaltada). Se non hai nada, non sae. Tamén: «N persoas» dos grupos no Inicio sen traducir. Comprobado a 390×844 con datos de proba (dec 2026). Fase 11 rematada

**Melloras pequenas (plan rematado agás o que decide Antonio)**
- ✔️ M1 Rendemento: as páxinas pouco usadas (perfil, amigos, estatísticas, fundas, calendario, grupos, partidas, colección doutra persoa), as de xogos fóra do menú e todo o Admin cárganse ao entrar nelas (`lazyPage`). Bundle inicial 1.070 → 887 KB (gzip 293 → 254 KB). Se un despregue novo deixa sen o anaco, recarga unha vez soa (dec 2026)
- ✔️ M2 Móbil e accesibilidade: o lapis de editar nas filas da vista lista víase só co rato (agora sempre no móbil); os botóns −/+ de veces xogado teñen zona táctil máis grande sen cambiar o aspecto; nomes para lectores de pantalla en lapis, −/+, campá, menú de usuario, menú móbil e X de pechar (dec 2026)
- ✔️ M3 Temporizador: ao chegar a 0 a conta atrás soa unha alarma (tres pitidos dobres, Web Audio sen ficheiros) e o móbil vibra; botón de campá para silenciala (lémbrase na sesión). O audio desbloquéase ao tocar «Comezar» (iPhone). Nomes para lectores de pantalla nos botóns. Castelán: «Volver ver» → «Volver a ver» no reprodutor. Comprobado a 390×844 (dec 2026)
- ✔️ M4 Rendemento das portadas: `ImagePreview` (tarxetas e filas do catálogo) xa non precarga todas as imaxes con `new Image()`; usa a propia `<img loading="lazy" decoding="async">`, así só se descargan as que se van vendo ao desprazar (menos datos no móbil). O aviso de erro ten nome para lectores de pantalla. Miniaturas das listas (selectores de xogo, comparador, torneos, escáner, Engadir xogo, Admin) tamén con `loading="lazy"` e `alt` (dec 2026)
- ✔️ M5 Teclado e lectores de pantalla: a tecla Escape pecha as xanelas que non a tiñan (editar partida, novo torneo, rematar partida do Marcador, feedback, guía e preset de Ferramentas, «Ferramentas activas», moeda dos dados, eliminar playlist) co novo `useEscapeKey` (só a última aberta; nunca mentres hai un confirmDialog; mentres garda non pecha). O formulario de ficha e o de plantilla non se pechan con Escape para non perder o escrito. Nomes para lectores de pantalla nos botóns só con icona que quedaban (X de pechar, «+» de engadir imaxe/vídeo/nota/obxectivo/canción, papeleira das listas, controis da música, gravar en «Primeiro xogador», son dos dados); a X do aviso «partida gardada para continuar» do Marcador é máis doada de tocar (dec 2026)
- ✔️ M6 Escala (B01, `/escala`, fóra do menú): nos resultados vense as posicións e a distancia ao obxectivo de todos, non só a propia (cárganse todas as adiviñas da rolda); mentres se adiviña, a lista de xogadores marca «✓ Respondeu» a quen xa gardou a súa posición (sen amosala). O cálculo interno «todos responderon» usaba a propia adiviña para todos. Castelán: texto de exemplo da ligazón do manual no formulario de ficha (dec 2026)
- ✔️ M7 Rendemento: o dicionario do castelán (`src/i18n/es.js`, 84 KB, 27 KB gzip) xa non vai no bundle inicial; descárgase só se a app está en castelán. `main.jsx` é só o arrinque: `loadLang()` e despois `import('./boot.jsx')` (React + App), porque moitas constantes usan tx() ao cargar. Un complemento en `vite.config.js` pon `<link rel="modulepreload">` de boot no index.html para que se descargue á vez (sen espera extra). Se o anaco falta tras un despregue, recarga unha vez. En galego a app descarga ~90 KB menos. Comprobado a 390×844 en galego e castelán (Inicio e Ferramentas) (dec 2026)
- ✔️ M8 Rendemento e accesibilidade: as 16 ferramentas de Ferramentas descárganse ao abrilas (círculo un instante) e, cando o navegador queda libre, todas as demais en segundo plano, así quedan na caché e funcionan sen rede na mesa. En Xogos, as xanelas «Engadir xogo», formulario de ficha, «Comparar» e «Importar BGG» descárganse ao abrilas. Bundle inicial 877 → 688 KB (gzip 248 → 196 KB). Nomes para lectores de pantalla na frecha «Escoller ferramentas», nos puntos de abaixo e na × das tarxetas (zona táctil algo maior). Castelán: «mellor/peor» do Top 10 e o exemplo da URL do logo (Admin → Aparencia). Comprobado a 390×844 (dec 2026)
- ✔️ M9 Entrar e buscar no móbil: Login con `autocomplete` de usuario e contrasinal (o móbil ofrece o contrasinal gardado / Face ID), etiquetas ligadas aos campos, ollo para amosar/agochar o contrasinal, teclado con «Seguinte»/«Ir» e erro anunciado aos lectores de pantalla; sen rede di «Non hai conexión» (antes «contrasinal incorrecto») e con moitos intentos «Agarda un minuto». Nova caixa de busca común `SearchInput` (catálogo, colección doutra persoa, Comparar e escoller xogo en Ferramentas): tecla «Buscar» no teclado (Intro pecha o teclado), X dentro para baleirala cun toque, Escape baléiraa e nome para lectores de pantalla. Filtros do catálogo: teclado numérico en Xogadores (xa non se corta o texto) e nomes nos selectores. Comprobado a 390×844 (dec 2026)
- ✔️ M10 Escape sen pechar dúas cousas á vez: a ficha, o comparador, a explicación «como se xoga», «Pechar a quedada», «Mandar ao grupo» e a selección de «A miña colección» escoitaban a tecla pola súa conta, así que coa explicación aberta desde a ficha Escape pechaba as dúas, e cunha confirmación aberta na ficha pechaba tamén a ficha. Agora todas usan `useEscapeKey` (só a de máis arriba). «Mandar ao grupo» non se pecha mentres envía. A campá de avisos péchase con Escape. Castelán: «hai 5 min / 2 h / 3 d» das notificacións e do rexistro de Admin saían sempre en galego (dec 2026)
- ✔️ M11 Compartir desde o móbil (`src/lib/share.js`: `shareOrCopy`, `canNativeShare`, `copyText`): no móbil (pantalla táctil con `navigator.share`) «Copiar convite» do grupo pasa a «Compartir convite» e «Copiar» da barra de «Que xogamos?» a «Compartir», que abren o menú do sistema (WhatsApp, Telegram…); no ordenador seguen copiando. Se se cancela o menú non sae ningún aviso; se o portapapeis falla, copia cun textarea temporal. Tamén a ligazón das salas de Xogo social, Escala e Top 10. O texto copiado de «Que xogamos?» levaba «xog.» e «leva» sempre en galego (agora «jug.» / «lo lleva» en castelán). Nomes para lectores de pantalla e zona táctil máis grande nos botóns de copiar código e compartir ligazón das salas e no «+» de engadir xogador do Xogo social (dec 2026)
- ✔️ M12 Xanelas no móbil: coa xanela aberta (Rematar partida, Editar partida, Novo torneo, Mandar ao grupo, Feedback, Engadir xogo, ficha, comparador, explicación, confirmacións…) a páxina de detrás xa non se despraza ao arrastrar o dedo, e ao chegar ao final da xanela o desprazamento non «pasa» á páxina (`overscroll-contain` en `.modal` e no fondo). Regra CSS única en `index.css` (`html:has(.modal-backdrop), html:has([aria-modal="true"])`), sen JS. Todas as xanelas levan `role="dialog"` e `aria-modal="true"` (os lectores de pantalla non len o de detrás); «Engadir xogo» ten nome. Comprobado a 390×844 (dec 2026)
- ✔️ M13 Campos no iPhone: Safari ampliaba a páxina ao tocar calquera campo con letra pequena (buscas, marcador, temporizador, formularios…) e quedaba ampliada. Agora, só en iPhone/iPad, os campos pequenos teñen letra de 16 px (regra en `index.css` con `@supports (-webkit-touch-callout: none)` e selectores `[class~=…]`); os grandes non cambian. Teclado numérico (`inputMode`) nos campos de números que non o tiñan: ano, idade, xogadores e duración da ficha (complexidade con decimais), minutos/segundos do Temporizador, límite de roldas de Turnos, persoas de «Que xogamos?», xogadores do grupo e minutos do Xogo social; os puntos do Marcador seguen co teclado que permite negativos. Nomes para lectores de pantalla nestes campos (dec 2026)
- ✔️ M14 Teclado nas tarxetas: as tarxetas e filas de xogos (catálogo, colección, grupo…), os avisos da campá e as cancións da playlist abríanse só co rato ou co dedo; agora Tab chega a elas (marco dourado só co teclado) e Intro ou Espazo ábreas, sen afectar aos botóns de dentro (`clickableProps` en `src/lib/clickable.js`). No ordenador, os botóns de estado e o lapis que só saían ao pasar o rato tamén aparecen ao chegar co Tab. A X de quitar canción ten nome e zona táctil maior (dec 2026)
- ✔️ M15 Movemento reducido: se no móbil está activado «Reducir movemento» (Android: Accesibilidade → Quitar animacións; iPhone: Accesibilidade → Movemento), a app xa non fai animacións de entrada, rebotes nin pulsos e as transicións son instantáneas (regra `prefers-reduced-motion` en `index.css`); os círculos de carga seguen xirando. Os saltos automáticos á partida, sesión ou proposta resaltada e ao principio de Partidas/Torneos fanse dun golpe en vez de desprazarse suavemente (`scrollBehavior()` en `src/lib/motion.js`). Comprobado a 390×844 con movemento reducido (dec 2026)
- ✔️ M16 Aviso sen rede (`OfflineBanner.jsx`, dentro da cabeceira fixa): cando o móbil queda sen conexión sae unha franxa vermella «Sen conexión: as ferramentas funcionan; a colección e as partidas non se gardan» (escoita os eventos `online`/`offline` do navegador); ao volver a rede, «Conexión recuperada» 3 s. Anúnciase aos lectores de pantalla (`role="status"`). Así na mesa sábese por que non garda unha partida ou non carga a colección. Comprobado a 390×844 (dec 2026)
- ✔️ M17 Castelán e plurais: textos que saían sempre en galego ou mal en castelán: «N valoracións en Xōgun» das tarxetas e filas (en castelán dicía «valoracións»), «N xogos» das listas, «N persoas» na lista de Grupos, «Necesitas polo menos N xogadores» en Equipos, e «N xogadores» nas salas de Xogo social, Escala e Top 10 (singular «1 xogador» / «1 persoa» / «1 xogo»). Revisión automática de todos os tx() sen entrada en `es.js`: o resto son palabras iguais nas dúas linguas. Sen feedback aberto en Admin (dec 2026)
- ✔️ M18 Cambiar de páxina: ao entrar noutra páxina (barra inferior, ligazóns, avisos) a pantalla empeza arriba; antes, desde o fondo do catálogo, «Partidas» ou «Ferramentas» abrían xa desprazadas. Co «Atrás» non se toca. O título da pestana (e no selector de apps do móbil e no historial) di a páxina: «Partidas · Xōgun» (`RouteEffects.jsx` en Layout). O menú de usuario (avatar) péchase ao tocar fóra del ou con Escape; antes quedaba aberto por riba da páxina. Comprobado a 390×844 (dec 2026)
- ✔️ M19 Ferramentas na mesa: no Marcador a papeleira dun xogador está xusto ao lado de «Desfacer» e quitaba o xogador cos seus puntos sen preguntar; agora, se ten puntos, pide confirmación (confirmDialog). «Desfacer» e a papeleira teñen zona táctil maior e «Desfacer» queda apagado se ese xogador non ten puntos; o botón «+» é algo maior. Banco de recursos: a papeleira de cada recurso só se vía co rato (no móbil non había xeito de quitar un recurso); agora vese sempre no móbil, e os −/+ son máis grandes (32 px). Obxectivos, Turnos e Equipos: botóns máis doados de tocar. Nomes para lectores de pantalla en todos estes botóns e campos (puntos de cada xogador, nome, seccións das plantillas ligadas á súa etiqueta). Castelán: «N / M asentos» de Turnos saía en galego. Comprobado a 390×844 (dec 2026)
- ✔️ M20 Ferramentas que faltaban: en Notas, «Borrar todas as notas» borraba todo dun toque sen preguntar; agora pide confirmación («Borrar as N notas deste xogo?», confirmDialog) e o botón é máis doado de tocar. A caixa de nota ten nome e tecla «Enviar» no teclado (Intro non engade a nota a medio escribir co teclado de acentos/predición). Xogador inicial: as papeleiras dos xogadores e das gravacións de voz, e o ▶️ de escoitar cada gravación, eran moi pequenas e sen nome; agora teñen zona táctil maior e nome para lectores de pantalla; os campos de nome e os modos (Ruleta, Carta…) tamén. Dados: −/+ da cantidade máis grandes (36 px) e con nome. Personaxes: papeleira con nome e zona maior. Botón de pantalla completa con nome. Comprobado a 390×844 (dec 2026)
- ✔️ M21 Repartir roles e configurar sesión: en «Repartir roles» (tamén o modo Mentiroso) cada rol víase ata tocalo outra vez, así que ao pasar o móbil o seguinte podía ver o do anterior; agora só se ve un de cada vez (tocar outro agocha o anterior) e un aviso lémbrao. O repartimento gárdase na sesión (`useToolState`): ao recargar ou bloquear o móbil seguen os mesmos roles (antes perdíanse e había que repartir de novo, co impostor cambiado), sempre agochados. «Novo repartimento» pide confirmación (confirmDialog). Botóns de quitar xogador/rol máis grandes e con nome; «Repartir palabra/roles» traducido enteiro. Configurar sesión de Ferramentas: Intro nun nome pasa ao seguinte (no último engade outro e ponse nel; antes engadía un baleiro sen mover o cursor), tecla «Seguinte» no teclado, X de quitar xogo e xogador con nome e zona táctil maior. Comprobado a 390×844 (dec 2026)
- ✔️ M22 Plantilla de marcador (Marcador → «Nova plantilla»): tocar fóra da xanela pechábaa e perdíase o escrito; agora só pecha así se non hai nada escrito (X e «Cancelar» pechan sempre). Intro no nome pasa á primeira categoría e nunha categoría á seguinte (na última engade outra e ponse nela), tecla «Seguinte» no teclado. Se falla o gardado sae un aviso (antes nada) e, sen categorías, «Escribe polo menos unha categoría». As plantillas dun admin gárdanse xa aprobadas (antes quedaban pendentes aínda que o aviso dicía o contrario). Papeleira de cada categoría con nome e zona táctil maior; campos con nome para lectores de pantalla. Efectos de son: «sonido» → «son» no texto galego. Comprobado a 390×844 (dec 2026)
### 📱 Para probar no móbil (o máis importante marcado 🧪)
- Engadir un xogo con «Engadir xogo» (buscar por nome e por ligazón de BGG) e en modo «Varios»
- Ficha: pestanas, explicación con voz, vídeo, disposición na mesa, fundas
- Préstamos: prestar un xogo, ver o distintivo e o filtro «Prestados»
- Grupos: crear un, entrar co código noutro usuario, ver a ludoteca combinada
- «Que xogamos?» con 4 persoas e 90 min
- Ferramentas: marcador, recargar a páxina e comprobar que lembra a partida
- Cambiar a castelán coa bandeira e volver
- Calendario: «Engadir ao meu calendario» e cambiar Vou/Non vou
- Ficha → Info → «Código de barras» → «Vincular»: escanear ou escribir os números; probar cun código xa vinculado a outro xogo
- Grupo ou colección dun amigo: tocar «+ Teño» nun xogo que non tes e comprobar que aparece na túa colección
- Instalar Xōgun: Android/Chrome → menú ⋮ → «Instalar app»; iPhone/Safari → Compartir → «Engadir á pantalla de inicio». Abrila desde a icona (sen barra do navegador) e, en modo avión, comprobar que abre
- Xogos → «Comparar»: engadir 3 xogos e comprobar que todo cabe sen mover a pantalla de lado
- Inicio: debe saír «Instalar Xōgun». Android: «Instalar» abre o diálogo do sistema; iPhone: «Instalar» amosa os 3 pasos. A X escóndeo; aberta xa como app non debe saír
- Ficha → editar → «Como se xoga»: escribir nun paso e ver a pantalla debaixo ao momento; «Ver desde aquí» abre a explicación nese paso
- Ficha → editar → «Como se xoga» → pestana «ES»: «Copiar o galego para traducilo», cambiar unha frase e ver a vista previa en castelán; gardar e, coa app en castelán, abrir a explicación
- Ficha → pestana Xogar → abaixo «Se che gusta este…»: tocar un xogo, mirar a súa ficha e «Volver» (debe regresar ao primeiro)
- «Que xogamos?»: ver a etiqueta «✨ Sen estrear» e tocar «Só sen estrear»
- Navegar a Perfil, Estatísticas, Calendario e Admin: deben abrir igual ca antes (un instante cun círculo ao entrar a primeira vez)
- Xogos → «A miña colección» en vista lista: o lapis de editar vese sen tocar nada; os −/+ de veces xogado responden ben co dedo
- Ferramentas → escoller xogo e xogadores → Marcador: apuntar puntos e tocar «Rematar partida»; comprobar a duración e o gañador, gardar e ver a partida en Partidas e +1 en «veces xogado» na ficha
- Mirar Inicio, Xogos e a ficha: os chips e avisos dourados agora teñen fondo e bordo tinguido (antes saían transparentes); que todo se lea ben
- Marcador → «Rematar partida» → «Gardar»: debe saír o aviso verde-dourado; «Ver en Partidas» leva á partida resaltada; volver e tocar «Outra partida»: mesmos xogadores a 0 e, ao rematar a seguinte, a duración conta desde ese momento
- Partidas → lapis nunha partida túa: cambiar puntos e gañador, engadir unha nota e gardar; despois «Eliminar» unha de proba (debe pedir confirmación)
- Partidas: escoller un xogo e despois unha persoa nos selectores; mirar o resumo (vitorias) e «Quitar filtros». Tocar o nome dun xogo abre a ficha; na ficha → Partidas, tocar unha partida e «Ver todas en Partidas»
- Ferramentas → Temporizador: poñer 30 s e «Comezar»; ao chegar a 0 debe pitar e vibrar (co son do móbil activado). Tocar a campá para silenciala e repetir: só vibra
- Partidas → pestana «Clasificación»: mirar a táboa e «Campións por xogo»; tocar un xogo (filtra) e escoller un grupo no segundo selector
- Partidas → «Torneos» → «Novo torneo»: 4 persoas, todos contra todos; tocar o gañador dunha partida e mirar a clasificación. Tocar o mando doutra: no Marcador apuntar puntos e «Rematar partida» → «Ver o torneo» debe ter o resultado. Probar tamén unha eliminatoria con 3 (unha pasa directo) ata ver o campión
- 🧪 Partidas → «Torneos» → «Novo torneo» → «Por mesas»: 7 persoas, mesas de 4, 3 roldas. Nunha mesa tocar os nomes na orde de chegada e mirar a clasificación; noutra tocar o mando, apuntar puntos no Marcador e «Rematar partida» → «Ver o torneo» debe ter os postos
- 🧪 Admin → «Categorías e mecánicas» → «Todo o catálogo» → «Completar N xogos»: deixalo correr (uns 7 min para 421; pódese parar e seguir). Despois mirar a ficha dun xogo (etiquetas) e «Se che gusta este…»
- 🧪 Despois de completar as categorías: «Que xogamos?» → «Categorías e mecánicas» → tocar «🤝 Cooperativo» (e logo outra): só deben quedar os que teñen todas, con etiquetas en cada xogo
- 🧪 Xogos → catálogo: desprazar rápido ata abaixo e «Cargar máis»; as portadas deben aparecer igual ca antes (cun brillo gris mentres cargan) e as rotas co 🎲
- 🧪 Xogos → «Engadir xogo» → «Varios»: pegar 5–6 nomes (algún que xa teñas) e «Buscar todos»; os teus deben saír sen marcar. Probar tamén «Abrir ficheiro» cun CSV (p. ex. a exportación da colección de BGG: Collection → Export) e «Parar» a medias
- 🧪 Xogos → «A miña colección» → «Seleccionar»: tocar 3 xogos, «Estado» → «Quero ter»; logo «Todos» → «A unha lista» → escribir un nome → «Crear e engadir» e mirala en «As miñas listas». Probar tamén «Visibilidade» e que «Quitar» pide confirmación
- 🧪 Ficha dun xogo teu → «Prestalo a…» → escribir un nome → «Prestar»; despois «Devolto» e mirar «Prestado antes». Prestalo outra vez: o nome debe saír como suxestión. No Inicio, «Prestados» co tempo que leva fóra
- 🧪 Inicio → «Xogos esquecidos»: ver 4 xogos teus, tocar «Outros» (cambian) e tocar un para abrir a ficha; prestar un xogo e comprobar que deixa de saír alí
- 🧪 Ficha dun xogo (teu ou non) → «🎯 Quero xogalo»; en Xogos → catálogo tocar «🎯 Quero xogar» (debe saír só ese). En «Que xogamos?» o xogo debe saír primeiro con «Queren xogalo: …» (se o leva alguén dos escollidos); probar «Só os que queredes xogar». Con outra conta do grupo marcar o mesmo xogo e ver «Tamén queren xogalo» na ficha
- 🧪 «Que xogamos?» → escoller 3–4 xogos → «Mandar ao grupo» → escoller grupo e día → «Mandar»: debe abrir o grupo coa proposta resaltada. Tocar 👍 nun xogo (sae «ti») e quitalo. Con outra conta do grupo: mirar a campá (aviso 🗳️), entrar e votar; o máis votado sobe arriba coa copa. Eliminar a proposta (pide confirmación)
- 🧪 Grupo → unha proposta túa → «Pechar e poñer no calendario»: mirar que veñen marcados os xogos votados e todos os do grupo, escoller hora e «Poñer no calendario». A proposta debe quedar «Quedada pechada» con «Ver no calendario». Con outra conta do grupo: aviso na campá → abre o Calendario coa sesión resaltada, «Vou»/«Non vou», e que se ven os outros convidados
- 🧪 Inicio → «Quedadas do grupo»: con outra persoa do grupo, mandar unha proposta; no teu móbil debe saír no Inicio con «Votar». Votar un xogo e volver ao Inicio: desaparece. Pechar a proposta: sae como quedada co día e «Por confirmar»; cambiar a «Vou» no Calendario e mirar que pon «Vas ✓»
- Tablet/ordenador con teclado: abrir «Editar partida» en Partidas ou «Rematar partida» no Marcador e premer Escape: debe pecharse; cun «Eliminar» aberto (confirmación), Escape pecha só a confirmación
- 🧪 Escala (`/escala`, con 3 contas): despois de «Revelar resultados» deben saír as posicións de todos; antes, na lista de xogadores, «✓ Respondeu» en quen xa gardou
- 🧪 Cambiar a castelán coa bandeira: todo debe saír en castelán ao recargar (menús, Ferramentas, «Que xogamos?»); volver a galego e comprobar que a app abre igual de rápido ou máis
- 🧪 Ferramentas: abrir Dados e Marcador (un instante cun círculo a primeira vez); despois, en modo avión, cambiar a Temporizador ou Turnos: deben abrir igual. Xogos → «Engadir xogo» e «Comparar» abren coma sempre
- 🧪 Pechar sesión e volver entrar: o móbil debe ofrecer o usuario e contrasinal gardados; tocar o ollo para ver o contrasinal. En modo avión, «Entrar» debe dicir «Non hai conexión»
- 🧪 Xogos → buscar «azul»: o teclado ten a tecla «Buscar» (péchao) e a X dentro da caixa baleira a busca
- 🧪 Tablet/ordenador: abrir a ficha dun xogo → «Como se xoga» → Escape: debe pechar só a explicación (a ficha segue aberta); outro Escape pecha a ficha. Coa app en castelán, a campá debe dicir «hace 5 min»
- 🧪 No móbil: Grupo → «Compartir convite» debe abrir o menú de compartir (WhatsApp…); «Que xogamos?» → escoller 2 xogos → «Compartir». No ordenador os botóns seguen dicindo «Copiar». Coa app en castelán, o texto compartido debe dicir «jug.» e «lo lleva»
- 🧪 Ferramentas → Marcador → «Rematar partida» (ou Partidas → lapis, ou «Engadir xogo»): coa xanela aberta, arrastrar o dedo por fóra dela e ao final da lista: a páxina de detrás non debe moverse; dentro da xanela desprázase coma sempre
- 🧪 iPhone: tocar a caixa de busca de Xogos, os puntos do Marcador ou os minutos do Temporizador: a páxina non debe ampliarse (antes facía zoom e había que reducila cos dedos). En «Que xogamos?» e no Temporizador sae o teclado só de números
- 🧪 Tablet/ordenador con teclado: en Xogos premer Tab ata unha tarxeta (marco dourado) e Intro: ábrese a ficha; seguir con Tab chega a «Estado» e ao lapis, que agora se ven. Na campá, Tab + Intro abre un aviso
- 🧪 Móbil con «Reducir movemento» activado (Accesibilidade): abrir unha ficha e unha xanela (aparecen sen animación) e, desde un aviso da campá, abrir unha partida ou proposta: a pantalla salta directamente a ela
- 🧪 Modo avión cunha páxina aberta: debe saír arriba a franxa vermella «Sen conexión…» e o Marcador ou o Temporizador seguen funcionando; ao quitar o modo avión sae «Conexión recuperada» uns segundos
- 🧪 Coa app en castelán: Grupos → a lista debe dicir «3 personas»; Xogos → listas «5 juegos»; manter o dedo/rato sobre a estrela dunha tarxeta: «2 valoraciones en Xōgun»
- 🧪 Xogos: baixar ata o fondo do catálogo e tocar «Partidas» na barra inferior: debe abrir arriba; «Atrás» volve. Tocar o avatar (menú) e despois fóra: o menú péchase
- 🧪 Ferramentas → Marcador: apuntar puntos a dous xogadores e tocar a papeleira dun deles: debe preguntar «Quitar a … e os seus puntos?» (sen puntos quítase directamente). Ferramentas → Banco de recursos: no móbil vese a papeleira pequena de cada recurso
- 🧪 Ferramentas → Notas: escribir dúas notas e tocar «Borrar todas as notas»: debe preguntar antes. Xogador inicial → engadir 3 xogadores e quitar un coa papeleira (doada de tocar co dedo)
- 🧪 Ferramentas → Repartir roles → «Mentiroso» con 3 nomes → «Repartir palabra»: tocar Ana (ve a palabra) e despois Brais: o de Ana agóchase. Recargar a páxina: os roles seguen (agochados). «Novo repartimento» pregunta antes. Ferramentas → «Nova sesión»: escribir un nome e premer «Seguinte» no teclado: pasa ao seguinte campo
- 🧪 Ferramentas (cun xogo na sesión) → Marcador → «Nova plantilla»: escribir o nome, «Seguinte» no teclado → primeira categoría, «Seguinte» → engade outra; tocar fóra da xanela non a pecha. Gardar
- Escáner: Engadir xogo → «Escanear» → apuntar á caixa (Android) ou escribir os números (iPhone); a primeira vez vincular o xogo, a segunda debe saír só

---

## 🔜 Seguinte

- Melloras pequenas: M22 (plantilla de marcador que non se perde ao tocar fóra, Intro entre campos, avisos de erro; plantillas de admin xa aprobadas, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M21 (Repartir roles: un rol á vista de cada vez e repartimento que non se perde ao recargar; Intro en Configurar sesión, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M20 (Notas pide confirmación antes de borralas todas; botóns de Xogador inicial, Dados e Personaxes máis doados de tocar e con nome, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M19 (Marcador pregunta antes de quitar un xogador con puntos; botóns das ferramentas máis doados de tocar, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M18 (páxina nova empeza arriba, título da pestana por páxina, menú de usuario pechable tocando fóra, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M17 (castelán e plurais que quedaban en galego, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M16 (aviso «Sen conexión» na cabeceira, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M15 (respectar «Reducir movemento» do sistema, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M14 (tarxetas, avisos e cancións abribles co teclado, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M13 (sen zoom ao tocar campos no iPhone; teclado numérico, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M12 (a páxina de detrás non se move coas xanelas abertas no móbil; `aria-modal`, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M11 (compartir convite e plan de «Que xogamos?» co menú do móbil, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M10 (Escape pecha só a xanela de arriba; «hace N min» nos avisos en castelán, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M9 (Login con contrasinal gardado e ollo; caixa de busca con X e tecla «Buscar», dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M8 (ferramentas e xanelas de Xogos cargadas ao abrilas, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M7 (castelán cargado só cando se usa, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Melloras pequenas: M6 (Escala: resultados de todos, B01, dec 2026). Revisado o castelán: todas as chaves tx() que faltan en es.js son palabras iguais nos dous idiomas. Segue sen fase nova aprobada (proposta Fase 12 xa comunicada)
- Melloras pequenas: M5 (Escape nas xanelas e nomes nos botóns só con icona, dec 2026). Segue sen fase nova aprobada (proposta Fase 12 «Día da quedada» xa comunicada)
- Fase 11 rematada (11.2 lembrete no Inicio, dec 2026). Sen fase nova aprobada: as seguintes execucións fan melloras pequenas (M5…). Proposta de Fase 12 «Día da quedada»: 12.1 na sesión do Calendario, botón «Xogar agora» que abre Ferramentas co xogo e os que van; 12.2 resumo da quedada no grupo (partidas dese día, quen gañou)
- Fase 11 empezada (11.1 pechar proposta → Calendario, dec 2026). Seguinte paso: 11.2 lembrete no Inicio das propostas sen votar e das quedadas próximas
- Fase 10 rematada (10.2 propostas e votos no grupo, dec 2026). Sen fase nova aprobada: as seguintes execucións fan melloras pequenas (M5…). Proposta de Fase 11 «Despois da quedada»: 11.1 pechar unha proposta co día e os xogos gañadores e crear a sesión no Calendario cun toque; 11.2 lembrete no Inicio das propostas do grupo sen votar
- Fase 10 empezada (10.1 lista «Quero xogar» feita, dec 2026). Seguinte paso: 10.2 mandar a proposta de «Que xogamos?» ao grupo e votar
- Fase 9 rematada (9.2 xogos esquecidos, dec 2026). Sen fase nova aprobada: as seguintes execucións fan melloras pequenas (M5…). Proposta de Fase 10 «Quedada do grupo»: 10.1 lista «Quero xogar» de cada persoa (marcar xogos, propios ou alleos, que che apetecen) e que «Que xogamos?» os poña primeiro; 10.2 mandar a proposta de «Que xogamos?» ao grupo e votar (👍) antes da quedada
- Fase 9 empezada (9.1 historial de préstamos feita, dec 2026). Seguinte paso: 9.2 «Xogos esquecidos» no inicio
- Fase 8 rematada (dec 2026). Sen fase nova aprobada: as seguintes execucións fan melloras pequenas (M5…). Proposta de Fase 9 «Colección ao día»: 9.1 historial de préstamos (quen o tivo e cando volveu) e aviso dos que levan máis de 30 días fóra; 9.2 «Xogos esquecidos» no inicio (os teus «Teño» sen xogar hai máis de 6 meses) para animar a sacalos
- Fase 8 empezada (8.1 feita, dec 2026). Seguinte paso: 8.2 selección múltiple en «A miña colección»
- Proposta de Fase 8 «Colección máis cómoda» (pendente de Antonio; se non di nada, empézase pola 8.1): 8.1 rematar P35 = pegar unha lista ou CSV de nomes en Engadir xogo → «Varios» e engadilos todos (os que non estean no catálogo, buscados en BGG); 8.2 selección múltiple en «A miña colección» para cambiar estado, visibilidade ou engadir a unha lista varios xogos dunha vez
- Fase 7 rematada (dec 2026). Pendente de Antonio: premer Admin → «Categorías e mecánicas» → «Completar» (activa o filtro da 7.2 e mellora as recomendacións). Sen fase nova aprobada: as seguintes execucións fan melloras pequenas (M4…) e propoñen a Fase 8
- (Histórico) Premer Admin → «Categorías e mecánicas» → «Completar» (agora 0 de 421). Seguinte paso: 7.3 torneos por mesas
- Fase 6 «Liga do grupo» rematada (dec 2026). Proposta de Fase 7 «Catálogo máis rico»: encher categorías e mecánicas (melloran recomendacións, filtros e «Que xogamos?»), e torneos con partidas de 3+ xogadores (mesas). Se Antonio non di nada, primeiro as categorías/mecánicas
- (Histórico) Fase 5 «Despois da partida» rematada. Proposta de Fase 6 «Liga do grupo» (P10, sobre o historial): 6.1 clasificación por xogo e por grupo (vitorias, % e partidas) a partir de `matches`; 6.2 torneo sinxelo (eliminatoria ou todos contra todos) que xera as partidas e se enche desde o Marcador. Alternativa: encher categorías e mecánicas no catálogo

---

- Completar regras, manual, vídeos e fundas dos 20 primeiros xogos da colección (feitos: ¡Arre Unicornio!, ¡Extinción!, 15 Days)

## ✅ Feito e despregado

| Feito | Data |
|---|---|
| 🧪 Plantilla de marcador: non se perde o escrito ao tocar fóra, Intro pasa á categoría seguinte, avisa se non se garda; as dos admins xa saen aprobadas | Dec 2026 |
| 🧪 Repartir roles: só se ve un rol de cada vez (ao pasar o móbil non se ve o anterior), o repartimento non se perde ao recargar e «Novo repartimento» pregunta; en «Nova sesión» Intro pasa ao seguinte nome | Dec 2026 |
| 🧪 Notas: «Borrar todas as notas» pide confirmación; botóns de Xogador inicial (papeleiras, escoitar gravación), Dados (−/+) e Personaxes máis doados de tocar e con nome | Dec 2026 |
| 🧪 Marcador: pregunta antes de quitar un xogador que ten puntos; botóns de Marcador, Recursos, Obxectivos, Turnos e Equipos máis doados de tocar no móbil (a papeleira dos recursos xa se ve) | Dec 2026 |
| 🧪 Ao cambiar de páxina a pantalla empeza arriba (antes saía desprazada), título da pestana con nome da páxina e menú do avatar que se pecha tocando fóra | Dec 2026 |
| 🧪 Castelán: «N valoraciones», «N juegos», «N personas» e «N jugadores» que saían en galego ou mal | Dec 2026 |
| 🧪 Aviso «Sen conexión» arriba cando o móbil queda sen rede (as ferramentas seguen funcionando) e «Conexión recuperada» ao volver | Dec 2026 |
| 🧪 Accesibilidade: se o móbil ten «Reducir movemento» activado, a app quita as animacións e os desprazamentos suaves (os círculos de carga seguen) | Dec 2026 |
| 🧪 Teclado: as tarxetas de xogos, os avisos e as cancións ábrense con Tab + Intro (marco dourado); os botóns que só saían co rato tamén saen co Tab | Dec 2026 |
| 🧪 iPhone: a páxina xa non se amplía ao tocar unha caixa de texto (busca, marcador, temporizador…); teclado só de números nos campos de cifras | Dec 2026 |
| 🧪 Xanelas no móbil: a páxina de detrás xa non se despraza mentres hai unha xanela aberta (marcador, partidas, engadir xogo, ficha…) | Dec 2026 |
| 🧪 Compartir desde o móbil: o convite do grupo e os xogos escollidos en «Que xogamos?» abren o menú de compartir (WhatsApp…); no ordenador cópianse. O texto en castelán xa non leva palabras en galego | Dec 2026 |
| 🧪 Escape pecha só a xanela de arriba (antes, coa explicación aberta desde a ficha, pechaba as dúas); a campá de avisos péchase con Escape e di «hace N min» en castelán | Dec 2026 |
| 🧪 Entrar máis doado no móbil (contrasinal gardado, ollo para velo, aviso claro sen rede) e caixas de busca con X para baleirar e tecla «Buscar» | Dec 2026 |
| 🧪 App aínda máis lixeira ao abrir: cada ferramenta e as xanelas de Engadir/Comparar/Editar xogo descárganse ao usalas (as ferramentas quedan gardadas para usalas sen rede); botóns de Ferramentas con nome para lectores de pantalla | Dec 2026 |
| 🧪 App máis lixeira en galego: o dicionario do castelán só se descarga se a app está en castelán (~90 KB menos ao abrir) | Dec 2026 |
| 🧪 Escala: nos resultados vense as posicións de todos os xogadores e, mentres se adiviña, quen xa respondeu | Dec 2026 |
| 🧪 Escape pecha as xanelas (editar partida, torneo, rematar partida, feedback, Ferramentas…) e botóns só con icona con nome para lectores de pantalla | Dec 2026 |
| 🧪 Inicio → «Quedadas do grupo»: propostas sen votar e quedadas pechadas próximas, cun toque ao grupo ou ao Calendario | Dec 2026 |
| 🧪 Grupo → proposta → «Pechar e poñer no calendario»: sesión cos xogos máis votados, convidados avisados; arranxado que os convidados non vían as sesións do Calendario | Dec 2026 |
| 🧪 «Que xogamos?» → «Mandar ao grupo»: os do grupo reciben un aviso e votan 👍 os xogos na páxina do grupo; ordénanse polos máis votados | Dec 2026 |
| 🧪 «Quero xogar»: marcar na ficha os xogos que che apetecen (teus ou non), ver a lista no catálogo e «Que xogamos?» pon primeiro os que queren os que van | Dec 2026 |
| 🧪 Inicio → «Xogos esquecidos»: os teus xogos sen sacar á mesa hai máis de 6 meses (ou nunca), 4 á vista, «Outros» e ficha cun toque | Dec 2026 |
| 🧪 Préstamos con historial: «Prestado antes» na ficha (quen e canto tempo), días que leva fóra (vermello desde 30) e aviso no Inicio dos que levan máis dun mes | Dec 2026 |
| 🧪 «A miña colección» → «Seleccionar»: marcar varios xogos e cambiarlles o estado ou a visibilidade, engadilos a unha lista (ou a unha nova) ou quitalos dunha vez | Dec 2026 |
| 🧪 Engadir xogo → «Varios»: pegar unha lista ou abrir un CSV (tamén a exportación da colección de BGG, con «Teño»/«Quero ter» por xogo), ata 150 de vez, resumo, «Parar» e sen duplicados | Dec 2026 |
| Widget Escala en Ferramentas + páxina `/escala` + hook + SQL | Ago 2026 |
| AdminBggSync (ruta + menú) | Ago 2026 |
| Notas de partida persistentes en localStorage | Ago 2026 |
| Bug presets aplicados sempre | Ago 2026 |
| 🧪 Portadas do catálogo cárganse só ao achegarse ao desprazar (menos datos no móbil); miniaturas con `alt` e carga diferida | Dec 2026 |
| 🧪 Torneos por mesas: partidas de 3+ xogadores en varias roldas, mesas repartidas pola app, puntos por posto (3/2/1), resultados a man ou desde o Marcador | Dec 2026 |
| 🧪 «Que xogamos?»: filtro por categorías e mecánicas (p. ex. só cooperativos) e etiquetas en cada suxestión; aparece cando o catálogo as teña | Dec 2026 |
| 🧪 Admin → «Categorías e mecánicas»: completar o catálogo desde a ficha pública de BGG (só os campos baleiros) e xogos novos xa con categorías e mecánicas | Dec 2026 |
| 🧪 Partidas → «Torneos»: todos contra todos ou eliminatoria 1 contra 1, emparellamentos automáticos, resultados a man ou desde o Marcador, campión, compartir co grupo | Dec 2026 |
| 🧪 Partidas → «Clasificación»: vitorias, partidas e % por persoa, filtro por xogo e por grupo, campións de cada xogo | Dec 2026 |
| 🧪 Temporizador: alarma con son e vibración ao acabar a conta atrás, botón para silenciala | Dec 2026 |
| 🧪 Partidas: filtros por xogo e por persoa, resumo (partidas, tempo, máis xogado, vitorias) e ligazóns entre a ficha e o historial | Dec 2026 |
| 🧪 Partidas: editar unha partida gardada (data, duración, puntos, gañadores, nomes, notas) e eliminala con confirmación | Dec 2026 |
| 🧪 Marcador: despois de gardar, aviso con «Outra partida» (mesmos xogadores, marcador a cero) e «Ver en Partidas» (a partida sae resaltada) | Dec 2026 |
| 🧪 Marcador → «Rematar partida»: resumo con duración e gañador editables, gárdase en Partidas e suma +1 xogada na túa colección. Cores douradas con transparencia (fondos e bordos tinguidos) que antes non se vían | Dec 2026 |
| 🧪 App máis lixeira ao abrir (páxinas pouco usadas e Admin cárganse ao entrar) e retoques de móbil/accesibilidade (lapis visible na vista lista, −/+ máis doados de tocar, aria-label nos botóns só con icona) | Dec 2026 |
| 🧪 Ficha: «Se che gusta este…» con xogos parecidos (familia, notas, perfil); «Que xogamos?»: etiqueta e filtro «Sen estrear» | Dec 2026 |
| 🧪 Editor de «Como se xoga» en castelán: pestanas GL/ES, vista previa e reprodutor no idioma da pestana, copiar o galego para traducir | Dec 2026 |
| 🧪 Editor de «Como se xoga» con vista previa en directo do paso que se escribe e botóns «Ver desde aquí» / «Ver toda» | Dec 2026 |
| 🧪 Aviso «Instalar Xōgun» no inicio (botón en Android/Chrome, instrucións en iPhone), escondible 30 días | Dec 2026 |
| 🧪 PWA: Xōgun instalable na pantalla de inicio (manifest, iconas, service worker que abre a app sen rede e non garda datos) | Dec 2026 |
| 🧪 Comparador revisado para o móbil (pantalla completa, sen scroll lateral, mellor nota e etiquetas en común resaltadas, busca sen recargar o catálogo) | Dec 2026 |
| 🧪 Ficha → Info → «Código de barras»: ver, vincular, corrixir os números e mover un código mal vinculado (quen o creou ou admin) | Dec 2026 |
| 🧪 «+ Teño» nas tarxetas da ludoteca do grupo e da colección doutra persoa | Dec 2026 |
| 🧪 Escáner de códigos de barras en Engadir xogo: cámara (BarcodeDetector) ou números a man; código coñecido → engadir á colección; novo → vincular a un xogo do catálogo (`game_barcodes`) | Dec 2026 |
| 🧪 Calendario: botón «Engadir ao meu calendario» (.ics) en cada sesión, confirmación antes de eliminar unha sesión, cambiar a resposta Vou/Non vou despois de responder, botóns máis grandes e con aria-label | Dec 2026 |
| 🧪 Como se xoga con infografías SVG por paso (ExplainerArt) + foto opcional por paso (games.guide_images) | Nov 2026 |
| 🧪 Disposición na mesa (TableLayout.jsx, games.guide_layout): vista cenital na diapositiva de Preparación, na ficha e con vista previa no editor | Nov 2026 |
| 🧪 15 xogos con explicación e disposición (Azul, Dixit, The Mind, Just One, Codenames, Catan, Carcassonne, 7 Wonders, 7 Wonders Duel, Wingspan, Hanabi, Jaipur, Exploding Kittens, Skull, Cascadia) | Nov 2026 |
| 🧪 Todo en castelán agás os nomes dos xogos: textos soltos con tx(), categorías, mecánicas, avatares, Top 10, Onda, roles, CSV, erros das /api e fundas (label_es) | Dec 2026 |
| 🧪 Explicacións en castelán (guide_*_es + localizeGuide; voz en castelán) | Dec 2026 |
| 🧪 App en galego e castelán (tx() + dicionario es.js, selector de bandeira) | Dec 2026 |
| 🧪 Ficha máis aproveitada: no móbil miniatura + título + datos en etiquetas (sen ocos), estados compactos; pasos con resumo; mesa e vídeo lado a lado en pantallas grandes | Dec 2026 |
| 🧪 Fundas: games.sleeves, editor na ficha, páxina /fundas coa lista da compra agrupada por medida | Dec 2026 |
| 🧪 Música de fondo xerada (lib/ambient.js): Taberna, Bosque, Lounge, Espazo, Tensión; botón flotante | Dec 2026 |
| 🧪 Engadir xogos rápido (QuickAddGame + api/bgg-lookup): busca no catálogo e en BGG por nome ou ligazón, ficha enchida soa, portada, estado na colección; modo «Varios» cunha lista | Dec 2026 |
| 🧪 Vista mosaico compacta (3 columnas no móbil) | Dec 2026 |
| 🧪 Completar portadas (Admin): ráfaga coa cámara, pegar ligazón (descárgase ao bucket) e busca automática na páxina pública de BGG (api/admin-cover.js) | Dec 2026 |
| 🧪 Explicacións: Secret Hitler, Campy Creatures, Flip 7, Flip 7: With a Vengeance (engadido ao catálogo), Side Effects, Hex Effects (parte 9) | Dec 2026 |
| 🧪 Barra de navegación inferior no móbil (Xogos, Que xogamos?, Ferramentas, Partidas) | Nov 2026 |
| 🧪 Inicio con sesión = panel (continuar partida, Que xogamos?, cifras, prestados, grupos, últimos xogos) | Nov 2026 |
| 🧪 Busca do catálogo sen acentos | Nov 2026 |
| 🧪 Botóns das tarxetas visibles en móbil (sen hover) | Nov 2026 |

---

*Cando probes algo marcado 🧪, pásao a ✅ ou abre un bug. Ao iniciar sesión con Claude, pega este ficheiro xunto co PROJECT_CONTEXT.md.*
