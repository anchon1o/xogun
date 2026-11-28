-- Xōgun en cousas · Parte 6: guía rápida nas fichas e partidas visibles para quen xogou
-- Executar despois da parte 5. Pódese repetir sen problema.
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

-- ── 1. Guía rápida de cada xogo ─────────────────────────────────────────────
-- Texto libre, curto, escrito polo grupo. Cada liña que empece por "- " vese como punto.
ALTER TABLE games ADD COLUMN IF NOT EXISTS guide_setup TEXT;   -- Preparación
ALTER TABLE games ADD COLUMN IF NOT EXISTS guide_turn  TEXT;   -- Como é un turno
ALTER TABLE games ADD COLUMN IF NOT EXISTS guide_end   TEXT;   -- Fin da partida e quen gaña
ALTER TABLE games ADD COLUMN IF NOT EXISTS guide_tips  TEXT;   -- Dúbidas frecuentes e consellos
ALTER TABLE games ADD COLUMN IF NOT EXISTS guide_updated_by UUID REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE games ADD COLUMN IF NOT EXISTS guide_updated_at TIMESTAMPTZ;

-- ── 2. Partidas: visibles tamén para quen xogou nelas ──────────────────────
-- Función auxiliar (SECURITY DEFINER) para non entrar nun bucle entre as regras de matches e match_players.
CREATE OR REPLACE FUNCTION xogun.is_match_player(p_match_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = xogun, public
AS $$
  SELECT EXISTS (SELECT 1 FROM xogun.match_players WHERE match_id = p_match_id AND user_id = auth.uid());
$$;
GRANT EXECUTE ON FUNCTION xogun.is_match_player(UUID) TO authenticated, service_role;

DROP POLICY IF EXISTS "partidas públicas ou propias" ON matches;
DROP POLICY IF EXISTS "partidas públicas, propias ou nas que xoguei" ON matches;
CREATE POLICY "partidas públicas, propias ou nas que xoguei" ON matches
  FOR SELECT USING (is_public = true OR auth.uid() = created_by OR xogun.is_match_player(id));

DROP POLICY IF EXISTS "xogadores visibles coa partida" ON match_players;
CREATE POLICY "xogadores visibles coa partida" ON match_players
  FOR SELECT USING (
    user_id = auth.uid() OR
    EXISTS (SELECT 1 FROM matches m WHERE m.id = match_id AND
      (m.is_public = true OR m.created_by = auth.uid() OR xogun.is_match_player(m.id))));

SELECT 'Parte 6 feita' AS resultado,
  (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'xogun' AND table_name = 'games' AND column_name LIKE 'guide_%') AS columnas_guia;
