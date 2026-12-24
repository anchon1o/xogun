# PROJECT_CONTEXT — Xōgun

> **Instrución para Claude:** Este documento contén todo o contexto necesario para continuar o desenvolvemento de Xōgun. Léeo completo antes de responder. Non preguntes cousas que xa están aquí. Responde en galego.
>
> **Arranque de sesión:** Se o usuario non indica tarefa, pregunta: "Que facemos hoxe — confirmamos o despregue pendente (§0), seguimos co roadmap, revisamos o BACKLOG, ou queres auditoría?"

---

## 0. Estado de despregue (revisar primeiro)

Novembro 2026: a base antiga (proxecto Supabase propio "xogun") pausouse e abandonouse. Xōgun vive agora no proxecto Supabase **cousas** (`https://ofupwqrzbtzykvnyocue.supabase.co`), no seu propio **esquema `xogun`** (non en `public`), compartido con outras apps de Antonio.

Feito:
- [x] SQL `sql/cousas-1` a `cousas-4` executados en cousas
- [x] Usuario admin `ancho` (`ancho@xogun.app`) creado en Authentication
- [x] Variables de Vercel apuntando a cousas

Pendente de confirmar con Antonio:
- [x] Esquema `xogun` exposto na Data API (sen el a app non le nada e falla en silencio: avatar «?» e colección baleira)
- [ ] Repo substituído por esta versión e build de Vercel OK
- [ ] Probado: login, colección (311 + 109), panel Admin → Usuarios, feedback, Top 10
- [x] Executado `sql/cousas-5-valoracions-e-capas.sql`
- [x] Executar `sql/cousas-6-guias-e-partidas.sql` (guía rápida e partidas visibles para quen xogou)
- [x] Executar `sql/cousas-7-prestamos.sql` (préstamos: `loaned_to`, `loaned_at` en `user_games`)
- [x] Executar `sql/cousas-8-grupos-e-explicacions.sql` (grupos, explicacións en 6 pasos con 5 exemplos, perfís só para membros)
- [x] Executar `sql/cousas-10-codigos-de-barras.sql` (táboa `game_barcodes` para o escáner)
- [x] `sql/cousas-11-torneos.sql` aplicado (táboa `tournaments`)
- [x] `sql/cousas-12-torneos-mesas.sql` aplicado (formato «Por mesas» nos torneos)
- [x] `sql/cousas-13-historial-prestamos.sql` aplicado (táboa `game_loans`)
- [x] `sql/cousas-14-quero-xogar.sql` aplicado (táboa `play_wishes`)
- [x] `sql/cousas-15-propostas-grupo.sql` aplicado (táboas `group_proposals`, `group_proposal_votes`)
- [x] `sql/cousas-16-pechar-proposta.sql` aplicado (pechar proposta → sesión; convidados ven as sesións)
- [x] `sql/cousas-17-resumo-quedada.sql` aplicado (función `session_matches` para o resumo da quedada)
- [x] `sql/cousas-18-foto-partida.sql` aplicado (`matches.photo_url` e función `session_match_photos`)
- [x] `sql/cousas-19-quen-leva.sql` aplicado (táboa `session_bring`, quen leva cada xogo á quedada)
- [x] `sql/cousas-20-pedir-prestado.sql` aplicado (táboa `loan_requests`, pedir xogos prestados)
- [x] `sql/cousas-21-xa-o-devolvin.sql` aplicado (`loan_requests.return_claimed_at`, función `claim_loan_return`)
- [x] `sql/cousas-22-quero-ter.sql` aplicado (`user_games.wish_priority`, `wish_price`)
- [x] `sql/cousas-23-expansions.sql` aplicado (`games.base_game_id`)
- [x] `sql/cousas-24-expansions-partida.sql` aplicado (`matches.expansion_ids`)
- [x] `sql/cousas-25-onde-o-gardo.sql` aplicado (`user_games.location`)
- [x] `sql/cousas-26-estado-copia.sql` aplicado (`user_games.copy_note`, `copy_note_shared`)
- [x] `sql/cousas-27-regras-da-casa.sql` aplicado (táboa `house_rules`)
- [x] `sql/cousas-28-dubidas-de-regras.sql` aplicado (táboa `rule_questions`)

**Plan de traballo:** ver «🗺️ Plan de traballo» en BACKLOG.md (Colección → Partida → Organizar).

---

## 0b. Decisións de produto (novembro 2026)

- **Foco:** 1) colección, 2) ferramentas para a partida, 3) algo entre usuarios para organizar a que xogar. Non converter Xōgun nunha rede social.
- **Fóra do menú** (o código queda): Xogo social, Escala, Top 10 e Retos (hai apps propias de roles ocultos e de quedadas). O Calendario queda, para partidas e competicións.
- **Sen API de BGG:** non se usa token nin sincronización. De BGG só queda `bgg_id` para o botón «Ver en BoardGameGeek». Non se amosa a nota de BGG (cambia co tempo e non estamos conectados).
- **Valoracións propias:** táboa `game_ratings` (1–10), calquera membro valora calquera xogo sen telo; a media é a «Media Xōgun» (vista `game_rating_stats`). Un trigger mantén `user_games.personal_rating` igual.
- **Imaxes:** foto da caixa desde o móbil ou URL pegada. As fotos redúcense no navegador (800 px, WebP ~30–60 KB) e gárdanse no bucket público `xogun-capas` de Supabase Storage.
- **Catálogo compartido:** cada xogo existe unha soa vez; cada persoa o engade á súa colección cun toque. Xogos novos de non-admins quedan pendentes de aprobación.
- **Fichas:** guía rápida en 4 bloques (`guide_setup`, `guide_turn`, `guide_end`, `guide_tips`; texto libre, «- » = punto), manual (`rules_url`) e vídeos. Componente `QuickGuide`, tamén no botón «Guía» de Ferramentas.
- **Ferramentas:** a sesión (xogo + xogadores) gárdase en localStorage (`xogun.session`, caduca 18 h) cun `sessionId`; cada ferramenta garda o seu estado con `useToolState(nome, inicial)` (`xogun.tool.<sessionId>.<nome>`). «Nova sesión» bórrao todo. Marcador, Turnos, Temporizador, Banco de recursos e Obxectivos xa o usan. `useWakeLock` mantén a pantalla acesa.
- **Que xogamos? (`/que-xogamos`, `PlannerPage`):** persoas + tempo (30 min / 90 min / 4 h / 8 h) + quen leva xogos (eu e amizades; usa `user_games` con status `owned`, respectando visibilidade) + tipo (complexidade). Amosa: programa para sesións ≥ 3 h (enche o 80 % do tempo, ponderado pola Media Xōgun), xogos para todos xuntos e, desde 6 persoas, para dúas mesas. A selección gárdase como lista ou cópiase para o grupo.
- **Vídeos:** prioridade sobre a guía escrita. O primeiro titorial vese dentro da ficha (youtube-nocookie, carga ao tocar).
- **Préstamos:** `user_games.loaned_to` (texto libre, a persoa pode non ter conta) e `loaned_at`. Na ficha (só se o tes como «Teño»), distintivo na tarxeta, filtro «Prestados» e «Que xogamos?» non os ofrece.
- **Confirmacións:** nunca `confirm()` do navegador; usar `confirmDialog(mensaxe, { danger })` de `components/shared/ConfirmHost` (montado en App).
- **Orde da lista de xogos:** nome, media Xōgun, máis curtos, engadidos recentemente (lémbrase en localStorage).
- **Modelo social:** un catálogo único; colección de cada persoa con visibilidade por xogo (privada / só amigos / pública). «Só amigos» = amizades aceptadas + compañeiros de calquera grupo (`xogun.shares_group`). Grupos (`groups`, `group_members`) con código de 6 letras; crear/entrar por RPC `create_group` / `join_group`; quen crea é admin do grupo. Páxinas `/grupos`, `/grupos/:id` (membros + ludoteca combinada) e `/coleccion/:userId`.
- **Explicación «como se xoga»:** 6 campos (`guide_theme` De que vai, `guide_goal` Obxectivo, `guide_setup` Preparación, `guide_turn` Como se xoga, `guide_end` Fin e quen gaña, `guide_tips` Ollo con…). Unha idea por liña. Vese con `ExplainerPlayer` (pantallas tipo historias, avance automático, voz con speechSynthesis), obxectivo 1–5 min (`explainerSeconds`). Definición en `components/collection/explainer.js`. Se non hai explicación, vídeo de YouTube.
- **Ficha (`GameDetail`):** pantalla completa no móbil, 2 columnas desde `md`; pestanas Xogar / Notas / Partidas / Info; estado da colección, veces xogado e préstamo na columna esquerda.
- **Partidas:** vense as creadas por un mesmo e aquelas nas que se xogou (`xogun.is_match_player`, SECURITY DEFINER para evitar recursión entre políticas).

---

## 1. Que é Xōgun

Aplicación web de xestión de colección de xogos de mesa en galego, para uso privado dun grupo de amigos (~420 xogos). Catálogo compartido con moderación, colección persoal, capa social, ferramentas para partidas e xogos party multidispositivo. Nome oficial con macron: **Xōgun**.

---

## 2. Stack e fluxo de traballo

| Capa | Tecnoloxía |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS (+ lucide-react) |
| Backend | Supabase proxecto **cousas**, esquema **`xogun`** (PostgreSQL + Auth + RLS) |
| Serverless | Vercel Functions en `/api` (**CommonJS obrigatorio**) |
| Despregue | Vercel, autodeploy desde `main` |

- **Repo:** `github.com/anchon1o/xogun` (público) · rama única `main`
- **Sen terminal local.** Antonio edita en GitHub web / GitHub Desktop.
- **Cliente Supabase** creado con `{ db: { schema: 'xogun' } }` (en `src/lib/supabase.js` e en `api/_admin.js`). Toda táboa nova vai no esquema `xogun`.
- **SQL:** `sql/cousas-1..4` instalan todo desde cero no esquema xogun (cada parte empeza con `SET search_path TO xogun, extensions`). Para reinstalar: `DROP SCHEMA xogun CASCADE;` e executar 1→4. Ao executar no SQL Editor, escoller "Run without RLS" (o script xa activa RLS onde toca). Novas migracións: empezar sempre con `SET search_path TO xogun, extensions;` e nunca `DROP TABLE` sen esquema (en cousas hai táboas doutras apps con nomes iguais en `public`).
- **Fluxo de entrega:** Claude xera ficheiros completos → verifica balance de chaves/paréntese e coherencia imports/exports → zip → indica a **ruta exacta** de cada ficheiro e se é NOVO ou substitúe → Antonio sube → Vercel desprega. SQL aparte, executado a man en Supabase → SQL Editor, sempre idempotente (`IF NOT EXISTS`, `DROP POLICY IF EXISTS`).
- **Leccións aprendidas:** non asumir que un ficheiro existe porque o mencione a documentación (varios non existían: WavelengthGamePage, useWavelengthGame, AdminBggSync). Se un import falla en Vercel con "Could not resolve", o ficheiro falta ou está noutra carpeta. Cando un ficheiro se modifica en varias entregas, partir sempre da versión máis recente.

---

## 3. Deseño visual

- Tema escuro (fondo `#0d0d0d`), acento dourado `#c8a96e`, fonte display **Cinzel** (`font-display`)
- Clases propias: `card`, `card-hover`, `btn-primary`, `btn-secondary`, `btn-ghost`, `input`, `label`, `badge`, `modal`, `modal-backdrop`, `modal-header`, `modal-footer`, `section-title`, `section-subtitle`, `tab-active`, `tab-inactive`
- Cores Tailwind: `xogun-bg`, `xogun-card`, `xogun-surface`, `xogun-border`, `xogun-text`, `xogun-muted`, `xogun-accent`, `xogun-red`
- Avisos ao usuario: `useToast()` → `toast.success / error / info`. Evitar `confirm()` nativo (usar modal propio)
- Favicon: casco dourado sobre `#0d0d0d` (`public/favicon.svg`), mesmo SVG que o Splash de `App.jsx`

---

## 4. Base de datos (~36 táboas)

```
profiles, avatars, friendships, app_config,
game_categories, game_mechanics, games, game_edit_suggestions,
user_games, game_lists, game_list_items,
score_templates, matches, match_players, playlists, playlist_tracks,
notifications, challenges, session_invites, activity_log,
character_sheet_templates, characters,
social_games, social_game_players, social_game_roles, social_game_votes,
wavelength_games, wavelength_players, wavelength_guesses, wavelength_secrets,
feedback,
top10_games, top10_players, top10_answers, top10_prompts
```

- **RLS** activado en todas as táboas con datos de usuario. Desactivado adrede en `game_categories`, `game_mechanics`, `wavelength_secrets`, `top10_prompts` (lectura pública).
- **Sen Supabase Storage:** imaxes de xogos = URLs externas (BGG); avatares = SVG inline en `avatars`.
- `social_vote_tally()` é `SECURITY DEFINER` (reconto anónimo de votos). Todas as funcións do esquema teñen `search_path = xogun, extensions, public`.
- Categorías/mecánicas = `INTEGER[]` en `games` (`category_ids`, `mechanic_ids`), non táboa M:N.
- Admin detéctase con `profiles.is_admin`; moderador con `profiles.is_moderator`.
- **Usuarios:** login só con nome de usuario; internamente email `usuario@xogun.app`. Créanse só desde Admin → Usuarios (`/api/admin-*`, que comproban o token e `is_admin` con `api/_admin.js`). Non hai trigger sobre `auth.users` (en cousas compártese auth con outras apps). `is_active = false` impide entrar.
- `user_games.times_played` = contador de veces xogado.

---

## 5. Estrutura de ficheiros (resumo)

```
xogun/
├── api/            _admin.js, _bggTags.js (utilidades, non son ruta), admin-create/update/delete-user.js, admin-cover.js, admin-game-tags.js, bgg-lookup.js  (CommonJS)
├── public/         favicon.svg, brand/logo.svg
├── src/
│   ├── App.jsx     Router + PrivateRoute / AdminRoute + FeedbackButton global
│   ├── contexts/   Auth, AppConfig, Theme, GameSession, MusicPlayer, Toast
│   ├── hooks/      useGames, useCollection, useFriendships, useMatches, useStats, useNotifications,
│   │               useChallenges, useSocialGame, useWavelengthGame, useTop10Game, useFeedback, …
│   ├── lib/        supabase, achievements, characterTemplates, exportMatches, soundEffects, …
│   ├── components/
│   │   ├── shared/ GameCard, GameListRow, GameFilters, FeedbackButton, MyFeedbackPanel,
│   │   │           WidgetErrorBoundary, FullscreenButton, ImagePreview, Logo
│   │   ├── collection/ GameForm, GameDetail, BggImport, GameListsPanel, GameCompareModal
│   │   └── tools/  17 widgets (inclúe SocialGame/Wavelength/Top10 LauncherWidget)
│   └── pages/      Home, Login, Games, Tools, Matches, Profile, Friends, Stats, Challenges, Calendar,
│                   SocialGamePage (/social), WavelengthGamePage (/escala), Top10GamePage (/top10)
│       └── admin/  AdminLayout + Users, Catalog, Games, Images, Suggestions, Presets, Avatars,
│                   Features, Appearance, ActivityLog, BggSync (/admin/bggsync), Feedback (/admin/feedback)
├── sql/        cousas-1-estrutura, cousas-2-migracions, cousas-3-catalogo, cousas-4-admin-e-coleccion, cousas-5-valoracions-e-capas
├── PROJECT_CONTEXT.md, BACKLOG.md, ESTRUTURA.md, MANUAL-USUARIO.md
```

**Patrón dos xogos multidispositivo** (Social, Escala, Top 10): `createXGame(userId)` xera código de 6 letras e crea sala; hook `useXGame(code, userId)` fai polling cada 3 s, auto-une ao usuario, expón `isHost`; páxina con `EntryScreen` (crear / unirse / última sala en localStorage) e `RoomScreen`; widget lanzador en Ferramentas.

---

## 6. Funcionalidades

**Funcionando:** catálogo con moderación · colección (4 estados, valoración, visibilidade por entrada) · listas · importación BGG individual e masiva · ficha enriquecida · comparador · ferramentas con sesión compartida · Xogo social (Lobo, Mafia, BotC, Avalon, Mentiroso) · Escala · amizades, retos, calendario RSVP · estatísticas + 13 logros · notificacións internas · panel admin completo · rol moderador · toasts.

**Feito na última sesión (pendente de despregar/probar, ver §0):**
- Sistema de feedback in-app: botón flotante discreto → fallo/proposta → `feedback`; o usuario ve os seus envíos no perfil; admin xestiona estados (Novo → En progreso → Feito → Descartado) con nota e notificación ao autor
- Exportar CSV (colección en GamesPage modo colección; estatísticas en StatsPage)
- Contador +/− de veces xogado nas tarxetas e filas (só en modo colección)
- Paxinación "Cargar máis" (60 en 60) no catálogo
- `WidgetErrorBoundary` arredor de cada ferramenta
- Modal propio para borrar playlists (MusicWidget)
- **Top 10**: xogo party con xuíz rotativo. Categoría → cada un escribe resposta en segredo → o xuíz ordénaas sen ver autores → puntos (n − posto + 1) → marcador acumulado. Mínimo 3 xogadores. O anfitrión inicia e pasa de rolda; o xuíz pecha respostas e confirma a orde.

---

## 7. Roadmap

- **v0.1.1** ✅ Escala completa, AdminBggSync conectado, notas persistentes, favicon
- **v0.2** ✅ (pendente despregar) P01–P05
- **v0.3** ✅ (pendente despregar) Feedback in-app (P06), Top 10 (P07)
- **v0.4** — PWA (P09), modo torneo (P10), recomendacións (P11), exportar .ics (P12)
- **v1.0** — decisión multi-comunidade (P13), mercado de plantillas (P14)

Detalle e estados en **BACKLOG.md**.

---

### Decisións nov 2026 (cont.)
- P36: "Como se xoga" nunca é só texto: cada paso leva infografía SVG xerada (ExplainerArt.jsx) e pódese substituír por unha foto propia (games.guide_images JSONB, clave = campo do paso).
- P37: No móbil, navegación principal en barra inferior; o menú de usuario queda arriba.
- P38: Con sesión, a portada é un panel persoal; sen sesión segue a portada de dúas metades.
- P40: Disposición na mesa en texto (games.guide_layout), unha peza por liña «zona: tipo [número] texto»; zonas centro/arriba/abaixo/esquerda/dereita/xogador e «xogadores: N». Debúxase en SVG (TableLayout.jsx) con lenda numerada.
- P41: Portadas sen API de BGG: /api/admin-cover (admin) le a páxina pública do xogo (JSON itemrep/imagepage ou og:image) ou unha URL pegada, descarga a imaxe e gárdaa en xogun-capas. Nunca se gardan ligazóns externas.
- P42: Engadir xogos: QuickAddGame mira primeiro no catálogo (por nome sen acentos e bgg_id) e despois en BGG vía /api/bgg-lookup (calquera membro; só lectura). Os datos veñen de api.geekdo.com/api/geekitems; a busca usa o buscador da web de BGG. O formulario manual queda como «Escribir a man».
- P43: Fundas en games.sleeves [{w,h,count,label}] (mm; w/h null = medida descoñecida). /fundas suma as dos xogos que tes.
- P44: Música de fondo sen ficheiros: Web Audio xerativo (src/lib/ambient.js), botón flotante á esquerda; segue soando ao cambiar de páxina.
- P45: Idiomas: galego (por defecto) e castelán. Todo texto de interface vai con `tx("texto galego")` (src/i18n) e a súa tradución en src/i18n/es.js; con variables, `tx("Quedan {0} xogos", n)`. O selector de bandeira (só a actual á vista) cambia o idioma e recarga a páxina. As datas usan `locale` de src/i18n. As explicacións teñen versión castelá en games.guide_*_es (theme, goal, setup, turn, end, tips, layout); localizeGuide() úsaas cando o idioma é castelán e existe guide_goal_es; se non, amósase o galego. Na disposición en castelán as palabras clave (zona e tipo) van en galego e só se traducen os textos. Os nomes dos xogos NUNCA se traducen (quedan como na edición que se ten). Os textos do catálogo gardados en galego na base de datos (categorías, mecánicas, avatares, frases de Top 10, conceptos de Onda, roles dos xogos sociais) tradúcense ao amosalos con tx() e entradas en es.js; as mensaxes de erro das /api tradúcense en src/lib/adminApi.js. As fundas levan label (galego) e label_es; amósanse con sleeveLabel().
- P46: Códigos de barras sen BGG: táboa `game_barcodes` (code EAN/UPC 8–14 díxitos → game_id). Calquera membro vincula un código novo; corrixir só quen o creou ou admin. Escáner con `BarcodeDetector` do navegador e, se non existe (iPhone), escribir os números.
- P47: Na ficha (pestana Info) vense e vincúlanse os códigos de barras (`GameBarcodes`). Non se borran vínculos (non hai política DELETE): un código mal vinculado móvese ao xogo correcto (update de game_id) ou córrixense os números, só quen o vinculou ou admin. `BarcodeInput` (cámara + números) compártese co escáner de Engadir xogo.
- P48: «Eu tamén o teño» = botón «+ Teño» fóra do botón da tarxeta (`AlsoHaveButton`); se o xogo estaba como Quero/Favorito, pasa a Teño.
- P49: PWA sen push: `public/sw.js` só garda o shell (index.html e `/assets/` con hash) e iconas; NUNCA `/api` nin outros dominios (Supabase, fontes, YouTube). Navegacións primeiro á rede (cada despregue vese ao recargar). Ao cambiar a estratexia, subir `CACHE` (`xogun-shell-vN`). O rexistro vai nun script en `index.html` (fóra do bundle) e sáltase en localhost; `?sw=1` forza o rexistro para probar.
- P50: Aviso de instalación (`InstallHint`, só no panel de inicio): `beforeinstallprompt` captúrase en `index.html` en `window.__xogunInstall` (evento `xogun-install-ready`); en iPhone instrucións a man. «Agora non» garda `xogun.installHint.hiddenUntil` (30 días).
- P51: Editor de «Como se xoga» con vista previa en directo (`GuidePreview`, mesmos compoñentes ca ExplainerPlayer); o reprodutor pódese abrir desde o formulario co texto sen gardar.
- P52: O editor de «Como se xoga» ten pestanas GL/ES: cada unha edita os seus campos (`guide_*` ou `guide_*_es`) e a vista previa/reprodutor amosan só ese idioma, sen mesturar. Na disposición en castelán zona e tipo seguen en galego. As fotos por paso (`guide_images`) son comúns aos dous idiomas.
- P53: Recomendacións na ficha (`GameRecommendations`): sen API externa, calculadas no cliente. Peso: mesma familia (nome antes de «:») 4, mecánica 2, categoría 1, cada persoa que deu ≥ 7 aos dous xogos 1,5, perfil (complexidade, duración, xogadores) ata 3, e (Media Xōgun − 6) × 0,4 con 2+ notas. Expansións só se son da mesma familia. GameDetail garda un rastro interno para abrir un recomendado e «Volver» ao anterior.
- P54: «Sen estrear» en «Que xogamos?» = ningunha das persoas escollidas ten `times_played > 0` nese xogo e non hai partida rematada visible.
- P55: Páxinas pouco usadas, xogos fóra do menú e Admin cárganse con `lazyPage(() => import(...))` (src/lib/lazyPage.jsx) e `<Suspense>` no Layout e AdminLayout. As páxinas principais (Inicio, Xogos, Ferramentas, Que xogamos?, Login) seguen no bundle inicial. Se falla a carga dun anaco (despregue novo), recarga unha vez (`xogun.chunkReload` en sessionStorage).
- P56 (dec 2026): Antonio deixa as decisións pendentes a criterio de Claude. Decidido: non facer a subscrición .ics (3.3); arranxar a cor de acento con opacidade (4.0); nova Fase 4 «Na mesa» = gardar a partida desde o Marcador (4.1–4.2). Os resumos para Antonio, sempre en castelán.
- P57: Cores do tema con opacidade: `withAlpha()` en tailwind.config.js (color-mix sobre a variable CSS). As clases `xogun-*/N` funcionan para todas as cores con var.
- P58: «Rematar partida» no Marcador garda a partida (duración desde `session.startedAt`, gañador editable) e suma +1 a `times_played` só na colección de quen a garda (RLS: cada un só toca a súa). Os xogadores da sesión gárdanse como `guest_name`.
- P59: Tras gardar no Marcador, `score.lastSaved` (aviso) e `score.startedAt` (inicio da partida seguinte, prevalece sobre `session.startedAt`) gárdanse con `useToolState`. Partidas acepta `?partida=<id>` para resaltar unha. Fase 4 rematada (dec 2026); seguinte fase proposta: «Despois da partida» (historial por xogo e por persoa en Partidas con filtros, e editar/borrar unha partida gardada con confirmDialog).
- P60 (dec 2026): Fase 5 «Despois da partida» aprobada por delegación (P56). Editar/eliminar partidas só quen as creou (RLS `matches` e `match_players`; `match_players` bórrase en cascada). Eliminar unha partida non resta `times_played`. Nos xogadores con conta o nome non se edita; nos convidados si (`guest_name`).
- P61 (dec 2026): Partidas acepta `?xogo=<game_id>` (filtro inicial por xogo) ademais de `?partida=<id>`. Os filtros de persoa agrupan polo nome amosado (conta ou convidado), igual ca `useGameStats`. O resumo conta só partidas rematadas do filtro actual. Fase 5 rematada.
- P62 (dec 2026): Plan rematado; Claude propón Fase 6 «Liga do grupo» (6.1 clasificación sen táboas novas, 6.2 torneo sinxelo). Se Antonio non di nada, empézase pola 6.1. Temporizador: alarma Web Audio + vibración ao chegar a 0, silenciable (`sound` en `useToolState('timer')`).
- P63 (dec 2026): Clasificación (6.1) calculada no cliente desde as partidas visibles en Partidas, sen táboas. Persoas agrupadas polo nome amosado. Filtro de grupo: partidas con 2+ membros; membro = conta no grupo ou nome igual ao `display_name` dun membro. Seguinte: 6.2 torneo (probablemente táboa nova en `sql/`).
- P64 (dec 2026): Torneos (6.2) na táboa `tournaments` (`sql/cousas-11-torneos.sql`): xogadores como nomes (igual ca o Marcador) e roldas en JSON `[[{id, a, b, winner: 'a'|'b'|'draw'|null, match_id}]]`; `b = null` = descansa/pasa directo. Só 1 contra 1. Liga: vitoria 3, empate 1, desempate vitorias → menos partidas. Eliminatoria: sen empates, rolda seguinte automática, só se edita a última rolda. Ve e anota quen o creou e os membros do grupo escollido; elimina só quen o creou. Desde Torneos, o mando chama `startSession(xogo, [a, b], null, { tournament })`; a sesión garda `tournament` e o Marcador, ao gardar, chama `saveTournamentResult` e quítao da sesión. Sen a táboa, `useTournaments` usa localStorage (`xogun.tournaments`). Fase 6 rematada; proposta Fase 7 «Catálogo máis rico» (categorías/mecánicas) e torneos por mesas.
- P65 (dec 2026): Fase 7 «Catálogo máis rico» empezada por delegación (P56/P64). Categorías e mecánicas desde a ficha pública de BGG (geekitems, sen API nin token): `api/_bggTags.js` ten a táboa de equivalencias nome galego da BD → nomes de BGG (categorías, mecánicas, subdominios como «Strategy Games»/«Family Games», e familias só por expresión regular, p. ex. escape room → «Fuga»). Se se renomea unha categoría ou mecánica na BD hai que cambiar a clave alí. `/api/admin-game-tags` (requireAdmin) só enche campos baleiros salvo `overwrite`. `bgg-lookup` devolve tamén `category_ids`/`mechanic_ids` e QuickAddGame gárdaos.
- P66 (dec 2026): Filtro de etiquetas en «Que xogamos?» (7.2): categorías e mecánicas fúndense nunha etiqueta polo nome amosado (minúsculas), así «Cooperativo» categoría e mecánica son o mesmo chip. Varias escollidas = AND. Gárdanse en `xogun.planner.tags` (nomes). O bloque só se amosa se algún xogo dispoñible ten etiquetas.
- P67 (dec 2026): Torneos por mesas (7.3): formato `tables`; cada rolda é unha lista de mesas `{id, table: [nomes], places: {nome: posto} | null, match_id}`. Puntos por posto 3/2/1/0 (`tablePoints`), desempate vitorias → menos partidas. Todas as roldas xéranse ao crear (`tablesRounds`, minimiza compañeiros repetidos). `isTables()` recoñece o formato polas roldas, porque mentres non se execute `sql/cousas-12-torneos-mesas.sql` (amplía o CHECK de `format`, require DROP CONSTRAINT e por iso non se aplica desde a tarefa automática) gárdanse como 'league'. Na sesión de Ferramentas, `tournament.players` (mesa) en vez de `a`/`b`; o Marcador pasa `scores` en `onSaved` e `placesFromResult` calcula os postos. Fase 7 rematada.
- P68 (dec 2026): Imaxes de xogos sempre con `loading="lazy"` (agás a que se ve ao abrir); `ImagePreview` non precarga con `new Image()` (prop `eager` se fai falta). Plan rematado; proposta Fase 8 «Colección máis cómoda» (8.1 pegar lista/CSV, 8.2 selección múltiple na colección).
- P69 (dec 2026): Fase 8 «Colección máis cómoda» empezada por delegación. «Varios» en Engadir xogo le listas e CSV con `parseGameList` (src/lib): cabeceira de nome recoñecida (objectname/name/nome/nombre/title…), `objectid`/`bgg_id` evita buscar en BGG; se hai columna `own` (exportación de BGG) cada xogo leva o seu estado (own → Teño, wishlist/want/wanttobuy → Quero ter, o resto sen marcar), só se o estado global non é «Só ao catálogo». Límite `MAX_LIST` = 150. `addToMine(id, estado)` acepta estado por xogo.
- P70 (dec 2026): Selección múltiple (8.2) só en «A miña colección»: capa por riba de cada tarxeta/fila (non se tocan GameCard nin GameListRow); as accións aplícanse só aos escollidos visibles co filtro actual, nunha consulta (`.in('game_id', …)`). Quitar en bloque pide confirmDialog. Engadir a unha lista non duplica (UNIQUE list_id, game_id) e pon os novos ao final. Fase 8 rematada; proposta Fase 9 «Colección ao día» (historial de préstamos e xogos esquecidos).
- P71 (dec 2026): Fase 9 «Colección ao día» empezada por delegación. Historial de préstamos en `game_loans` (user_id, game_id, loaned_to, loaned_at, returned_at; RLS só o dono; sen DELETE). `user_games.loaned_to/loaned_at` segue sendo o préstamo actual; `lendGame` escribe nos dous (`logLoanStart` pecha calquera aberto e abre outro; `logLoanEnd` pecha o aberto ou, se non había, garda o préstamo xa pechado). Sen a táboa todo funciona sen historial. «Préstamo longo» = máis de 30 días (`LONG_LOAN_DAYS`).
- P72 (dec 2026): «Xogos esquecidos» (9.2) = «Teño»/favorito non prestado cuxa última partida rematada visible (finished_at → started_at → created_at) ten máis de 183 días, ou sen partidas e `times_played` 0. Con `times_played` > 0 e sen partidas non se amosa (data descoñecida). Os nunca xogados barállanse cunha semente do día. Fase 9 rematada; proposta Fase 10 «Quedada do grupo» (10.1 lista «Quero xogar», 10.2 votar a proposta de «Que xogamos?» no grupo).
- P73 (dec 2026): Fase 10 «Quedada do grupo» empezada por delegación. «Quero xogar» en `play_wishes` (user_id, game_id; PK dupla; ve a propia persoa, amizades aceptadas e compañeiros de grupo; insert/delete só o dono). `usePlayWishes.js`: `useMyPlayWishes` (evento `xogun:wishes-changed`) e `fetchPlayWishes(ids)`. En «Que xogamos?» conta quen o quere entre as persoas escollidas (as que levan xogos, que son as que van): orde primeiro por número de persoas que o queren e despois pola nota; no programa a puntuación sobe 1,5 por persoa. Só se suxiren xogos que leva alguén.
- P74 (dec 2026): Propostas ao grupo (10.2) en `group_proposals` (group_id, created_by, title, play_on DATE opcional, items JSONB `[{game_id, owners}]`) e `group_proposal_votes` (PK proposal_id+game_id+user_id). RLS: ven e crean os membros do grupo (`is_group_member`); elimina quen a creou ou admin do grupo; cada un pon/quita só os seus votos. Ao mandar avísase aos outros membros con `notifyUser` (tipo `group_proposal`, ligazón `/grupos/<id>?proposta=<id>`, que resalta e baixa ata ela). Orde dos xogos: votos → orde de envío. `useGroupProposals.js` (`sendProposal`, `useGroupProposals`), `components/groups/GroupProposals.jsx`. Fase 10 rematada; proposta Fase 11 «Despois da quedada» (pechar proposta → sesión no Calendario; lembrete de propostas sen votar).
- P75 (dec 2026): Fase 11 «Despois da quedada» empezada por delegación. Pechar unha proposta (quen a creou ou admin do grupo; política UPDATE `group_proposals_update`) crea unha sesión planificada en `matches` (status 'planned'; un só xogo → `game_id`, varios → `game_id` null e `game_name` «A · B») con `session_invites` e aviso `session_reminder` a `/calendario?sesion=<id>`; a proposta garda `match_id`, `closed_at` e `chosen` (UUID[]) e xa non se vota. Os convidados ven a sesión e os outros convidados polas políticas novas `matches_select_invited` e `session_invites_select_same_session` (función SECURITY DEFINER `xogun.is_session_invitee`). `planned_at` gárdase sempre como ISO desde a hora local (antes ía sen zona e Postgres tomábaa como UTC).
- P76 (dec 2026): Lembrete do Inicio (11.2, `components/groups/GroupReminders.jsx`): consulta directa a `group_proposals` dos meus grupos (30 días), os meus votos e, para as pechadas, `matches` (status planned, de −4 h a +21 días) e o meu `session_invites.rsvp`. «Sen votar» = ningún voto meu na proposta (non por xogo). As quedadas só saen se a RLS me deixa ver a sesión (convidado ou creador). Fase 11 rematada; proposta Fase 12 «Día da quedada» (Xogar agora desde a sesión; resumo da quedada no grupo).
- P77 (dec 2026): Xanelas: para pechar con Escape usar `useEscapeKey(onClose, aberta)` (src/hooks); só responde a última rexistrada e ignórase se hai un confirmDialog aberto (`role="alertdialog"`). Os formularios longos (GameForm, plantilla de marcador) non se pechan con Escape para non perder o escrito. Botóns só con icona sempre con `aria-label={tx(...)}`.
- P78 (dec 2026): Dicionarios de idioma cargados á demanda: `src/i18n/index.js` exporta `loadLang()` (importa `es.js` só en castelán) e `main.jsx` agárdao antes de `import('./boot.jsx')`, que monta React. Non importar `App` nin compoñentes desde `main.jsx` (as constantes con tx() ao cargar sairían en galego). `vite.config.js` (`preloadBoot`) engade o modulepreload de boot ao index.html. Un idioma novo = ficheiro en src/i18n e caso en `loadLang`.
- P79 (dec 2026): As ferramentas de `ToolsPage` cárganse con `lazyTool` (lazyPage + lista `toolLoaders`) dentro de `<Suspense>`; ao montar a páxina, `preloadTools()` descarga as demais en `requestIdleCallback` para que o service worker as garde e funcionen sen rede. Unha ferramenta nova engádese igual (`const XWidget = lazyTool(() => import(...))`). En `GamesPage`, GameForm, QuickAddGame, GameCompareModal e BggImport tamén con lazyPage (fallback: fondo de xanela cun círculo).
- P80 (dec 2026): Caixas de busca de xogos con `SearchInput` (src/components/shared): `type="search"`, `enterKeyHint="search"`, X propia (a do navegador escóndese en index.css), Escape baléiraa sen pechar a xanela. Login: `autocomplete="username"`/`"current-password"` e mensaxe propia sen rede (non «contrasinal incorrecto»).
- P81 (dec 2026): Nunca escoitar Escape con `window.addEventListener('keydown')` nunha xanela: sempre `useEscapeKey` (inclúe ficha, comparador e ExplainerPlayer; este segue escoitando as frechas e o espazo pola súa conta). Así só se pecha a de máis arriba.
- P82 (dec 2026): Para mandar texto a outras persoas (convites, listas, ligazóns de sala) usar `shareOrCopy(text, { title })` de `src/lib/share.js`: en pantallas táctiles con `navigator.share` abre o menú do sistema; no ordenador copia. Devolve 'shared' | 'copied' | 'cancelled' | 'failed' (aviso só en 'copied' e 'failed'). O botón di «Compartir» se `canNativeShare()` e «Copiar» se non. Copiar só (códigos, contrasinais): `copyText`.
- P83 (dec 2026): Xanelas: o fondo leva `modal-backdrop` ou a xanela `role="dialog" aria-modal="true"`; con calquera dos dous na páxina, `html` queda con `overflow: hidden` (regra `:has` en index.css; ollo: `html` ten `overflow-x: hidden`, así que o bloqueo vai en `html`, non en `body`). Unha xanela nova sen `modal-backdrop` debe levar `aria-modal="true"`; nunca poñer estas marcas en algo que estea sempre montado (bloquearía o desprazamento).
- P84 (dec 2026): Campos de texto no iPhone a 16 px (se non, Safari amplía ao enfocar): regra en `index.css` dentro de `@supports (-webkit-touch-callout: none)` + `(pointer: coarse)`. Nunca usar nomes de utilidades de Tailwind (`.text-sm`) como selector en CSS propio: Tailwind copiaría a regra en cada `@apply` desa clase; usar `[class~="text-sm"]`. Campos de números enteiros positivos con `inputMode="numeric"`, decimais `"decimal"`; os que admiten negativos (puntos) sen inputMode. Non se usa `maximum-scale` no viewport (impediría ampliar a quen o precisa).
- P85 (dec 2026): Bloques que se abren cun toque pero levan botóns dentro (non poden ser `<button>`) usan `{...clickableProps(fn)}` de `src/lib/clickable.js`: tabIndex 0, Intro/Espazo só se a tecla é no propio bloque, e marco dourado con `:focus-visible` (`[data-clickable]` en index.css). Botóns que só se ven con hover no ordenador levan tamén `md:group-focus-within:opacity-100`.
- P86 (dec 2026): Movemento reducido: `@media (prefers-reduced-motion: reduce)` en `index.css` deixa animacións e transicións a 0,01 ms (agás `animate-spin`). Desprazamentos por código sempre con `behavior: scrollBehavior()` (`src/lib/motion.js`), nunca `'smooth'` directamente.
- P87 (dec 2026): Sen rede, `OfflineBanner` (dentro da cabeceira de `Layout`) avisa cos eventos `online`/`offline`. Os cambios feitos sen rede NON se gardan nin se poñen en cola (só as ferramentas, en localStorage); o texto do aviso non debe prometer que se gardarán despois.
- P88 (dec 2026): `RouteEffects` (dentro de Layout) fai scrollTo(0,0) cando cambia a ruta (non os parámetros ?…) e a navegación non é POP, e pon `document.title` = «Páxina · Xōgun» segundo o primeiro segmento (táboa `TITLES`; unha páxina nova engádese alí). As páxinas que resaltan un elemento desprázanse despois (rAF/timeout), así que non chocan. Menús despregables: pechar con `useEscapeKey` e `pointerdown` fóra.
- P89 (dec 2026): Nas ferramentas, quitar un xogador que xa ten puntos (Marcador) pide confirmDialog; sen puntos quítase directamente. Botóns de icona nas ferramentas con zona táctil ≥ 28 px e `aria-label`; os que só se ven con hover levan `md:` (no móbil sempre visibles).
- P90 (dec 2026): Borrar varias cousas dunha vez nas ferramentas (todas as notas, etc.) sempre con confirmDialog; borrar unha soa cousa sen datos importantes pode ir directo. `FullscreenButton` só pon a súa zona táctil (`p-1.5 -m-1.5`) se non se lle pasa `className`.
- P91 (dec 2026): Ferramentas con información secreta (Repartir roles): só un segredo á vista de cada vez e nunca visible tras recargar (o «visto» vai en useState, non en useToolState); o repartimento si se garda con `useToolState` para non cambialo ao recargar. Volver repartir pide confirmDialog.
- P92 (dec 2026): Formularios en xanela (plantilla de marcador…): tocar o fondo só pecha se non hai nada escrito; X e «Cancelar» pechan sempre. `createPreset(uid, nome, config, { approved })`: as plantillas de admin gárdanse aprobadas.
- P93 (dec 2026): En Amigos, a páxina e a busca usan a mesma instancia de `useFriendships` (props), así `sent` actualízase ao mandar unha solicitude. Buscas contra a BD mentres se escribe: con pausa (~300 ms) e descartando respostas vellas. Campos de código (grupo): limpar espazos/símbolos e pasar a maiúsculas no onChange, sen `maxLength` (cortaría o texto pegado antes de limpalo).
- P94 (dec 2026): Listas (`GameListsPanel`): unha soa instancia de `useGameLists` (o panel pasa `deleteList` ao detalle) e `refetch` ao volver se cambiaron os xogos. Buscadores de xogos que filtran o catálogo: cargalo unha vez (`useGames()`) e filtrar no cliente con `normalizeText`, nunca `useGames({ search })` por letra.
- P95 (dec 2026): Gardar formularios: comprobar sempre o `{ error }` que devolve a función (p. ex. `updateProfile`) antes de dicir «Gardado»; se falla, `toast.error`. Botóns de crear con estado «Creando...» e protección contra dobre toque. Os avisos de convite a unha sesión levan a `/calendario?sesion=<id>`.
- P96 (dec 2026): Antonio deixa a Claude a prioridade das melloras. Orde: Fase 12 arranxos baratos que afectan á mesa (buscas que descargan o catálogo por letra ou con acentos) → Fase 13 «Día da quedada» (aprobada) → Fase 14 pulido (estatísticas, catálogo lixeiro, Admin, revisións móbil, castelán). A tarefa automática segue o plan de BACKLOG.md.
- P97 (dec 2026): Buscas por nome en Xogos (catálogo e colección) e na colección doutra persoa: sempre no cliente con `normalizeText`; `useGames` non recibe `search` (cada letra non volve pedir o catálogo). «Xogar agora» (13.1) sae nas sesións planificadas do mesmo día ou a ±12 h; xogadores = quen creou + `rsvp = 'going'` (nomes amosados); quedadas con varios xogos (`game_id` null, `game_name` «A · B») búscanse no catálogo por nome exacto. Non se liga a sesión planificada coa partida que se garde despois.
- P98 (dec 2026): Resumo da quedada (13.2) coa función SECURITY DEFINER `xogun.session_matches(p_session)`: só para quen creou a sesión ou está convidado; devolve as partidas `finished` gardadas polo creador ou os convidados (calquera rsvp) con `COALESCE(started_at, finished_at, created_at)` entre planned_at −6 h e +18 h, cos xogadores (nome amosado ou convidado, winner) en JSON. Non se ligan partidas á sesión. Sen a función, o bloque non sae. «Partidas por mes» de Estatísticas = sempre os 6 últimos meses seguidos; meses con `toLocaleDateString(locale, { month: 'short' })`.
- P99 (dec 2026): As consultas de listas de xogos (useGames, useCollection, useGameLists, useGroups, UserCollectionPage, GameRecommendations) usan `GAME_LIST_COLUMNS` de `hooks/useGames.js`, nunca `games(*)`: sen `description` nin `guide_*`. Quen precise eses campos usa `useFullGame(game)` / `fetchFullGame(game)` (completan o mesmo obxecto; `isFullGame` = ten `guide_goal`). GameDetail e GameForm xa o fan; GameForm non se amosa ata ter o xogo enteiro (evita gardar explicacións baleiras). Unha columna nova de `games` que se vexa en tarxetas ou filtros hai que engadila a `GAME_LIST_COLUMNS`. Ferramentas → Guía e Partidas cargan o xogo con `select('*')` pola súa conta. Admin → Usuarios: `is_active` null = activo; desactivar envía `is_active: u.is_active === false`.
- P100 (dec 2026): Inicio con sesión, orde fixa: continuar partida → quedadas do grupo → Que xogamos? → cifras (ligazóns) → prestados (3) → esquecidos → grupos → instalar → últimos → portadas (admin) → Ferramentas. `GamesPage` acepta `?ver=coleccion` (e `&estado=prestados`) para abrir «A miña colección» e borra o parámetro ao aplicalo. Listas longas no móbil recortadas con «Ver máis»: quedadas do Inicio 4, ludoteca do grupo 24 (+48), xente do grupo 6, xogos por proposta 5 (pechadas: os escollidos). Se só sobraría 1, amósase enteiro.
- P101 (dec 2026): CSV exportados sempre con `downloadCSV` de `src/lib/exportMatches.js`: separador «;» (Excel gl/es), BOM UTF-8, `\r\n`; nome con `csvFilename(tx("partidas"), …)` (sen acentos, no idioma da app). Clasificación exportable (`exportLeaderboardToCSV`). Fase 14 e plan rematados; proposta Fase 15 «Partida máis rica» (15.1 marcador por roldas con gráfica en `matches.scores`; 15.2 foto da mesa).
- P102 (dec 2026): Fase 15 empezada por delegación. Roldas do Marcador (15.1): seguen gardándose por xogador en `match_players.score.rounds` (xa existía); `matches.scores` queda `{nome: total}` porque EditMatchModal o reescribe e o le `placesFromResult`. A gráfica (`ScoreChart`, SVG propio sen librarías) usa os acumulados (`cumulative` de `lib/scoreRounds.js`) e só se amosa con 2+ roldas e se as roldas suman o total gardado (`roundsFromMatchPlayers`). «Anotar rolda» completa con 0 a quen ía atrasado para aliñar as roldas.
- P103 (dec 2026): Foto da mesa (15.2) en `matches.photo_url` (URL pública de `xogun-capas/partidas/…`, 1200 px WebP con `uploadMatchPhoto`). Súbese ao escollela, antes de gardar a partida; quitar a foto só pon a columna a null (borrar ficheiros do bucket só admin). Ao gardar, se falla con foto reinténtase sen ela (base sen a columna) e avísase. EditMatchModal só envía `photo_url` se cambiou. O resumo da quedada colle as fotos coa función nova `session_match_photos` (mesmas regras ca `session_matches`; non se cambiou esa para evitar DROP FUNCTION). Visor: `PhotoViewer`/`MatchPhotoThumb` en `components/matches/MatchPhoto.jsx`. Fase 15 rematada; proposta Fase 16 «Recordos das partidas» (16.1 fotos na ficha; 16.2 compartir o resultado).
- P104 (dec 2026): Fase 16 feita por delegación. Fotos na ficha (16.1): `useGameStats` pide `photo_url` (se falla, repite sen ela) e devolve `photos`; `MatchPhotoStrip` / `PhotoViewer` (con `children` debaixo da foto que non pechan). Compartir resultado (16.2): `matchShareText` / `shareMatch` en `src/lib/matchShare.js` (postos por puntos, empates co mesmo posto) e `ShareMatchButton` (toast só en 'copied'/'failed'); en Partidas para calquera partida rematada visible; no Marcador `onSaved` engade `date`, `durationMins` e `photoUrl` a `score.lastSaved`. Proposta Fase 17 «Na mesa sen rede» (17.1 cola local para gardar partidas sen conexión — cambia P87, que hoxe di que non se pon nada en cola; 17.2 quen leva cada xogo á quedada).
- P105 (dec 2026): Fase 17 empezada por delegación. Cambia P87: as partidas do Marcador → «Rematar partida» SI se gardan sen rede, nunha cola en localStorage (`xogun.pendingMatches`, por usuario; `src/lib/pendingMatches.js`: `queueMatch`, `saveFinishedMatch`, `flushPendingMatches`, `usePendingMatches`, evento `xogun:pending-matches-changed`). Ponse en cola se `navigator.onLine === false` ou o erro é de rede (`isNetworkError`); os erros da base non. As partidas novas levan `id` xerado no cliente (o reintento con 23505 só completa os xogadores, que se actualizan por nome). `PendingMatchesSync` (no Layout) sobe ao montar, en `online`, ao volver visible e cada 60 s; +1 a `times_played` ao subir. Partidas de torneo en cola: o resultado do torneo anótase a man. O resto de cambios sen rede segue sen gardarse (nin en cola).
- P106 (dec 2026): Quen leva cada xogo (17.2) en `session_bring` (match_id, game_id, user_id; PK tripla), clave por sesión planificada de `matches`. Ven e marcan quen creou a sesión e os convidados (función SECURITY DEFINER `xogun.is_session_participant`); cada un quita só as súas. Na interface marcan só o creador e os convidados con rsvp distinto de 'not_going'. Varios poden marcar o mesmo xogo (aviso en vermello). Xogos: os `chosen` da proposta pechada ou, no Calendario, `game_id` ou o `game_name` «A · B» buscado por nome exacto. `SessionBring` é autónomo (só `matchId`). Fase 17 rematada; proposta Fase 18 «Antes da quedada» (18.1 lembrete no Inicio do que levas; 18.2 «Que xogamos?» co que leva cada un).
- P107 (dec 2026): Fase 18 feita por delegación. `BringReminder` (Inicio, debaixo de GroupReminders): as miñas filas de `session_bring` en sesións `planned` de −4 h a +21 días; avisa de duplicados (outras filas co mesmo match+game), préstamo (`loaned_to` da miña colección) e rsvp 'not_going'. «Que xogamos?» → «Para unha quedada» (18.2): sesións planificadas nas próximas 3 semanas nas que son creador ou convidado; escollela pon `ownerIds` e `people` = creador + convidados con rsvp ≠ 'not_going' (engádense a `members` aínda que non sexan amizades) e os xogos con `session_bring` nesa sesión entran aínda que o dono non estea entre os donos, van primeiro (`byScore`) e +3 no programa. A quedada escollida non se garda en `xogun.planner`. Proposta Fase 19 «Despois da compra» (19.1 «Quero ter» visible no grupo; 19.2 aviso cando un xogo de «Quero xogar» entra na colección de alguén do grupo).
- P108 (dec 2026): Fase 19 feita por delegación. 19.1 sen táboas: en «Os que queremos» do grupo, `ownersByGame` (status 'owned' dos membros) marca «Xa o ten» e ordena eses despois; filtro «Ninguén do grupo o ten». Na ficha, `useGameOwners` xa traía os 'wishlist': «Queren telo tamén». 19.2 sen táboas nin triggers: `queueWishNotify` (src/lib/wishNotify.js) chámase desde `useCollection.addToCollection` e `updateMany` cando un xogo pasa a 'owned' e a visibilidade non é 'private'; xunta 3 s, le `play_wishes` dese xogo (a RLS só deixa ver amizades e compañeiros de grupo) e manda un `notifyUser` tipo `wish_available` (🎯) por persoa, ligazón `/coleccion/<dono>`. Non repite aviso (dono:persoa:xogo en `xogun.wishNotified`, últimos 500). O texto vai no idioma de quen engade o xogo. `BggImport` (upsert masivo directo) non avisa. Proposta Fase 20 «Préstamos entre nós» (20.1 pedir prestado; 20.2 que me prestaron).
- P109 (dec 2026): Fase 20 feita por delegación. Peticións de préstamo en `loan_requests` (game_id, owner_id, requester_id, note ≤ 200, status pending/accepted/declined/cancelled/returned, answered_at, returned_at; índice único parcial: unha `pending` por xogo+dono+quen pide). RLS: ven só as dúas persoas; insire quen pide, activo, e só se pode ver o xogo como «Teño»/favorito do dono (a subconsulta respecta a visibilidade de `user_games`); actualiza o dono (calquera estado) e quen pide (só cancelar). Sen DELETE. Aceptar (`acceptLoanRequest`, desde o Inicio do dono) pon `user_games.loaned_to` = nome amosado de quen pide e abre fila en `game_loans`; «Devolto» (`lendGame(null)`) chama `closeAcceptedLoans` (accepted → returned). Avisos `loan_request` (📦, ligazón `/?prestamos=1`, que baixa á sección), `loan_accepted` (🤝), `loan_declined`. «Que me prestaron» = peticións miñas aceptadas. `useGameOwners` trae tamén `loaned_to`. Proposta Fase 21 «Préstamos máis doados» (21.1 pedir desde as tarxetas do grupo; 21.2 «Xa o devolvín» de quen o ten).
- P110 (dec 2026): Fase 21 feita por delegación. `QuickBorrowButton` (tarxetas do grupo «Os que temos» e da colección doutra persoa «Ten») abre unha xanela con `BorrowGame`; a páxina pasa `loan = useLoanRequests(userId)` para saber se xa se pediu; non sae se todos os donos o teñen prestado. «Xa o devolvín» (21.2): quen pediu chama `claim_loan_return` (SECURITY DEFINER, só pon `return_claimed_at` na súa petición aceptada); o dono ve `returnClaims` no Inicio: «Si, xa o teño» = `confirmLoanReturn` (user_games sen prestar + `logLoanEnd` + `closeAcceptedLoans`), «Aínda non o teño» = `return_claimed_at` a null e aviso. Aviso tipo `loan_return` (📦). Proposta Fase 22 «Valorar despois de xogar».
- P111 (dec 2026): Fase 22 feita por delegación. Nota despois de xogar sen táboas novas: `rateGame(userId, gameId, valor)` en `hooks/useGameRating.js` (upsert en `game_ratings` + aviso a `useRatingStats`). Marcador (22.1): `lastSaved.gameId` e `lastSaved.rated` (número ou 'skip'); `RateAfterMatch` só pregunta se non hai nota previa e hai rede. Inicio (22.2): `RatePlayedGames` = partidas `finished` con `game_id` dos últimos 45 días (`RATE_DAYS`) creadas por min ou con `match_players.user_id` = eu, menos os xogos con nota miña; «Agora non» gárdase no dispositivo (`xogun.rateSkip`, 300 últimos). Botóns 1–10 comúns (`NumberScale`). Proposta Fase 23 «Colección en números».
- P112 (dec 2026): Fase 23 feita por delegación, sen táboas novas. `CollectionStats` (Estatísticas) calcula todo no cliente coa colección de `useCollection` (nota = `user_games.personal_rating`, que o trigger mantén igual a `game_ratings`; «na casa» = owned + favorite). `GamesPage` acepta `?ver=coleccion&estado=<owned|wishlist|played|favorite|prestados>`. `GroupTopRated` (páxina do grupo) le `game_ratings` dos membros (a RLS deixa ler a calquera membro) con `games(...)` embebido; mínimo 2 notas do grupo se hai 3+ membros e algún xogo as ten. Proposta Fase 24 «Antes de mercar».
- P113 (dec 2026): Fase 24 feita por delegación. «Quero ter» con `user_games.wish_priority` (1 moitas ganas, 2 algún día, 3 se aparece barato; null = sen dicir) e `wish_price` (NUMERIC €, null = sen prezo); só se usan con status wishlist e consérvanse se cambia o estado. `WishDetails`/`WishlistSummary`/`WishBadge` en `components/collection/WishDetails.jsx`; o bloque só sae se a fila trae a columna (`hasWishColumns`). Orde `priority` de GamesPage só na colección (no catálogo úsase nome). «Próbao antes de mercalo» (`TryBeforeBuy`) substitúe o texto «Antes de mercalo…» de 19.1: «Xogalo na próxima quedada» = engadir a `play_wishes`; «Pedirllo prestado» baixa a `#borrow-game`. Proposta Fase 25 «Ferramentas da mesa».
- P114 (dec 2026): Fase 25 feita por delegación, sen táboas novas. Plantilla de marcador por xogo (25.1): a escolla gárdase no dispositivo en `xogun.scoreTemplateByGame` ({gameId: {v: id|'none', t}}, 200 últimos; `src/lib/scoreTemplatePick.js`: `scoreTemplatesOf` ordena aprobadas → máis novas, `pickTemplate`, `rememberTemplate`). O contexto expón `setScoreTemplate`; o Marcador só cambia de plantilla sen puntos. Quen empeza (25.2): `useStarters()` en `src/lib/starters.js`, gardado en `xogun.tool.<sessionId>.first.starters` (bórrase con «Nova sesión»), sincronizado co evento `xogun:starters-changed`; apuntar de novo antes de 3 min substitúe a última (`RESPIN_MS`), o botón «Seguinte partida» non. Turnos garda `turns.starterAt` para non repetir o aviso. Proposta Fase 26 «Despois da quedada, en números».
- P115 (dec 2026): Fase 26 feita por delegación, sen táboas novas. Historial de quedadas (26.1, `GroupSessionHistory`): propostas pechadas do grupo cuxa sesión (`matches.planned_at`) pasou hai 6 h ou máis, ata 12, con `session_matches`/`session_match_photos` por sesión (só as que a RLS deixa ver). `SessionSummary.jsx` exporta `SessionMatchList`, `sessionChampion` e `fmtMins`. Rivais (26.2, `computeRivals` en `src/lib/rivals.js`): só partidas `finished` nas que estou (user_id ou nome = o meu `display_name`), persoas agrupadas polo nome amosado en minúsculas; ambos gañadores = empate. «Quen máis che gaña» / «A quen máis lle gañas» con 3+ partidas xuntos. Proposta Fase 27 «Expansións» (27.1 `games.base_game_id`; 27.2 expansións agrupadas baixo o xogo base).
- P116 (dec 2026): Fase 27 «Expansións» empezada por delegación. `games.base_game_id` (UUID → games, ON DELETE SET NULL, CHECK ≠ id; `sql/cousas-23-expansions.sql`, aplicado) e en `GAME_LIST_COLUMNS`. Cámbiao só quen engadiu o xogo ou admin (RLS de games); `ExpansionLink` comproba que o update devolveu fila. Un xogo base nunca é á vez expansión (o buscador só ofrece xogos con `base_game_id` null). Non se enche automaticamente polo nome no catálogo existente (moitos «Familia: …» son independentes); só ao engadir desde BGG con `is_expansion` (`bgg-lookup` devolve `base_bgg_ids` de `links.expandsboardgame`; se non, nome antes de «:» = nome exacto no catálogo). `familyName` en `src/lib/expansions.js`.
- P117 (dec 2026): Fase 27 rematada (27.2). `groupExpansions(list, getGame)` (src/lib/expansions.js) agocha as expansións só se o seu base está na mesma lista. Colección: agrúpanse salvo ao buscar, ao seleccionar ou se se escolleu «Velas soltas» (`xogun.looseExpansions`); `GameCard`/`GameListRow` reciben `expansionCount`. «Que xogamos?»: agrupa antes dos filtros de tipo, «Sen estrear» e «Quero xogar»; quen quere xogar ou leva unha expansión suma ao base. Ficha do base: `GameExpansions` (só se o xogo non é expansión). Proposta Fase 28 «Expansións na mesa» (28.1 expansións usadas na partida, columna nova en `matches`; 28.2 veces por expansión na ficha).
- P118 (dec 2026): Fase 28 feita por delegación. Expansións usadas nunha partida en `matches.expansion_ids` (UUID[] de games.id; null = só o base; `sql/cousas-24-expansions-partida.sql`, aplicado). `ExpansionPicker` (en `components/matches/MatchExpansions.jsx`) ofrece as expansións aprobadas con `base_game_id` = xogo da partida; primeiro as que alguén visible ten (owned/favorite). `saveFinishedMatch` trata `photo_url` e `expansion_ids` como columnas opcionais (se a base as rexeita, repite sen elas: `photoLost`/`expansionsLost`). EditMatchModal só envía `expansion_ids` se cambiou. `useGameStats` devolve `expansions` [{id, count, last}] e `baseOnly`; `ExpansionUsage` na pestana Partidas da ficha. Nomes por id con `useGameNames` (cache en memoria). Proposta Fase 29 «Onde está cada xogo» (29.1 ubicación por xogo en `user_games`; 29.2 filtro e aviso en «Que xogamos?»).
- P119 (dec 2026): Fase 29 feita por delegación. Ubicación de cada xogo en `user_games.location` (TEXT ≤ 40, null = sen dicir; `sql/cousas-25-onde-o-gardo.sql`, aplicado); só se usa con status owned/favorite e só se amosa na interface propia (ficha, tarxetas e filas de GamesPage, que só reciben a entrada propia), aínda que a RLS de `user_games` deixa ler a columna a quen ve a fila. Utilidades en `components/collection/GameLocation.jsx` (`usedLocations` agrupa con `normalizeText`, `locationOf` = null se prestado ou non está na casa, `cleanLocation`). Filtro de GamesPage (`placeFilter`: nome ou '__none'). «Que xogamos?» le só as miñas ubicacións (consulta propia; se a columna falta, nada). Proposta Fase 30 «Estado da túa copia» (30.1 nota do estado da copia en `user_games`; 30.2 amosala ao pedir/prestar).
- P120 (dec 2026): Fase 30 feita por delegación. Estado da copia en `user_games.copy_note` (TEXT ≤ 120, null = nada) e `copy_note_shared` (BOOLEAN, false por defecto; `sql/cousas-26-estado-copia.sql`, aplicado); só para owned/favorite. Utilidades en `components/collection/CopyNote.jsx` (`copyNoteOf` propia, `sharedCopyNote` doutra persoa só se `copy_note_shared`, `hasCopyNoteColumn`). Ollo: igual ca `location`, a RLS deixa ler a columna a quen ve a fila; «compartida» só decide se a interface a amosa a quen pide. `useGameOwners` pide as columnas e repite sen elas se fallan. Inicio do dono (LoanRequests): consulta propia das miñas notas dos xogos pedidos/devoltos. Proposta Fase 31 «Partidas máis cómodas» (31.1 buscar/filtrar partidas por data; 31.2 repetir unha partida pasada no Marcador).
- P121 (dec 2026): Fase 31 feita por delegación, sen táboas novas. Filtro de data en Partidas con `src/lib/matchPeriod.js` (clave '' | 'd30' | 'd90' | 'yAAAA' | 'mAAAA-MM'; `matchDate`: planificadas por `planned_at`, o resto `finished_at` → `started_at` → `planned_at` → `created_at`, en hora local). Aplícase tamén á Clasificación; a busca de texto (xogo, nomes, notas, `normalizeText`) non. «Xogar outra vez» = `startSession(xogo, nomes)` sen plantilla (o Marcador aplica a lembrada, P114) e `xogun.tools.active` = só Marcador, igual ca os torneos. Proposta Fase 32 «Xogos para a ocasión» (32.1 «Mellor con N xogadores» na ficha desde as partidas; 32.2 repetir unha quedada pasada en «Que xogamos?»).
- P122 (dec 2026): Fase 32 feita por delegación, sen táboas novas. «Por número de xogadores» (32.1): `useGameStats` agrupa as partidas rematadas visibles polo número de `match_players` (`byPlayers`: n, count, avgDuration, topWinner só con 2+ vitorias e sen empate); `PlayerCountStats` só sae con 2+ partidas; «sen probar» = números entre min_players e max_players (se max ≤ 10) sen partidas. «Repetir unha quedada» (32.2, `usePastSessions`): sesións `planned` de hai 6 h a 120 días nas que son creador ou convidado (6 últimas); xente = creador + rsvp ≠ 'not_going'; xogos = `session_matches` dese día ou, se non houbo, `game_id`/`game_name` «A · B» por nome exacto + `session_bring`. Escoller unha pasada desmarca a próxima (e ao revés) e non se garda en `xogun.planner`. Proposta Fase 33 «Novidades do grupo».
- P123 (dec 2026): Fase 33 feita por delegación, sen táboas novas. «Novo entre os teus» (33.1, `NewInCircle`): `user_games` con status owned/favorite e `created_at` nos últimos 21 días (`NEW_DAYS`) de amizades aceptadas + membros dos meus grupos (sen min); un xogo que pasa de «Quero ter» a «Teño» non conta (non hai data de cambio de estado). Vai no Inicio debaixo de esquecidos (P100: … esquecidos → novo entre os teus → grupos …). «Aínda sen estrear entre nós» (33.2, `GroupUnplayed`): «Teño» dos membros sen `base_game_id` e sen partida `finished` visible con 2+ membros (conta ou nome, igual ca a Clasificación); orde: membros que o queren xogar (`play_wishes`) → nº de donos → nome. Proposta Fase 34 «Noite de xogos».
- P124 (dec 2026): Fase 34 feita por delegación, sen táboas novas. «Sorpréndeme» (34.1, `SurprisePick`): candidatos = `together` de «Que xogamos?» (os que cumpren filtros, persoas e tempo); peso score² (`pickWeighted`, igual ca `buildProgram`); `surprisePool` quita os xa saídos na xanela e, se quedan outros, os escollidos; animación ~1,6 s con setTimeout (sen CSS) e saltada con `prefersReducedMotion()`. «Orde da noite» (34.2): `src/lib/nightPlan.js` garda `xogun.night` {games [{id,name,images,mins}], players [nomes], done [ids]} 24 h, independente da sesión (non a borra `clearToolStates`, que só toca `xogun.tool.*`); evento `xogun:night-changed`. Orde = orde en que se marcaron (`selected` é un Set). Xogadores ao empezar un xogo: os da sesión actual → os gardados (quedada escollida) → «Xogador 1». `ScoreWidget.handleSaved` chama `setNightDone(gameId)`. `ToolsPage.startFromNight` engade o Marcador ás ferramentas activas e `TabbedView` (key = sessionId, `initialId`) abre nel.
- P125 (dec 2026): Fase 35 feita por delegación, sen táboas novas. `xogun.night` garda tamén `results` {gameId: [{winners, mins, matchId, at}]}: `ScoreWidget.handleSaved` chama `setNightDone(id, true, {winners, mins, matchId})` (o mesmo matchId non se repite); desmarcar a man ou quitar o xogo borra os seus resultados. `nightSummary(night)` (partidas por orde de gardado, tempo, vitorias agrupadas polo nome en minúsculas); «Quen máis gañou» só con 2+ vitorias. `NightSummary` sae coa noite completa (tamén coa lista pechada) ou dentro da lista aberta. «Última vez que o xogaches» (`LastTimePlayed`, ficha → Xogar): `useGameStats` pide tamén `created_by` e `notes` e devolve `plays` (40 últimas); «estou» = `match_players.user_id` = eu ou convidado co nome igual ao meu `display_name`; se non, a última creada por min. Proposta Fase 36 «Regras da casa».
- P126 (dec 2026): Fase 36 feita por delegación. «Regras da casa» en `house_rules` (group_id, game_id, text ≤ 1000, updated_by, updated_at; PK group_id+game_id; `sql/cousas-27-regras-da-casa.sql`). RLS: ven, insiren e actualizan os membros do grupo (`is_group_member`), `updated_by` = quen escribe; sen DELETE (texto baleiro = sen regras). `useHouseRules(gameId, userId)` le os meus grupos (`group_members` → `groups`), as regras e os nomes de autor (consulta aparte a `profiles`); evento `xogun:house-rules-changed`. Sen a táboa, `available` = false e non sae nada. Compoñentes en `components/collection/HouseRules.jsx`: `HouseRules` (ficha, editable), `HouseRulesView` (Ferramentas → Guía), `HouseRulesBanner` (Marcador con `blankScores` e sen `lastSaved`). Proposta Fase 37 «Variantes e notas na partida».
- P127 (dec 2026): Fase 37 feita por delegación. 37.1: «Rematar partida» compón `matches.notes` con `composeMatchNotes(grupos, texto)` (HouseRules.jsx): unha liña «📜 Coas regras da casa de «grupo»» por grupo marcado en `MatchHouseRulesPicker` (por defecto todos os que teñen regras) + a variante escrita (≤ 500); só se envía `notes` se hai texto (non borra as notas dunha partida retomada). `score.variant` {gameId, groups, text} (useToolState) enche a seguinte partida do mesmo xogo. 37.2: «Dúbidas de regras» en `rule_questions` (id, group_id, game_id, question ≤ 300, answer ≤ 600 ou null, asked_by, answered_by, created_at, answered_at; `sql/cousas-28`). RLS: ven, preguntan (asked_by = eu) e responden os membros do grupo; DELETE quen preguntou ou `is_group_admin`. `useRuleQuestions` (evento `xogun:rule-questions-changed`; update/delete comproban que volveu fila). Proposta Fase 38 «Quen o explica».
- P39: A busca do catálogo faise no cliente con normalizeText (sen acentos).

## 8. Regras técnicas — NON TOCAR

| Regra | Razón |
|---|---|
| `/api/*.js` sempre CommonJS (`module.exports`) e `api/package.json` con `"type": "commonjs"` | O package.json raíz ten `"type": "module"`: sen ese ficheiro as funcións non cargan (erro 500) |
| Datos no esquema `xogun` de cousas, nunca en `public` | Base compartida con outras apps |
| `/api/admin-*` sempre con `requireAdmin` | Sen isto calquera podería crear admins |
| `vercel.json` con rewrite SPA a `/index.html` | Sen el, rutas directas dan 404 |
| Avatares = SVG na táboa `avatars` | Decisión tomada |
| Categorías/mecánicas = `INTEGER[]` en `games` | Non refactorizar a M:N |
| Funcións de reconto anónimo = `SECURITY DEFINER` | Len todas as filas sen expoñer as individuais |

---

## 9. Bugs xa corrixidos — non regresar

- `games` e `score_templates` sen política DELETE → rexeitos silenciosos
- Presets de admin gardábanse `approved: false` → flag `autoApprove`
- `characters.builtin_template_id` non existía → sempre D&D
- Presets de ferramentas aplicábanse sempre sobre a selección → só na primeira carga (`presetsLoaded`)
- Notas de partida perdíanse ao cambiar de xogo → `localStorage` por xogo
- Widget Escala faltaba en `ALL_WIDGETS` de ToolsPage
- `/api/admin-*` sen autenticación (calquera podía crear admins) → `requireAdmin`
- Activar/desactivar usuario fallaba en silencio por RLS → vai por `/api/admin-update-user`
- `supabase-schema.sql` creaba `session_invites` antes de `matches` → orde corrixida en `cousas-1`

---

## 10. Como actualizar este documento

Ao final de cada sesión: *"Actualiza o PROJECT_CONTEXT.md e o BACKLOG.md cos cambios desta sesión."* Claude xera os dous ficheiros; Antonio substitúeos na raíz do repo.

---

*Última actualización: novembro 2026 · v0.3.1 (migración a cousas + panel de usuarios)*
