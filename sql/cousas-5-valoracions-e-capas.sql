-- Xōgun en cousas · Parte 5: valoracións propias e fotos das caixas
-- Executar unha vez despois das partes 1 a 4. Pódese repetir sen problema.
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

-- ── 1. Quen é membro de Xōgun ───────────────────────────────────────────────
-- En cousas compártense usuarios con outras apps: só conta quen ten perfil activo en Xōgun.
CREATE OR REPLACE FUNCTION xogun.is_member()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = xogun, public
AS $$
  SELECT EXISTS (SELECT 1 FROM xogun.profiles WHERE id = auth.uid() AND is_active IS NOT FALSE);
$$;
GRANT EXECUTE ON FUNCTION xogun.is_member() TO anon, authenticated, service_role;

-- ── 2. Valoracións: calquera membro pode valorar calquera xogo (1 a 10) ─────
-- Non fai falta telo na colección. A media de Xōgun sae de aquí.
CREATE TABLE IF NOT EXISTS game_ratings (
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  game_id    UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  rating     SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 10),
  comment    TEXT CHECK (char_length(comment) <= 280),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, game_id)
);
CREATE INDEX IF NOT EXISTS game_ratings_game ON game_ratings(game_id);

ALTER TABLE game_ratings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "membros ven as valoracións" ON game_ratings;
CREATE POLICY "membros ven as valoracións" ON game_ratings
  FOR SELECT USING (xogun.is_member());
DROP POLICY IF EXISTS "cada un xestiona as súas valoracións" ON game_ratings;
CREATE POLICY "cada un xestiona as súas valoracións" ON game_ratings
  FOR ALL USING (auth.uid() = user_id AND xogun.is_member())
  WITH CHECK (auth.uid() = user_id AND xogun.is_member());

-- Media e número de votos por xogo
CREATE OR REPLACE VIEW game_rating_stats AS
  SELECT game_id,
         ROUND(AVG(rating)::NUMERIC, 1) AS avg_rating,
         COUNT(*)::INT                  AS ratings_count
  FROM game_ratings
  GROUP BY game_id;

-- Pasar as notas que xa había na colección
INSERT INTO game_ratings (user_id, game_id, rating)
SELECT user_id, game_id, personal_rating
FROM user_games
WHERE personal_rating BETWEEN 1 AND 10
ON CONFLICT (user_id, game_id) DO NOTHING;

-- Manter user_games.personal_rating igual que a valoración (para exportar CSV e lista de donos)
CREATE OR REPLACE FUNCTION xogun.sync_personal_rating()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = xogun, public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE xogun.user_games SET personal_rating = NULL WHERE user_id = OLD.user_id AND game_id = OLD.game_id;
    RETURN OLD;
  END IF;
  UPDATE xogun.user_games SET personal_rating = NEW.rating WHERE user_id = NEW.user_id AND game_id = NEW.game_id;
  NEW.updated_at := NOW();
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS game_ratings_sync ON game_ratings;
CREATE TRIGGER game_ratings_sync
  BEFORE INSERT OR UPDATE ON game_ratings
  FOR EACH ROW EXECUTE FUNCTION xogun.sync_personal_rating();
DROP TRIGGER IF EXISTS game_ratings_sync_delete ON game_ratings;
CREATE TRIGGER game_ratings_sync_delete
  AFTER DELETE ON game_ratings
  FOR EACH ROW EXECUTE FUNCTION xogun.sync_personal_rating();

-- A nota de BGG xa non se usa (cambia co tempo e non estamos conectados a BGG)
UPDATE app_config
SET value = (value::jsonb - 'bgg_rating')
WHERE key = 'visible_game_fields' AND value ? 'bgg_rating';

-- Xogos party fóra de Ferramentas (hai apps propias para iso). Pódense reactivar en Admin → Funcionalidades.
UPDATE app_config
SET value = value || '{"social_game_launcher": false, "wavelength_launcher": false, "top10_launcher": false}'::jsonb
WHERE key = 'tools_enabled';

-- ── 3. Fotos das caixas (Supabase Storage, bucket público "xogun-capas") ─────
-- Gárdanse reducidas a uns 30-60 KB: 420 capas ocupan uns 20 MB.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('xogun-capas', 'xogun-capas', true, 1048576, ARRAY['image/webp', 'image/jpeg', 'image/png'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 1048576,
  allowed_mime_types = ARRAY['image/webp', 'image/jpeg', 'image/png'];

DROP POLICY IF EXISTS "xogun capas: ler" ON storage.objects;
CREATE POLICY "xogun capas: ler" ON storage.objects
  FOR SELECT USING (bucket_id = 'xogun-capas');
DROP POLICY IF EXISTS "xogun capas: subir membros" ON storage.objects;
CREATE POLICY "xogun capas: subir membros" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'xogun-capas' AND xogun.is_member());
DROP POLICY IF EXISTS "xogun capas: borrar admin" ON storage.objects;
CREATE POLICY "xogun capas: borrar admin" ON storage.objects
  FOR DELETE TO authenticated USING (
    bucket_id = 'xogun-capas' AND EXISTS (SELECT 1 FROM xogun.profiles WHERE id = auth.uid() AND is_admin));

-- ── 4. Permisos da API ──────────────────────────────────────────────────────
GRANT ALL ON game_ratings TO anon, authenticated, service_role;
GRANT SELECT ON game_rating_stats TO authenticated, service_role;

SELECT 'Parte 5 feita' AS resultado,
  (SELECT count(*) FROM game_ratings) AS valoracions_pasadas,
  (SELECT count(*) FROM storage.buckets WHERE id = 'xogun-capas') AS bucket_capas;
