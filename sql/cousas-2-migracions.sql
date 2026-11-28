-- Xōgun en cousas · Parte 2/4: migracións
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

-- ============================================================
-- XOGÚN — MIGRACIÓN CONSOLIDADA
-- ============================================================
-- Este ficheiro unifica TODAS as migracións incrementais nun só
-- script. É seguro executalo enteiro sobre unha base de datos que
-- xa teña algunhas (ou todas) destas migracións aplicadas — cada
-- sentenza usa IF NOT EXISTS / DROP...IF EXISTS, así que repetir
-- a execución non causa erros nin duplica datos.
--
-- Ordena internamente as oito migracións incrementais que se foron
-- creando ao longo do desenvolvemento, na orde correcta de
-- dependencias entre táboas.
--
-- Non substitúe a supabase-schema.sql (que representa unha
-- instalación completa desde cero) — este ficheiro é para aplicar
-- sobre unha base de datos xa existente.
-- ============================================================


-- ─────────────────────────────────────────────────────────
-- Orixe: migration-visibility-lists.sql
-- ─────────────────────────────────────────────────────────

-- ============================================================
-- XOGÚN — Migración: visibilidade por estado + listas personalizadas
-- Executar despois do schema base (supabase-schema.sql)
-- Non borra datos existentes en games/user_games/profiles
-- ============================================================

-- ── 1. Visibilidade por entrada de colección (non global no perfil) ──
ALTER TABLE user_games
  ADD COLUMN IF NOT EXISTS visibility TEXT DEFAULT 'friends';  -- 'private'|'friends'|'public'

-- Migrar o valor que tiña cada usuario no seu perfil á súa colección existente,
-- para que ninguén perda a configuración que xa tiña.
UPDATE user_games ug
SET visibility = p.collection_visibility
FROM profiles p
WHERE ug.user_id = p.id AND ug.visibility IS NULL;

-- Actualizar a política de SELECT para usar a visibilidade por entrada
DROP POLICY IF EXISTS "ver coleccións segundo visibilidade" ON user_games;
DROP POLICY IF EXISTS "ver entradas segundo a súa propia visibilidade" ON user_games;
CREATE POLICY "ver entradas segundo a súa propia visibilidade"
  ON user_games FOR SELECT USING (
    auth.uid() = user_id OR
    visibility = 'public' OR
    (visibility = 'friends' AND EXISTS (
      SELECT 1 FROM friendships f WHERE f.status = 'accepted' AND
      ((f.requester = auth.uid() AND f.addressee = user_id) OR
       (f.addressee = auth.uid() AND f.requester = user_id))
    ))
  );

-- O perfil mantén collection_visibility só como VALOR POR DEFECTO
-- para novas entradas (non como regra de visibilidade real xa).
COMMENT ON COLUMN profiles.collection_visibility IS
  'Valor por defecto aplicado a novas entradas de user_games.visibility. Xa non controla a visibilidade directamente — ver user_games.visibility.';


-- ── 2. Listas personalizadas (ex: "Excursión agosto", "Noite de party") ──
CREATE TABLE IF NOT EXISTS game_lists (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  description TEXT,
  emoji       TEXT DEFAULT '📋',
  visibility  TEXT DEFAULT 'private',  -- 'private'|'friends'|'public'
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE game_lists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ver listas segundo visibilidade" ON game_lists;
CREATE POLICY "ver listas segundo visibilidade"
  ON game_lists FOR SELECT USING (
    auth.uid() = user_id OR
    visibility = 'public' OR
    (visibility = 'friends' AND EXISTS (
      SELECT 1 FROM friendships f WHERE f.status = 'accepted' AND
      ((f.requester = auth.uid() AND f.addressee = user_id) OR
       (f.addressee = auth.uid() AND f.requester = user_id))
    ))
  );

DROP POLICY IF EXISTS "usuario xestiona as súas listas" ON game_lists;
CREATE POLICY "usuario xestiona as súas listas"
  ON game_lists FOR ALL USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS game_lists_user ON game_lists(user_id);


-- ── 3. Elementos de cada lista (só referencias, sen duplicar datos) ──
CREATE TABLE IF NOT EXISTS game_list_items (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id    UUID NOT NULL REFERENCES game_lists(id) ON DELETE CASCADE,
  game_id    UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  note       TEXT,           -- nota opcional específica desta lista (ex: "levar eu")
  sort_order INT DEFAULT 0,
  added_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (list_id, game_id)
);

ALTER TABLE game_list_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ver elementos coa lista" ON game_list_items;
CREATE POLICY "ver elementos coa lista"
  ON game_list_items FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM game_lists l WHERE l.id = list_id AND (
        l.user_id = auth.uid() OR
        l.visibility = 'public' OR
        (l.visibility = 'friends' AND EXISTS (
          SELECT 1 FROM friendships f WHERE f.status = 'accepted' AND
          ((f.requester = auth.uid() AND f.addressee = l.user_id) OR
           (f.addressee = auth.uid() AND f.requester = l.user_id))
        ))
      )
    )
  );

DROP POLICY IF EXISTS "propietario da lista xestiona elementos" ON game_list_items;
CREATE POLICY "propietario da lista xestiona elementos"
  ON game_list_items FOR ALL USING (
    EXISTS (SELECT 1 FROM game_lists l WHERE l.id = list_id AND l.user_id = auth.uid())
  );

CREATE INDEX IF NOT EXISTS list_items_list ON game_list_items(list_id);
CREATE INDEX IF NOT EXISTS list_items_game ON game_list_items(game_id);


-- ─────────────────────────────────────────────────────────
-- Orixe: migration-notifications.sql
-- ─────────────────────────────────────────────────────────

-- ============================================================
-- XOGÚN — Migración: sistema de notificacións internas
-- Executar sobre unha base de datos xa existente (non borra nada)
-- ============================================================

CREATE TABLE IF NOT EXISTS notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT,
  link       TEXT,
  read       BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "usuario ve as súas notificacións" ON notifications;
CREATE POLICY "usuario ve as súas notificacións"
  ON notifications FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "usuario xestiona as súas notificacións" ON notifications;
CREATE POLICY "usuario xestiona as súas notificacións"
  ON notifications FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "usuario elimina as súas notificacións" ON notifications;
CREATE POLICY "usuario elimina as súas notificacións"
  ON notifications FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "sistema crea notificacións" ON notifications;
CREATE POLICY "sistema crea notificacións"
  ON notifications FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE INDEX IF NOT EXISTS notifications_user ON notifications(user_id, read);

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS notifications_enabled BOOLEAN DEFAULT true;


-- ─────────────────────────────────────────────────────────
-- Orixe: migration-playlists-multisource.sql
-- ─────────────────────────────────────────────────────────

-- ============================================================
-- XOGÚN — Migración: playlists multi-fonte (Spotify, embeds)
-- Executar sobre unha base de datos xa existente
-- ============================================================

ALTER TABLE playlists ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'youtube';
ALTER TABLE playlists ADD COLUMN IF NOT EXISTS embed_url TEXT;


-- ─────────────────────────────────────────────────────────
-- Orixe: migration-soundboard.sql
-- ─────────────────────────────────────────────────────────

-- ============================================================
-- XOGÚN — Migración: activar ferramenta "Botonera de sons"
-- ============================================================

UPDATE app_config
SET value = value || '{"soundboard": true}'::jsonb
WHERE key = 'tools_enabled';


-- ─────────────────────────────────────────────────────────
-- Orixe: migration-challenges.sql
-- ─────────────────────────────────────────────────────────

-- ============================================================
-- XOGÚN — Migración: retos entre amigos
-- ============================================================

CREATE TABLE IF NOT EXISTS challenges (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  to_user      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  game_id      UUID REFERENCES games(id) ON DELETE SET NULL,
  title        TEXT NOT NULL,
  description  TEXT,
  deadline     DATE,
  status       TEXT DEFAULT 'pending',
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  resolved_at  TIMESTAMPTZ
);

ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ver os meus retos" ON challenges;
CREATE POLICY "ver os meus retos"
  ON challenges FOR SELECT USING (auth.uid() = from_user OR auth.uid() = to_user);

DROP POLICY IF EXISTS "crear retos" ON challenges;
CREATE POLICY "crear retos"
  ON challenges FOR INSERT WITH CHECK (auth.uid() = from_user);

DROP POLICY IF EXISTS "xestionar os meus retos" ON challenges;
CREATE POLICY "xestionar os meus retos"
  ON challenges FOR UPDATE USING (auth.uid() = from_user OR auth.uid() = to_user);

DROP POLICY IF EXISTS "eliminar retos propios" ON challenges;
CREATE POLICY "eliminar retos propios"
  ON challenges FOR DELETE USING (auth.uid() = from_user);

CREATE INDEX IF NOT EXISTS challenges_from ON challenges(from_user);
CREATE INDEX IF NOT EXISTS challenges_to   ON challenges(to_user);


-- ─────────────────────────────────────────────────────────
-- Orixe: migration-session-invites.sql
-- ─────────────────────────────────────────────────────────

-- ============================================================
-- XOGÚN — Migración: invitacións a sesións (calendario + RSVP)
-- ============================================================

CREATE TABLE IF NOT EXISTS session_invites (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id   UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rsvp       TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (match_id, user_id)
);

ALTER TABLE session_invites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ver invitacións propias ou da partida creada" ON session_invites;
CREATE POLICY "ver invitacións propias ou da partida creada"
  ON session_invites FOR SELECT USING (
    auth.uid() = user_id OR
    EXISTS (SELECT 1 FROM matches m WHERE m.id = match_id AND m.created_by = auth.uid())
  );

DROP POLICY IF EXISTS "creador da partida invita" ON session_invites;
CREATE POLICY "creador da partida invita"
  ON session_invites FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM matches m WHERE m.id = match_id AND m.created_by = auth.uid())
  );

DROP POLICY IF EXISTS "usuario actualiza o seu propio rsvp" ON session_invites;
CREATE POLICY "usuario actualiza o seu propio rsvp"
  ON session_invites FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "creador elimina invitacións" ON session_invites;
CREATE POLICY "creador elimina invitacións"
  ON session_invites FOR DELETE USING (
    EXISTS (SELECT 1 FROM matches m WHERE m.id = match_id AND m.created_by = auth.uid())
  );

CREATE INDEX IF NOT EXISTS session_invites_match ON session_invites(match_id);
CREATE INDEX IF NOT EXISTS session_invites_user  ON session_invites(user_id);


-- ─────────────────────────────────────────────────────────
-- Orixe: migration-activity-maintenance.sql
-- ─────────────────────────────────────────────────────────

-- ============================================================
-- XOGÚN — Migración: rexistro de actividade + modo mantemento
-- ============================================================

INSERT INTO app_config (key, value)
VALUES ('maintenance_mode', 'false')
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS activity_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id    UUID REFERENCES profiles(id) ON DELETE SET NULL,
  action      TEXT NOT NULL,
  target_type TEXT,
  target_name TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "só admins ven o rexistro" ON activity_log;
CREATE POLICY "só admins ven o rexistro"
  ON activity_log FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

DROP POLICY IF EXISTS "admins escriben no rexistro" ON activity_log;
CREATE POLICY "admins escriben no rexistro"
  ON activity_log FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

CREATE INDEX IF NOT EXISTS activity_log_created ON activity_log(created_at DESC);


-- ─────────────────────────────────────────────────────────
-- Orixe: migration-character-sheets.sql
-- ─────────────────────────────────────────────────────────

-- ============================================================
-- XOGÚN — Migración: follas de personaxe de rol
-- ============================================================

UPDATE app_config
SET value = value || '{"character_sheet": true}'::jsonb
WHERE key = 'tools_enabled';

CREATE TABLE IF NOT EXISTS character_sheet_templates (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id     UUID REFERENCES games(id) ON DELETE SET NULL,
  name        TEXT NOT NULL,
  theme       TEXT DEFAULT 'fantasy',
  config      JSONB NOT NULL,
  created_by  UUID REFERENCES profiles(id),
  approved    BOOLEAN DEFAULT false,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE character_sheet_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "plantillas de personaxe aprobadas visibles" ON character_sheet_templates;
CREATE POLICY "plantillas de personaxe aprobadas visibles"
  ON character_sheet_templates FOR SELECT USING (approved = true OR auth.uid() = created_by);

DROP POLICY IF EXISTS "usuarios crean plantillas de personaxe" ON character_sheet_templates;
CREATE POLICY "usuarios crean plantillas de personaxe"
  ON character_sheet_templates FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "creador/admin xestiona plantillas de personaxe" ON character_sheet_templates;
CREATE POLICY "creador/admin xestiona plantillas de personaxe"
  ON character_sheet_templates FOR UPDATE USING (
    auth.uid() = created_by OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

DROP POLICY IF EXISTS "creador/admin elimina plantillas de personaxe" ON character_sheet_templates;
CREATE POLICY "creador/admin elimina plantillas de personaxe"
  ON character_sheet_templates FOR DELETE USING (
    auth.uid() = created_by OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

CREATE TABLE IF NOT EXISTS characters (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id  UUID REFERENCES character_sheet_templates(id) ON DELETE SET NULL,
  user_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  avatar_url   TEXT,
  data         JSONB DEFAULT '{}',
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE characters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "usuario xestiona os seus personaxes" ON characters;
CREATE POLICY "usuario xestiona os seus personaxes"
  ON characters FOR ALL USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS characters_user ON characters(user_id);


-- ─────────────────────────────────────────────────────────
-- Orixe: migration-social-games.sql
-- ─────────────────────────────────────────────────────────

-- ============================================================
-- XOGÚN — Migración: Xogos sociais multidispositivo (Lobo, Mafia...)
-- ============================================================

CREATE TABLE IF NOT EXISTS social_games (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT UNIQUE NOT NULL,
  name        TEXT,
  preset      TEXT DEFAULT 'custom',
  role_pool   JSONB NOT NULL DEFAULT '[]',
  status      TEXT DEFAULT 'lobby',
  created_by  UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE social_games ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "calquera autenticado busca partidas por código" ON social_games;
CREATE POLICY "calquera autenticado busca partidas por código"
  ON social_games FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "crear partida propia" ON social_games;
CREATE POLICY "crear partida propia"
  ON social_games FOR INSERT WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "anfitrión actualiza a súa partida" ON social_games;
CREATE POLICY "anfitrión actualiza a súa partida"
  ON social_games FOR UPDATE USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "anfitrión elimina a súa partida" ON social_games;
CREATE POLICY "anfitrión elimina a súa partida"
  ON social_games FOR DELETE USING (auth.uid() = created_by);

CREATE INDEX IF NOT EXISTS social_games_code ON social_games(code);


CREATE TABLE IF NOT EXISTS social_game_players (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id     UUID NOT NULL REFERENCES social_games(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  claimed_by  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  eliminated  BOOLEAN DEFAULT false,
  seat_order  INT DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE social_game_players ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ver prazas de xogadores" ON social_game_players;
CREATE POLICY "ver prazas de xogadores"
  ON social_game_players FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "anfitrión crea prazas" ON social_game_players;
CREATE POLICY "anfitrión crea prazas"
  ON social_game_players FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM social_games g WHERE g.id = game_id AND g.created_by = auth.uid())
  );

DROP POLICY IF EXISTS "reclamar praza libre ou anfitrión xestiona" ON social_game_players;
CREATE POLICY "reclamar praza libre ou anfitrión xestiona"
  ON social_game_players FOR UPDATE USING (
    claimed_by IS NULL OR claimed_by = auth.uid() OR
    EXISTS (SELECT 1 FROM social_games g WHERE g.id = game_id AND g.created_by = auth.uid())
  ) WITH CHECK (
    claimed_by = auth.uid() OR claimed_by IS NULL OR
    EXISTS (SELECT 1 FROM social_games g WHERE g.id = game_id AND g.created_by = auth.uid())
  );

DROP POLICY IF EXISTS "anfitrión elimina prazas" ON social_game_players;
CREATE POLICY "anfitrión elimina prazas"
  ON social_game_players FOR DELETE USING (
    EXISTS (SELECT 1 FROM social_games g WHERE g.id = game_id AND g.created_by = auth.uid())
  );

DROP INDEX IF EXISTS social_players_one_slot;
CREATE UNIQUE INDEX social_players_one_slot ON social_game_players(game_id, claimed_by) WHERE claimed_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS social_game_players_game ON social_game_players(game_id);


CREATE TABLE IF NOT EXISTS social_game_roles (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id     UUID NOT NULL REFERENCES social_games(id) ON DELETE CASCADE,
  player_id   UUID NOT NULL UNIQUE REFERENCES social_game_players(id) ON DELETE CASCADE,
  role_name   TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE social_game_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "só o propio xogador ve o seu rol" ON social_game_roles;
CREATE POLICY "só o propio xogador ve o seu rol"
  ON social_game_roles FOR SELECT USING (
    EXISTS (SELECT 1 FROM social_game_players p WHERE p.id = player_id AND p.claimed_by = auth.uid())
  );

DROP POLICY IF EXISTS "anfitrión crea roles ao repartir" ON social_game_roles;
CREATE POLICY "anfitrión crea roles ao repartir"
  ON social_game_roles FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM social_games g WHERE g.id = game_id AND g.created_by = auth.uid())
  );

DROP POLICY IF EXISTS "anfitrión pode repartir de novo" ON social_game_roles;
CREATE POLICY "anfitrión pode repartir de novo"
  ON social_game_roles FOR DELETE USING (
    EXISTS (SELECT 1 FROM social_games g WHERE g.id = game_id AND g.created_by = auth.uid())
  );

CREATE INDEX IF NOT EXISTS social_game_roles_game ON social_game_roles(game_id);
-- ─────────────────────────────────────────────────────────
-- Orixe: migration-social-voting-phases.sql
-- ─────────────────────────────────────────────────────────

-- ============================================================
-- XOGÚN — Migración: fases de xogo, temporizador e votación secreta
-- para os xogos sociais (Lobo, Mafia...)
-- ============================================================

ALTER TABLE social_games ADD COLUMN IF NOT EXISTS phase TEXT DEFAULT 'none';
ALTER TABLE social_games ADD COLUMN IF NOT EXISTS phase_ends_at TIMESTAMPTZ;
ALTER TABLE social_games ADD COLUMN IF NOT EXISTS voting_round INT DEFAULT 0;

CREATE TABLE IF NOT EXISTS social_game_votes (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id           UUID NOT NULL REFERENCES social_games(id) ON DELETE CASCADE,
  voter_player_id   UUID NOT NULL REFERENCES social_game_players(id) ON DELETE CASCADE,
  target_player_id  UUID REFERENCES social_game_players(id) ON DELETE CASCADE,
  round             INT NOT NULL DEFAULT 1,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (game_id, voter_player_id, round)
);

ALTER TABLE social_game_votes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ver só o propio voto ou anfitrión ve todos" ON social_game_votes;
CREATE POLICY "ver só o propio voto ou anfitrión ve todos"
  ON social_game_votes FOR SELECT USING (
    EXISTS (SELECT 1 FROM social_game_players p WHERE p.id = voter_player_id AND p.claimed_by = auth.uid())
    OR EXISTS (SELECT 1 FROM social_games g WHERE g.id = game_id AND g.created_by = auth.uid())
  );

DROP POLICY IF EXISTS "votar como un mesmo" ON social_game_votes;
CREATE POLICY "votar como un mesmo"
  ON social_game_votes FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM social_game_players p WHERE p.id = voter_player_id AND p.claimed_by = auth.uid())
  );

DROP POLICY IF EXISTS "cambiar o propio voto" ON social_game_votes;
CREATE POLICY "cambiar o propio voto"
  ON social_game_votes FOR UPDATE USING (
    EXISTS (SELECT 1 FROM social_game_players p WHERE p.id = voter_player_id AND p.claimed_by = auth.uid())
  );

DROP POLICY IF EXISTS "anfitrión limpa votos ao abrir nova rolda" ON social_game_votes;
CREATE POLICY "anfitrión limpa votos ao abrir nova rolda"
  ON social_game_votes FOR DELETE USING (
    EXISTS (SELECT 1 FROM social_games g WHERE g.id = game_id AND g.created_by = auth.uid())
  );

CREATE INDEX IF NOT EXISTS social_game_votes_game ON social_game_votes(game_id, round);

CREATE OR REPLACE FUNCTION social_vote_tally(p_game_id UUID, p_round INT)
RETURNS TABLE(target_player_id UUID, votes BIGINT)
LANGUAGE sql SECURITY DEFINER
SET search_path = xogun, extensions, public
AS $$
  SELECT target_player_id, COUNT(*) AS votes
  FROM social_game_votes
  WHERE game_id = p_game_id AND round = p_round AND target_player_id IS NOT NULL
  GROUP BY target_player_id
  ORDER BY votes DESC;
$$;

GRANT EXECUTE ON FUNCTION social_vote_tally(UUID, INT) TO authenticated;
-- ─────────────────────────────────────────────────────────
-- Orixe: migration-social-launcher-toggle.sql
-- ─────────────────────────────────────────────────────────

-- ============================================================
-- XOGÚN — Migración: activar acceso rápido "Xogo social" en Ferramentas
-- ============================================================

UPDATE app_config
SET value = value || '{"social_game_launcher": true}'::jsonb
WHERE key = 'tools_enabled';
-- ─────────────────────────────────────────────────────────
-- Orixe: migration-character-sheet-fix.sql
-- ─────────────────────────────────────────────────────────

-- ============================================================
-- XŌGUN — Migración: arranxo do bug de follas de personaxe
-- (as plantillas incorporadas non gardaban cal se elixira, así que
-- sempre se amosaba a folla de D&D 5e independentemente da escollida)
-- ============================================================

ALTER TABLE characters ADD COLUMN IF NOT EXISTS builtin_template_id TEXT;


-- ─────────────────────────────────────────────────────────
-- Orixe: migration-display-name.sql
-- ─────────────────────────────────────────────────────────

-- ============================================================
-- XŌGUN — Migración: nome visible estilizado "Xōgun"
-- (Só afecta ao texto amosado na interface — identificadores internos,
-- nomes de arquivo, clases CSS e o nome do paquete seguen sendo "xogun".)
-- ============================================================

UPDATE app_config
SET value = '"Xōgun"'::jsonb
WHERE key = 'app_name';




-- ============================================================
-- XŌGUN — Migración: Escala (xogo estilo Wavelength)
-- Executar en Supabase Dashboard → SQL Editor
-- Seguro de executar varias veces (idempotente)
-- ============================================================

-- ── 1. Partidas de Escala ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wavelength_games (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code          TEXT UNIQUE NOT NULL,
  status        TEXT DEFAULT 'waiting',   -- 'waiting' | 'guessing' | 'results'
  round         INT DEFAULT 1,
  psychic_id    UUID REFERENCES profiles(id) ON DELETE SET NULL,
  left_concept  TEXT,
  right_concept TEXT,
  target        INT,                       -- posición secreta 0-100 (só visible á psíquica)
  created_by    UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE wavelength_games ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "calquera autenticado busca partidas de escala por código" ON wavelength_games;
CREATE POLICY "calquera autenticado busca partidas de escala por código"
  ON wavelength_games FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "crear partida de escala propia" ON wavelength_games;
CREATE POLICY "crear partida de escala propia"
  ON wavelength_games FOR INSERT WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "anfitrión actualiza a partida de escala" ON wavelength_games;
CREATE POLICY "anfitrión actualiza a partida de escala"
  ON wavelength_games FOR UPDATE USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "anfitrión elimina a partida de escala" ON wavelength_games;
CREATE POLICY "anfitrión elimina a partida de escala"
  ON wavelength_games FOR DELETE USING (auth.uid() = created_by);

CREATE INDEX IF NOT EXISTS wavelength_games_code ON wavelength_games(code);


-- ── 2. Xogadores nunha partida de Escala ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS wavelength_players (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id    UUID NOT NULL REFERENCES wavelength_games(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (game_id, user_id)
);

ALTER TABLE wavelength_players ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ver xogadores de escala" ON wavelength_players;
CREATE POLICY "ver xogadores de escala"
  ON wavelength_players FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "unirse a partida de escala" ON wavelength_players;
CREATE POLICY "unirse a partida de escala"
  ON wavelength_players FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "saír de partida de escala" ON wavelength_players;
CREATE POLICY "saír de partida de escala"
  ON wavelength_players FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS wavelength_players_game ON wavelength_players(game_id);


-- ── 3. Adiviñas de cada xogador por rolda ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS wavelength_guesses (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id    UUID NOT NULL REFERENCES wavelength_games(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  round      INT NOT NULL,
  position   INT NOT NULL CHECK (position >= 0 AND position <= 100),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (game_id, user_id, round)
);

ALTER TABLE wavelength_guesses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ver adiviñas da propia partida" ON wavelength_guesses;
CREATE POLICY "ver adiviñas da propia partida"
  ON wavelength_guesses FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "rexistrar a propia adiviña" ON wavelength_guesses;
CREATE POLICY "rexistrar a propia adiviña"
  ON wavelength_guesses FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "modificar a propia adiviña" ON wavelength_guesses;
CREATE POLICY "modificar a propia adiviña"
  ON wavelength_guesses FOR UPDATE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS wavelength_guesses_game ON wavelength_guesses(game_id, round);


-- ── 4. Biblioteca de pares de conceptos ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS wavelength_secrets (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  left_concept  TEXT NOT NULL,
  right_concept TEXT NOT NULL
);

-- RLS desactivado: lectura pública (como game_categories e game_mechanics)
ALTER TABLE wavelength_secrets DISABLE ROW LEVEL SECURITY;

-- Inserir pares de conceptos base se a táboa está baleira
INSERT INTO wavelength_secrets (left_concept, right_concept)
SELECT * FROM (VALUES
  ('❄️ Frío', '🔥 Quente'),
  ('🐌 Lento', '🚀 Rápido'),
  ('🤫 Silencioso', '📢 Ruidoso'),
  ('😢 Triste', '😂 Alegre'),
  ('🌚 Escuro', '☀️ Brillante'),
  ('🧊 Seco', '🌊 Mollado'),
  ('🐣 Novo', '👴 Vello'),
  ('💤 Aburrido', '🎉 Emocionante'),
  ('🤏 Pequeno', '🐘 Grande'),
  ('😇 Inocente', '😈 Malvado'),
  ('🪨 Duro', '🧸 Brando'),
  ('🌿 Natural', '🏭 Artificial'),
  ('😰 Estresante', '🧘 Relaxante'),
  ('💸 Caro', '🪙 Barato'),
  ('🤓 Complicado', '🍼 Simple'),
  ('🧂 Salgado', '🍬 Doce'),
  ('🎲 Aleatorio', '🧮 Estratéxico'),
  ('🦁 Salvaxe', '🐩 Doméstico'),
  ('🌍 Global', '🏡 Local'),
  ('⚡ Moderno', '🏛️ Clásico')
) AS t(left_concept, right_concept)
WHERE NOT EXISTS (SELECT 1 FROM wavelength_secrets LIMIT 1);


-- ── 5. Activar o launcher en app_config ───────────────────────────────────────
UPDATE app_config
SET value = value || '{"wavelength_launcher": true}'::jsonb
WHERE key = 'tools_enabled';


-- ============================================================
-- XŌGUN — Migración: Sistema de feedback in-app
-- Executar en Supabase Dashboard → SQL Editor
-- Seguro de executar varias veces (idempotente)
-- ============================================================

CREATE TABLE IF NOT EXISTS feedback (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind        TEXT NOT NULL DEFAULT 'bug',      -- 'bug' | 'idea'
  title       TEXT NOT NULL,
  description TEXT,
  page        TEXT,                              -- ruta desde onde se enviou
  status      TEXT NOT NULL DEFAULT 'new',       -- 'new' | 'in_progress' | 'done' | 'discarded'
  admin_note  TEXT,                              -- resposta / nota do admin
  created_by  UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

-- ── Políticas ────────────────────────────────────────────────────────────────

-- O usuario ve só os seus propios envíos; o admin ve todos
DROP POLICY IF EXISTS "ver o propio feedback ou todo se admin" ON feedback;
CREATE POLICY "ver o propio feedback ou todo se admin"
  ON feedback FOR SELECT
  USING (
    auth.uid() = created_by
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

-- Calquera usuario autenticado pode enviar feedback propio
DROP POLICY IF EXISTS "enviar feedback propio" ON feedback;
CREATE POLICY "enviar feedback propio"
  ON feedback FOR INSERT
  WITH CHECK (auth.uid() = created_by);

-- Só o admin actualiza estado e notas
DROP POLICY IF EXISTS "admin actualiza feedback" ON feedback;
CREATE POLICY "admin actualiza feedback"
  ON feedback FOR UPDATE
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- O autor pode borrar o seu; o admin pode borrar calquera
DROP POLICY IF EXISTS "borrar feedback propio ou admin" ON feedback;
CREATE POLICY "borrar feedback propio ou admin"
  ON feedback FOR DELETE
  USING (
    auth.uid() = created_by
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

CREATE INDEX IF NOT EXISTS feedback_status  ON feedback(status);
CREATE INDEX IF NOT EXISTS feedback_creator ON feedback(created_by);

-- ── Trigger para updated_at ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION feedback_touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS feedback_updated_at ON feedback;
CREATE TRIGGER feedback_updated_at
  BEFORE UPDATE ON feedback
  FOR EACH ROW EXECUTE FUNCTION feedback_touch_updated_at();


-- ============================================================
-- XŌGUN — Migración: Top 10 (xogo party con xuíz rotativo)
-- Executar en Supabase Dashboard → SQL Editor
-- Seguro de executar varias veces (idempotente)
-- ============================================================

-- ── 1. Partidas de Top 10 ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS top10_games (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code             TEXT UNIQUE NOT NULL,
  status           TEXT DEFAULT 'waiting',   -- 'waiting' | 'submitting' | 'judging' | 'results'
  round            INT DEFAULT 0,
  judge_id         UUID REFERENCES profiles(id) ON DELETE SET NULL,
  prompt           TEXT,
  prompt_id        UUID,
  used_prompt_ids  UUID[] DEFAULT '{}',
  created_by       UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE top10_games ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ver partidas de top10" ON top10_games;
CREATE POLICY "ver partidas de top10"
  ON top10_games FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "crear partida de top10 propia" ON top10_games;
CREATE POLICY "crear partida de top10 propia"
  ON top10_games FOR INSERT WITH CHECK (auth.uid() = created_by);

-- Tanto o anfitrión coma o xuíz da rolda poden avanzar o estado da partida
DROP POLICY IF EXISTS "host ou xuiz actualiza top10" ON top10_games;
CREATE POLICY "host ou xuiz actualiza top10"
  ON top10_games FOR UPDATE
  USING (auth.uid() = created_by OR auth.uid() = judge_id)
  WITH CHECK (auth.uid() = created_by OR auth.uid() = judge_id);

DROP POLICY IF EXISTS "anfitrión elimina top10" ON top10_games;
CREATE POLICY "anfitrión elimina top10"
  ON top10_games FOR DELETE USING (auth.uid() = created_by);

CREATE INDEX IF NOT EXISTS top10_games_code ON top10_games(code);


-- ── 2. Xogadores nunha partida de Top 10 ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS top10_players (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id    UUID NOT NULL REFERENCES top10_games(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (game_id, user_id)
);

ALTER TABLE top10_players ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ver xogadores de top10" ON top10_players;
CREATE POLICY "ver xogadores de top10"
  ON top10_players FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "unirse a partida de top10" ON top10_players;
CREATE POLICY "unirse a partida de top10"
  ON top10_players FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "saír de partida de top10" ON top10_players;
CREATE POLICY "saír de partida de top10"
  ON top10_players FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS top10_players_game ON top10_players(game_id);


-- ── 3. Respostas de cada rolda ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS top10_answers (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id    UUID NOT NULL REFERENCES top10_games(id) ON DELETE CASCADE,
  round      INT NOT NULL,
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  text       TEXT NOT NULL,
  rank       INT,                            -- posto que lle dá o xuíz (1 = mellor)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (game_id, round, user_id)
);

ALTER TABLE top10_answers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ver respostas de top10" ON top10_answers;
CREATE POLICY "ver respostas de top10"
  ON top10_answers FOR SELECT USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "enviar a propia resposta" ON top10_answers;
CREATE POLICY "enviar a propia resposta"
  ON top10_answers FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Só o xuíz desta partida pode puntuar (asignar rank) as respostas
DROP POLICY IF EXISTS "xuiz asigna orde" ON top10_answers;
CREATE POLICY "xuiz asigna orde"
  ON top10_answers FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM top10_games g
    WHERE g.id = top10_answers.game_id AND g.judge_id = auth.uid()
  ));

CREATE INDEX IF NOT EXISTS top10_answers_game_round ON top10_answers(game_id, round);


-- ── 4. Banco de categorías ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS top10_prompts (
  id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  text TEXT NOT NULL
);

-- RLS desactivado: lectura pública (como wavelength_secrets)
ALTER TABLE top10_prompts DISABLE ROW LEVEL SECURITY;

INSERT INTO top10_prompts (text)
SELECT * FROM (VALUES
  ('Cousas que levarías a unha illa deserta'),
  ('Razóns para chegar tarde a unha voda'),
  ('Cousas que non debes dicir nunha primeira cita'),
  ('O peor regalo de aniversario'),
  ('Cousas que farías se gañases a lotaría'),
  ('Excusas para non ir ao traballo'),
  ('Cousas que un robot nunca entendería dos humanos'),
  ('O mellor superpoder inútil'),
  ('Cousas que dirías se foses un vampiro moderno'),
  ('Razóns polas que un gato domina o mundo'),
  ('Cousas que meterías nunha cápsula do tempo'),
  ('O peor consello que che deu alguén'),
  ('Cousas raras que a xente garda no coche'),
  ('Razóns para non contestar o teléfono'),
  ('O mellor nome para unha banda de rock formada por avós'),
  ('Cousas que un fantasma faría nun Ikea'),
  ('O peor traballo do mundo'),
  ('Cousas que dirías nunha entrevista para ser pirata'),
  ('Razóns para levar un paraugas nun día soleado'),
  ('O mellor título para as túas memorias'),
  ('Cousas que un extraterrestre pensaría dos humanos ao chegar á Terra'),
  ('O peor lema para unha empresa de mudanzas'),
  ('Cousas que farías se foses invisible durante un día'),
  ('Razóns polas que os pingüíns non voan pero deberían'),
  ('O mellor nome para un restaurante de comida rápida para zombis')
) AS t(text)
WHERE NOT EXISTS (SELECT 1 FROM top10_prompts LIMIT 1);


-- ── 5. Activar o launcher en app_config ────────────────────────────────────────
UPDATE app_config
SET value = value || '{"top10_launcher": true}'::jsonb
WHERE key = 'tools_enabled';


-- Actualización do avatar Dragón coa nova ilustración
UPDATE avatars SET svg = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="m 29.329184,91.109337 c -1.88821,-1.90077 -2.86577,-3.241951 -3.77335,-5.176929 -0.9407,-2.005573 -1.23028,-3.386016 -1.22065,-5.8188 0.007,-1.728717 0.0615,-2.228675 0.37423,-3.420894 0.46941,-1.789733 1.73389,-4.361927 2.95157,-6.004017 1.42542,-1.922238 4.00438,-4.499348 6.68014,-6.675352 3.89216,-3.165203 5.44235,-4.943463 6.04851,-6.938409 0.47443,-1.561393 0.15836,-3.85064 -0.61667,-4.466335 -0.25221,-0.200361 -0.56157,-0.281027 -1.07777,-0.281027 -0.76322,0 -3.3447,0.600283 -3.57299,0.830846 -0.0864,0.08728 -0.009,0.325515 0.21741,0.671475 0.41321,0.630623 0.99743,1.78152 1.13987,2.245514 0.094,0.306283 0.0537,0.295101 -0.6388,-0.17694 -2.69633,-1.838064 -7.72754,-2.397221 -11.79944,-1.311363 -2.13308,0.568833 -5.46101,2.299947 -5.46101,2.840696 0,0.105487 0.21775,0.799317 0.48389,1.541846 0.26613,0.742528 0.48388,1.401804 0.48388,1.465057 0,0.122768 -0.99666,-0.285529 -3.66371,-1.500887 -0.91248,-0.415809 -1.71451,-0.768538 -1.78229,-0.783843 -0.0678,-0.0153 -0.25138,0.188095 -0.40798,0.451998 -0.21224,0.357658 -0.29956,0.793149 -0.34299,1.710447 -0.032,0.676843 -0.11891,1.230622 -0.19304,1.230622 -0.23281,0 -2.0385,-1.844326 -2.73407,-2.792566 -1.5093796,-2.057685 -2.1343696,-3.890596 -2.0472796,-6.004017 0.0636,-1.542943 0.33117,-2.200538 1.57663,-3.874686 0.7955896,-1.069437 1.0230196,-1.221065 1.0230196,-0.682065 0,0.374697 0.48448,1.066043 0.74706,1.066043 0.0957,0 0.94661,-0.551044 1.89095,-1.224542 0.94433,-0.673498 2.10594,-1.474616 2.58133,-1.780261 0.79725,-0.512568 0.85917,-0.588244 0.79753,-0.974604 -0.21453,-1.344608 -0.23147,-1.885588 -0.0741,-2.367039 0.29969,-0.917097 2.12312,-2.9379 7.9434,-8.803226 3.12444,-3.148618 6.07934,-6.227422 6.56643,-6.841787 1.52894,-1.928408 2.7635,-4.00878 3.62361,-6.106144 0.1716,-0.418437 0.19036,-0.290456 0.22563,1.539072 0.0312,1.616258 -0.0147,2.221416 -0.24114,3.184501 -0.36414,1.548455 -0.96443,2.986859 -1.74729,4.186773 -0.34654,0.531169 -0.66702,1.024695 -0.71217,1.096724 -0.13857,0.221061 1.17729,-0.772003 2.51114,-1.895134 3.93244,-3.311189 6.56987,-7.193289 8.25171,-12.145883 0.24456,-0.720188 0.49011,-1.361876 0.54565,-1.425977 0.2151,-0.24822 0.47826,2.431424 0.47082,4.794095 -0.009,2.81936 -0.24254,4.410663 -0.96643,6.581566 -0.45863,1.375431 -1.2297,2.970284 -1.98001,4.09542 -0.20653,0.309701 -0.42481,0.644195 -0.48506,0.74332 -0.0602,0.09913 0.28452,-0.06138 0.76617,-0.356674 3.36423,-2.062578 7.57749,-3.784973 10.13871,-4.144743 l 0.69127,-0.0971 -0.63895,0.414437 c -0.86477,0.560912 -2.49453,2.131419 -3.24222,3.12434 -0.33664,0.44705 -0.61193,0.827825 -0.61177,0.846167 1.4e-4,0.01834 1.10447,0.03984 2.454,0.04779 3.54276,0.02085 7.21071,0.670332 10.26159,1.817025 l 1.03346,0.388435 -1.24084,0.179713 c -1.62281,0.235033 -3.36015,0.743744 -4.82986,1.414233 l -1.18514,0.540664 0.93541,0.39303 c 2.50064,1.050686 5.15081,2.977529 7.4034,5.382732 0.8131,0.868179 1.46326,1.593751 1.44481,1.612383 -0.0185,0.01863 -0.52758,-0.08499 -1.13139,-0.230284 -0.60382,-0.145289 -1.81673,-0.307 -2.69535,-0.359356 l -1.59749,-0.09519 0.56407,0.620771 c 1.80211,1.983244 3.69679,5.898961 3.36822,6.961041 -0.0595,0.192401 -0.30927,1.03755 -0.55499,1.87811 -1.52509,5.217071 -4.14528,9.844384 -8.02927,14.179894 -1.02463,1.143742 -2.52672,2.59005 -3.14783,3.030933 -0.0317,0.02249 -0.0306,0.06816 0.002,0.101486 0.15182,0.153329 3.39814,-2.503117 4.83572,-3.957037 2.42287,-2.450415 4.02139,-4.620688 5.56326,-7.55308 2.32741,-4.426397 3.46132,-9.039794 3.43187,-13.962831 -0.0338,-5.648665 -1.22604,-10.741955 -3.68981,-15.763015 -2.54,-5.176401 -5.65869,-8.829058 -10.29322,-12.0556 -3.30666,-2.302083 -7.52089,-3.995099 -11.68242,-4.693267 l -1.52079,-0.25514 0.55302,-0.165921 c 0.30416,-0.09126 1.26847,-0.300532 2.14293,-0.465056 1.35142,-0.254263 2.12911,-0.300799 5.1845,-0.310222 3.75561,-0.01159 4.75868,0.07645 7.96456,0.699029 7.17745,1.393851 14.66524,4.933655 20.65391,9.764008 2.91187,2.348662 6.71873,6.441793 9.02273,9.701227 2.78505,3.939979 5.42729,9.492906 6.57747,13.823203 0.72653,2.735277 1.30857,6.74078 1.17583,8.091829 -0.0458,0.466609 -0.066,0.444196 -0.62902,-0.698141 -0.31991,-0.649125 -0.84781,-1.588641 -1.17311,-2.087812 -0.60509,-0.928521 -2.45032,-2.932195 -2.70032,-2.932195 -0.0898,0 -0.13332,1.246581 -0.12309,3.525615 0.0176,3.915344 -0.12156,5.503072 -0.76088,8.683627 -0.73626,3.662842 -1.74373,6.676537 -3.37645,10.100122 -1.97534,4.142005 -3.88634,6.98752 -6.73097,10.022562 -1.53049,1.632933 -1.7726,1.741693 -1.16569,0.523646 1.12785,-2.263552 1.83093,-5.213894 1.70828,-7.16846 -0.13901,-2.215297 -0.66943,-2.888345 -2.1681,-2.751101 -1.38711,0.12703 -3.17333,1.168257 -7.12237,4.151766 -7.29742,5.513232 -14.08098,8.91157 -23.25582,11.650409 -4.93231,1.472373 -6.99165,2.30009 -9.02065,3.625692 -1.68926,1.103646 -3.18554,2.729567 -3.18554,3.461545 0,0.138556 -0.061,0.25192 -0.13561,0.25192 -0.0746,0 -0.90023,-0.769701 -1.83476,-1.710447 z m 15.77,-39.919686 c -0.43124,-0.781034 -2.08774,-2.557564 -2.89969,-3.109798 l -0.65823,-0.447687 0.89007,-0.591009 c 1.32788,-0.881711 2.85895,-1.543277 4.55688,-1.968995 l 1.51769,-0.380525 -0.54991,-0.342824 c -0.7789,-0.48558 -2.07465,-1.045107 -3.0412,-1.313245 -1.13881,-0.315927 -3.47306,-0.42099 -4.64678,-0.209151 -1.0959,0.197798 -1.25062,0.423933 -0.29306,0.428338 1.17022,0.0054 4.87344,0.969186 4.87344,1.268361 0,0.05649 -0.2022,0.146075 -0.44933,0.199074 -1.29153,0.276981 -4.25455,2.282936 -5.17504,3.503491 l -0.32884,0.436028 1.21387,0.38007 c 1.55571,0.487103 3.50446,1.428631 4.46391,2.15672 0.41353,0.313809 0.77308,0.570562 0.799,0.570562 0.0259,0 -0.0968,-0.260735 -0.27278,-0.57941 z m -18.91501,-6.27537 c 0.92825,-0.31582 1.81665,-1.413213 2.50106,-3.089448 0.2244,-0.549576 0.39044,-1.052418 0.36898,-1.117427 -0.0627,-0.190062 -6.46463,4.234034 -6.46463,4.467445 0,0.133215 3.09704,-0.09129 3.59459,-0.26057 z m 14.81261,-4.667604 c 1.62013,-1.901627 4.02198,-3.994638 5.76295,-5.021926 0.48094,-0.283788 0.85422,-0.529774 0.82952,-0.546638 -0.0247,-0.01686 -0.82259,0.01373 -1.77309,0.06798 -3.03645,0.173322 -5.65983,1.048202 -8.17341,2.725778 -1.36327,0.909854 -1.3842,1.048642 -0.0879,0.582896 1.15617,-0.415401 4.64817,-1.365566 5.01866,-1.365566 0.12054,0 -0.15586,0.45677 -0.68651,1.134533 -0.49542,0.632761 -1.2624,1.883275 -1.73417,2.827473 -0.46523,0.931117 -0.73446,1.536508 -0.59828,1.345314 0.13618,-0.191195 0.78519,-0.978626 1.44224,-1.749846 z"/></svg>' WHERE name = 'Dragón';
