-- Xōgun en cousas · Parte 8: grupos de colegas e explicacións «como se xoga»
-- Executar despois da parte 7. Pódese repetir sen problema.
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

-- ═════════════════════════════════════════════════════════════════════════════
-- 1. GRUPOS
-- Un catálogo para todos; cada quen a súa colección. Os grupos serven para ver
-- o que teñen os colegas sen ter que facerse amigos un a un.
-- ═════════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS groups (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 50),
  emoji      TEXT DEFAULT '🎲',
  code       TEXT NOT NULL UNIQUE,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS group_members (
  group_id  UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role      TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (group_id, user_id)
);
CREATE INDEX IF NOT EXISTS group_members_user ON group_members(user_id);

-- Funcións auxiliares (SECURITY DEFINER para non entrar en bucle coas regras)
CREATE OR REPLACE FUNCTION xogun.is_group_member(p_group UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = xogun, public AS $$
  SELECT EXISTS (SELECT 1 FROM xogun.group_members WHERE group_id = p_group AND user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION xogun.is_group_admin(p_group UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = xogun, public AS $$
  SELECT EXISTS (SELECT 1 FROM xogun.group_members WHERE group_id = p_group AND user_id = auth.uid() AND role = 'admin')
      OR EXISTS (SELECT 1 FROM xogun.profiles WHERE id = auth.uid() AND is_admin);
$$;

-- Comparto algún grupo con esta persoa?
CREATE OR REPLACE FUNCTION xogun.shares_group(p_other UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = xogun, public AS $$
  SELECT EXISTS (
    SELECT 1 FROM xogun.group_members a
    JOIN xogun.group_members b ON a.group_id = b.group_id
    WHERE a.user_id = auth.uid() AND b.user_id = p_other);
$$;

-- Código de 6 letras fácil de dictar (sen 0/O, 1/I/L)
CREATE OR REPLACE FUNCTION xogun.new_group_code()
RETURNS TEXT LANGUAGE plpgsql VOLATILE SET search_path = xogun, public AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  c TEXT;
BEGIN
  LOOP
    c := '';
    FOR i IN 1..6 LOOP
      c := c || substr(chars, 1 + floor(random() * length(chars))::int, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM xogun.groups WHERE code = c);
  END LOOP;
  RETURN c;
END $$;

-- Crear un grupo (quen o crea queda como admin)
CREATE OR REPLACE FUNCTION xogun.create_group(p_name TEXT, p_emoji TEXT DEFAULT '🎲')
RETURNS xogun.groups LANGUAGE plpgsql SECURITY DEFINER SET search_path = xogun, public AS $$
DECLARE g xogun.groups;
BEGIN
  IF NOT xogun.is_member() THEN RAISE EXCEPTION 'Só membros de Xōgun'; END IF;
  INSERT INTO xogun.groups (name, emoji, code, created_by)
  VALUES (trim(p_name), COALESCE(NULLIF(trim(p_emoji), ''), '🎲'), xogun.new_group_code(), auth.uid())
  RETURNING * INTO g;
  INSERT INTO xogun.group_members (group_id, user_id, role) VALUES (g.id, auth.uid(), 'admin');
  RETURN g;
END $$;

-- Entrar nun grupo co seu código
CREATE OR REPLACE FUNCTION xogun.join_group(p_code TEXT)
RETURNS xogun.groups LANGUAGE plpgsql SECURITY DEFINER SET search_path = xogun, public AS $$
DECLARE g xogun.groups;
BEGIN
  IF NOT xogun.is_member() THEN RAISE EXCEPTION 'Só membros de Xōgun'; END IF;
  SELECT * INTO g FROM xogun.groups WHERE code = upper(trim(p_code));
  IF g.id IS NULL THEN RAISE EXCEPTION 'Non existe ningún grupo con ese código'; END IF;
  INSERT INTO xogun.group_members (group_id, user_id) VALUES (g.id, auth.uid())
  ON CONFLICT DO NOTHING;
  RETURN g;
END $$;

-- Cambiar o código (se se filtrou)
CREATE OR REPLACE FUNCTION xogun.regenerate_group_code(p_group UUID)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = xogun, public AS $$
DECLARE c TEXT;
BEGIN
  IF NOT xogun.is_group_admin(p_group) THEN RAISE EXCEPTION 'Só a administración do grupo'; END IF;
  c := xogun.new_group_code();
  UPDATE xogun.groups SET code = c WHERE id = p_group;
  RETURN c;
END $$;

GRANT EXECUTE ON FUNCTION xogun.is_group_member(UUID), xogun.is_group_admin(UUID), xogun.shares_group(UUID),
  xogun.create_group(TEXT, TEXT), xogun.join_group(TEXT), xogun.regenerate_group_code(UUID)
  TO authenticated, service_role;

ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ver os meus grupos" ON groups;
CREATE POLICY "ver os meus grupos" ON groups FOR SELECT USING (xogun.is_group_member(id));
DROP POLICY IF EXISTS "admin do grupo edita" ON groups;
CREATE POLICY "admin do grupo edita" ON groups FOR UPDATE USING (xogun.is_group_admin(id));
DROP POLICY IF EXISTS "admin do grupo borra" ON groups;
CREATE POLICY "admin do grupo borra" ON groups FOR DELETE USING (xogun.is_group_admin(id));

DROP POLICY IF EXISTS "ver membros dos meus grupos" ON group_members;
CREATE POLICY "ver membros dos meus grupos" ON group_members FOR SELECT USING (xogun.is_group_member(group_id));
DROP POLICY IF EXISTS "saír ou expulsar" ON group_members;
CREATE POLICY "saír ou expulsar" ON group_members FOR DELETE USING (user_id = auth.uid() OR xogun.is_group_admin(group_id));
DROP POLICY IF EXISTS "admin cambia roles" ON group_members;
CREATE POLICY "admin cambia roles" ON group_members FOR UPDATE USING (xogun.is_group_admin(group_id));

GRANT ALL ON groups, group_members TO authenticated, service_role;

-- ── Coleccións: «Só amigos» = amizades + compañeiros de grupo ──────────────
DROP POLICY IF EXISTS "ver entradas segundo a súa propia visibilidade" ON user_games;
CREATE POLICY "ver entradas segundo a súa propia visibilidade"
  ON user_games FOR SELECT USING (
    auth.uid() = user_id OR
    (xogun.is_member() AND (
      visibility = 'public' OR
      (visibility = 'friends' AND (
        xogun.shares_group(user_id) OR
        EXISTS (SELECT 1 FROM friendships f WHERE f.status = 'accepted' AND
          ((f.requester = auth.uid() AND f.addressee = user_id) OR
           (f.addressee = auth.uid() AND f.requester = user_id)))
      ))
    ))
  );

-- Os perfís de Xōgun só os ven membros de Xōgun (en cousas hai usuarios doutras apps)
DROP POLICY IF EXISTS "perfís visibles para usuarios autenticados" ON profiles;
DROP POLICY IF EXISTS "perfís visibles para membros" ON profiles;
CREATE POLICY "perfís visibles para membros" ON profiles
  FOR SELECT USING (id = auth.uid() OR xogun.is_member());

-- ═════════════════════════════════════════════════════════════════════════════
-- 2. EXPLICACIÓN «COMO SE XOGA» EN 6 PASOS
-- Universo → Obxectivo → Preparación → Desenvolvemento → Fin e quen gaña → Dúbidas
-- (guide_setup, guide_turn, guide_end e guide_tips xa existen desde a parte 6)
-- ═════════════════════════════════════════════════════════════════════════════
ALTER TABLE games ADD COLUMN IF NOT EXISTS guide_theme TEXT;  -- Universo / temática
ALTER TABLE games ADD COLUMN IF NOT EXISTS guide_goal  TEXT;  -- Obxectivo
ALTER TABLE games ADD COLUMN IF NOT EXISTS guide_images JSONB DEFAULT '{}'::jsonb;  -- foto opcional por paso: { "guide_setup": url, ... }
ALTER TABLE games ADD COLUMN IF NOT EXISTS guide_layout TEXT;  -- disposición na mesa, unha peza por liña («zona: tipo texto»)

-- Exemplos (só se o xogo aínda non ten explicación)
UPDATE games SET
  guide_theme = 'Es un artesán que decora as paredes do palacio real de Évora cos azulexos portugueses.',
  guide_goal  = '- Collir azulexos de cores e completar filas no teu taboleiro
- Gaña quen máis puntos teña ao final',
  guide_setup = '- Cada persoa: un taboleiro e un marcador no 0
- Expositores no centro: 5 con 2 xogadores, 7 con 3, 9 con 4
- Pon 4 azulexos ao chou en cada expositor
- A ficha de «xogador inicial» vai ao centro da mesa',
  guide_turn  = '- Colle TODOS os azulexos dunha cor dun expositor; o resto vai ao centro
- Ou colle todos os dunha cor do centro (o primeiro en facelo leva a ficha de inicial)
- Colócaos nunha fila de preparación; os que sobran caen ao chan e restan
- Cando non quedan azulexos: cada fila completa pasa un azulexo á parede e puntúa',
  guide_end   = '- Remata a rolda na que alguén completa unha fila horizontal da parede
- Bonos: +2 por fila, +7 por columna, +10 por cor completa
- Gaña quen máis puntos teña',
  guide_tips  = '- Na parede non podes repetir cor nunha fila nin nunha columna
- O chan resta cada vez máis: -1, -1, -2, -2, -2, -3, -3'
WHERE name = 'Azul' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Un xogo de imaxinación con cartas ilustradas, cheas de escenas oníricas e estrañas.',
  guide_goal  = '- Dar pistas nin moi doadas nin moi difíciles
- Gaña quen chegue antes a 30 puntos (ou quen máis teña ao acabar as cartas)',
  guide_setup = '- Cada persoa recibe 6 cartas e un coello de cor
- Reparte as fichas de votación: tantas como xogadores
- Todos os coellos na saída do marcador',
  guide_turn  = '- O narrador escolle unha carta e di unha pista (palabra, frase, son…)
- O resto escolle da súa man a carta que mellor encaixa e dálla boca abaixo
- Barállanse, ponse boca arriba e cada quen vota cal é a do narrador
- Despois todos repoñen ata 6 cartas e o narrador pasa á esquerda',
  guide_end   = '- Se TODOS ou NINGUÉN acertan: narrador 0, resto 2 puntos
- Se non: narrador e quen acertou, 3 puntos
- Cada xogador gaña 1 punto por cada voto que reciba a súa carta',
  guide_tips  = '- A clave é a pista «xusta»: que a acerten algúns, non todos'
WHERE name = 'Dixit' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Un xogo cooperativo de telepatía: sen falar, o equipo intenta pensar como unha soa mente.',
  guide_goal  = '- Xogar entre todos as cartas do 1 ao 100 en orde crecente
- Superar os 12 niveis (10 con 3 persoas, 8 con 4)',
  guide_setup = '- Vidas e estrelas ninxa segundo o número de persoas (veno no manual)
- Nivel 1: cada persoa recibe 1 carta; nivel 2: 2 cartas; e así',
  guide_turn  = '- Non hai quendas: calquera xoga a súa carta máis baixa cando o sente
- Prohibido falar ou facer sinais
- Se alguén tiña unha carta máis baixa que a xogada: perdedes unha vida
- Unha estrela ninxa: todos descartan a súa carta máis baixa',
  guide_end   = '- Se superades o último nivel, gañades todos
- Se perdedes a última vida, perdedes todos',
  guide_tips  = '- Antes de cada nivel, poñede a man na mesa para concentrarvos'
WHERE name = 'The Mind' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Un xogo cooperativo de palabras: todos axudan a unha persoa a adiviñar.',
  guide_goal  = '- Adiviñar o maior número de palabras de 13 cartas
- O resultado final dí que tal o fixo o grupo',
  guide_setup = '- Baralla de 13 cartas no centro
- Cada persoa colle un taboleiro e un rotulador',
  guide_turn  = '- Quen adiviña colle unha carta sen mirala e di un número do 1 ao 5
- O resto le esa palabra e escribe UNHA pista en segredo
- Compárase: as pistas repetidas ou parecidas elimínanse
- Quen adiviña ve as pistas que quedan e ten un intento',
  guide_end   = '- Acerto: a carta queda gañada
- Fallo: perdes esa carta e a seguinte do mazo
- Pasar: só se perde esa carta
- Cando se acaban as cartas, contade as gañadas',
  guide_tips  = '- Pistas orixinais: se todos poñen a mesma, elimínanse'
WHERE name = 'Just One' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Espías de dous equipos que buscan os seus axentes nunha cuadrícula de nomes en clave.',
  guide_goal  = '- Atopar antes que o outro equipo todos os teus axentes
- Sen tocar nunca o asasino',
  guide_setup = '- Dous equipos (vermello e azul), cada un cun xefe de espías
- 25 cartas de palabras en cuadrícula de 5 × 5
- Os xefes miran a tarxeta clave: quen é cada palabra
- Empeza o equipo con máis axentes (9 contra 8)',
  guide_turn  = '- O xefe di UNHA palabra e un número: «froita, 2»
- O equipo toca palabras unha a unha
- Se acerta un axente propio, pode seguir; ata o número + 1
- Se toca un civil ou un axente rival, acaba a quenda',
  guide_end   = '- Gaña o equipo que descobre todos os seus axentes
- Se alguén toca o asasino, o seu equipo perde ao momento',
  guide_tips  = '- A pista non pode ser unha das palabras da mesa nin parte dela'
WHERE name = 'Codenames' AND guide_theme IS NULL AND guide_goal IS NULL;

-- ─── 10 explicacións máis ───────────────────────────────────────────────────
UPDATE games SET
  guide_theme = 'Colonos que chegan a unha illa nova e compiten por poboala con camiños, poboados e cidades.',
  guide_goal  = '- Chegar a 10 puntos de vitoria
- Poboado 1, cidade 2, estrada máis longa 2, maior exército 2',
  guide_setup = '- Monta a illa: 19 hexágonos e as fichas de número; o ladrón no deserto
- Cada persoa pon 2 poboados con 2 camiños (orde de ida e volta)
- O segundo poboado dá unha carta de cada terreo que toca
- Recursos e cartas de desenvolvemento en montóns á beira',
  guide_turn  = '- Tira 2 dados: os hexágonos con ese número producen para todos
- Poboado = 1 recurso; cidade = 2 recursos
- Comercia: con outras persoas, coa banca 4 por 1 ou nos portos (3:1 ou 2:1)
- Constrúe: camiño, poboado, cidade ou carta de desenvolvemento',
  guide_end   = '- Gaña quen chega a 10 puntos na súa quenda',
  guide_tips  = '- Un 7: quen teña máis de 7 cartas descarta a metade; move o ladrón e rouba 1 carta
- Entre dous poboados ten que haber polo menos 2 camiños',
  guide_layout = 'centro: hexagonos Illa (19 hexágonos)
esquerda: mazo Recursos
dereita: mazo Desenvolvemento
abaixo: dados 2 dados
xogador: figuras Poboados, cidades e camiños
xogador: man Cartas de recurso
xogador: tarxeta Custos de construción'
WHERE name = 'Catan: Big Box' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'A paisaxe medieval do sur de Francia vaise construíndo loseta a loseta: cidades, camiños, mosteiros e campos.',
  guide_goal  = '- Colocar seguidores en cidades, camiños e mosteiros e puntuar cando se completan
- Gaña quen máis puntos teña ao acabar as losetas',
  guide_setup = '- A loseta inicial no centro da mesa
- O resto de losetas boca abaixo en varios montóns
- Cada persoa colle os seguidores da súa cor e pon un no marcador',
  guide_turn  = '- Colle unha loseta e colócaa tocando outra: os bordos teñen que encaixar
- Podes poñer un seguidor nun elemento desa loseta se ninguén o ocupa xa
- Camiño, cidade ou mosteiro completo: puntúa e recupera o seguidor',
  guide_end   = '- Camiño 1 por loseta; cidade 2 por loseta e escudo; mosteiro 9
- Ao final, o incompleto puntúa a metade (1 por loseta e escudo)
- Campos: 3 por cada cidade completa que tocan',
  guide_tips  = '- Se dous elementos ocupados se unen, puntúa quen ten máis seguidores alí
- Os labregos (nos campos) non volven ata o final',
  guide_layout = 'centro: losetas Loseta inicial e paisaxe
arriba: losetas Montóns boca abaixo
abaixo: marcador Marcador de puntos
xogador: figuras 7 Seguidores'
WHERE name = 'Carcassonne Big Box 6' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Diriges unha cidade da Antigüidade durante 3 eras e constrúes unha das sete marabillas.',
  guide_goal  = '- Ter máis puntos de vitoria ao final da era III
- Puntúan exército, moedas, marabilla, edificios, ciencia e gremios',
  guide_setup = '- Cada persoa: un taboleiro de marabilla e 3 moedas
- Prepara as cartas de cada era segundo o número de xogadores
- Era I: 7 cartas a cada persoa',
  guide_turn  = '- Todos escollen á vez unha carta da man e pasan o resto ao lado
- Coa carta: constrúes o edificio, fas unha etapa da marabilla ou descártala por 3 moedas
- Os recursos que che faltan cómpranse aos veciños por 2 moedas
- 6 roldas por era; a última carta descártase',
  guide_end   = '- Ao final de cada era, guerra cos veciños: +1, +3 ou +5 se gañas, -1 se perdes
- Tras a era III, suma todo: gaña quen máis puntos teña',
  guide_tips  = '- As cartas pásanse á esquerda nas eras I e III e á dereita na II
- Ciencia: cada trío de símbolos distintos vale 7 puntos extra',
  guide_layout = 'arriba: mazo Era I
arriba: mazo Era II
arriba: mazo Era III
centro: moedas Banca
centro: fichas Fichas militares
centro: descarte Descartes
xogador: taboleiro-persoal Marabilla
xogador: man 7 cartas
xogador: moedas 3 moedas'
WHERE name = '7 Wonders (Second Edition)' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Duelo entre dúas civilizacións ao longo de 3 eras: exército, ciencia e marabillas.',
  guide_goal  = '- Vitoria militar: o peón chega á capital rival
- Vitoria científica: 6 símbolos científicos distintos
- Se ninguén o logra, gaña quen máis puntos teña ao final',
  guide_setup = '- Taboleiro de conflito entre os dous, co peón no centro
- 5 fichas de progreso ao chou no taboleiro
- Escollede 4 marabillas cada un por quendas
- 7 moedas cada un; monta a estrutura de cartas da era I',
  guide_turn  = '- Colle unha carta libre da estrutura (que non teña ningunha enriba)
- Constrúela, descártala por moedas ou úsala para construír unha marabilla
- O que che falte cómpralo á banca: 2 moedas + 1 por cada símbolo dese recurso do rival',
  guide_end   = '- Vitoria militar ou científica: remata ao momento
- Tras a era III, contade puntos; gaña quen máis teña',
  guide_tips  = '- Entre os dous só se constrúen 7 marabillas: a oitava queda fóra
- Dous símbolos científicos iguais: colles unha ficha de progreso',
  guide_layout = 'xogadores: 2
arriba: marcador Conflito militar
arriba: fichas 5 Fichas de progreso
centro: fila 6 Estrutura de cartas
abaixo: descarte Descartes
xogador: tarxeta 4 marabillas
xogador: moedas 7 moedas'
WHERE name = '7 Wonders Duel' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Amantes das aves que atraen especies aos seus hábitats: bosque, pradaría e humidal.',
  guide_goal  = '- Facer máis puntos en 4 roldas
- Puntúan aves, bonos, obxectivos de rolda, ovos, comida gardada e cartas metidas debaixo',
  guide_setup = '- Cada persoa: un taboleiro persoal e 8 cubos de acción
- 5 cartas de ave e 5 de comida: gardas aves e descartas 1 comida por cada ave gardada
- 2 cartas bono: quedas con 1
- No centro: comedeiro con 5 dados, 3 aves boca arriba e obxectivos de rolda',
  guide_turn  = '- Pon un cubo e fai unha acción
- Xogar unha ave: paga a súa comida (e ovos se vai máis á dereita)
- Bosque: comida · Pradaría: ovos · Humidal: cartas
- Canto máis aves na fila, máis forte a acción e activas os seus poderes',
  guide_end   = '- Roldas de 8, 7, 6 e 5 accións; ao final de cada unha puntúa o obxectivo
- Tras a 4.ª rolda, suma todo: gaña quen máis puntos teña',
  guide_tips  = '- Os poderes marróns actívanse de dereita a esquerda na fila usada
- Xogar ave nas columnas 2 a 5 custa 1, 1, 2 e 2 ovos',
  guide_layout = 'arriba: mazo Mazo de aves
arriba: fichas Comida e ovos
esquerda: dados Comedeiro (5 dados)
centro: taboleiro Obxectivos de rolda
dereita: fila 3 Aves boca arriba
xogador: taboleiro-persoal Hábitats
xogador: man Aves e bono
xogador: fichas 8 cubos'
WHERE name = 'Wingspan' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Pirotécnicos despistados preparan xuntos un espectáculo de fogos. Cooperativo.',
  guide_goal  = '- Xogar en orde do 1 ao 5 as cartas de cada unha das 5 cores
- Máximo: 25 puntos',
  guide_setup = '- 8 fichas de pista e 3 de erro no centro
- 5 cartas a cada persoa con 2 ou 3 xogadores; 4 con 4 ou 5
- Colles as túas cartas AO REVÉS: ves as dos demais, non as túas',
  guide_turn  = '- Dar unha pista (gasta 1 ficha): sinala TODAS as cartas dunha cor ou dun número de alguén
- Descartar unha carta: recuperas 1 ficha de pista e roubas
- Xogar unha carta: se continúa a súa cor, queda; se non, erro',
  guide_end   = '- Ao terceiro erro, perdedes
- Cando se acaba o mazo, cada persoa fai unha última quenda
- Puntos: a carta máis alta de cada cor',
  guide_tips  = '- De cada cor hai tres 1, dous 2, 3 e 4 e un só 5: non descartes un 5
- Completar unha cor co 5 devolve unha ficha de pista',
  guide_layout = 'arriba: mazo Mazo
arriba: descarte Descartes
centro: fila 5 Fogos (unha fila por cor)
abaixo: fichas 8 Pistas
abaixo: fichas 3 Erros
xogador: man 4 cartas ao revés'
WHERE name = 'Hanabi' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Dous comerciantes de Jaipur compiten por ser o mercador persoal do marajá.',
  guide_goal  = '- Gañar 2 roldas: gaña a rolda quen máis rupias teña',
  guide_setup = '- Mercado: 3 camelos e 2 cartas do mazo boca arriba
- 5 cartas a cada un; os camelos da man van ao teu cercado
- Fichas de mercadoría ordenadas por valor; fichas de bonus baralladas',
  guide_turn  = '- Na túa quenda: OU colles OU vendes
- Coller: 1 mercadoría, varias trocando con cartas túas, ou todos os camelos
- Vender: cartas dunha soa mercadoría; colles as súas fichas desde a de máis valor
- Vender 3, 4 ou 5 cartas dá unha ficha de bonus',
  guide_end   = '- A rolda remata ao esgotarse 3 tipos de fichas ou o mazo
- Quen ten máis camelos leva 5 rupias extra
- Máis rupias gaña o selo; con 2 selos, gañas',
  guide_tips  = '- Diamantes, ouro e prata véndense de 2 en 2 como mínimo
- Máximo 7 cartas na man (os camelos non contan)',
  guide_layout = 'xogadores: 2
arriba: fichas Fichas de mercadoría
esquerda: mazo Mazo
centro: fila 5 Mercado
dereita: descarte Descartes
abaixo: fichas Bonus 3·4·5
xogador: man Man (máx. 7)
xogador: fila 3 Cercado de camelos'
WHERE name = 'Jaipur' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Ruleta rusa con gatos: no mazo agóchanse gatiños que estoupan.',
  guide_goal  = '- Ser a última persoa que non estoupou',
  guide_setup = '- Aparta os gatiños explosivos e as desactivacións
- Reparte 7 cartas e 1 desactivación a cada persoa
- Mete no mazo tantos gatiños como xogadores menos 1 e baralla',
  guide_turn  = '- Xoga as cartas que queiras (ou ningunha) e segue o que din
- Remata a quenda roubando 1 carta do mazo
- Gatiño explosivo: xoga unha desactivación e volve metelo no mazo onde queiras, en segredo
- Sen desactivación: quedas fóra',
  guide_end   = '- Gaña a última persoa que segue en xogo',
  guide_tips  = '- «Non!» cancela calquera acción (non o gatiño nin a desactivación), mesmo fóra de quenda
- Saltar e Atacar rematan a túa quenda sen roubar',
  guide_layout = 'centro: mazo Mazo (cos gatiños)
dereita: descarte Descartes
xogador: man 8 cartas (1 desactivación)'
WHERE name = 'Exploding Kittens' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Bandas que apostan e farolean nun bar con posavasos: flores e caveiras.',
  guide_goal  = '- Gañar 2 desafíos
- Ou ser a última persoa con posavasos',
  guide_setup = '- Cada persoa: un tapete e 4 discos (3 flores e 1 caveira)',
  guide_turn  = '- Para empezar, todos poñen un disco boca abaixo no seu tapete
- Por quendas: engade outro disco á túa pila ou lanza un desafío cun número
- Desde o desafío, cada quen sube a aposta ou pasa
- Quen máis aposta vira ese número de discos, empezando polos SEUS',
  guide_end   = '- Só flores: gañas o desafío e viras o tapete
- Unha caveira: perdes un disco ao chou
- Gaña quen consiga 2 desafíos ou quede soa con discos',
  guide_tips  = '- Podes farolear: apostar alto aínda que teñas a caveira debaixo',
  guide_layout = 'xogadores: 4
xogador: tarxeta Tapete
xogador: fichas 4 discos (3 flores e 1 caveira)'
WHERE name = 'Skull' AND guide_theme IS NULL AND guide_goal IS NULL;

UPDATE games SET
  guide_theme = 'Paisaxes do noroeste do Pacífico: creas un ecosistema con hábitats e fauna salvaxe.',
  guide_goal  = '- Colocar animais segundo as cartas de puntuación
- Facer corredores grandes de cada hábitat
- Gaña quen máis puntos teña tras 20 quendas',
  guide_setup = '- 5 cartas de puntuación: oso, alce, salmón, falcón e raposo
- Cada persoa: unha loseta inicial de 3 hexágonos
- Mercado: 4 parellas de loseta + animal sacado da bolsa',
  guide_turn  = '- Colle unha parella loseta + animal do mercado
- Pon a loseta tocando o teu ecosistema
- Pon o animal nunha loseta que o admita (ou devólveo á bolsa)
- Repón o mercado; con 4 animais iguais renóvanse sós',
  guide_end   = '- Remata tras 20 quendas por persoa
- Puntos: animais, maior corredor de cada hábitat e piñas
- Gaña quen máis puntos teña',
  guide_tips  = '- Animal nunha loseta dun só tipo: gañas unha piña
- Unha piña: colles loseta e animal non emparellados ou cambias animais do mercado',
  guide_layout = 'arriba: bolsa Bolsa de animais
arriba: mazo Losetas
centro: fila 4 Mercado (loseta + animal)
abaixo: tarxeta Cartas de puntuación
xogador: hexagonos Ecosistema propio
xogador: fichas Piñas'
WHERE name = 'Cascadia' AND guide_theme IS NULL AND guide_goal IS NULL;

-- ─── Disposición na mesa dos 5 primeiros exemplos ──────────────────────────
UPDATE games SET guide_layout = 'arriba: bolsa Bolsa de azulexos
centro: expositores 7 Expositores (5, 7 ou 9)
abaixo: fichas Centro da mesa
xogador: taboleiro-persoal Taboleiro persoal'
WHERE name = 'Azul' AND guide_layout IS NULL;

UPDATE games SET guide_layout = 'arriba: mazo Mazo
centro: marcador Marcador dos coellos
abaixo: fila 6 Cartas xogadas
xogador: man 6 cartas
xogador: fichas Fichas de votación'
WHERE name = 'Dixit' AND guide_layout IS NULL;

UPDATE games SET guide_layout = 'arriba: fila 4 Cartas de nivel
esquerda: mazo Mazo do 1 ao 100
centro: descarte Pila xogada
abaixo: fichas Vidas e estrelas
xogador: man Cartas do nivel'
WHERE name = 'The Mind' AND guide_layout IS NULL;

UPDATE games SET guide_layout = 'xogadores: 5
centro: mazo 13 cartas
xogador: tarxeta Taboleiro e rotulador'
WHERE name = 'Just One' AND guide_layout IS NULL;

UPDATE games SET guide_layout = 'xogadores: 4
arriba: tarxeta Tarxeta clave
centro: cuadricula 5x5 Palabras
abaixo: fichas Axentes vermellos e azuis'
WHERE name = 'Codenames' AND guide_layout IS NULL;

SELECT 'Parte 8 feita' AS resultado,
  (SELECT count(*) FROM games WHERE guide_goal IS NOT NULL) AS xogos_con_explicacion,
  (SELECT count(*) FROM games WHERE guide_layout IS NOT NULL) AS xogos_con_disposicion,
  (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'xogun' AND table_name IN ('groups', 'group_members')) AS taboas_grupos;
