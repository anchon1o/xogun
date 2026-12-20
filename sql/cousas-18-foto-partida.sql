-- Xōgun en cousas · Parte 18: foto da mesa nas partidas (Plan 15.2)
-- A foto redúcese no navegador (1200 px, WebP) e sóbese ao bucket público "xogun-capas"
-- (carpeta "partidas/"); a partida garda só a URL en matches.photo_url.
-- O resumo da quedada (session_matches, parte 17) non se cambia para non ter que facer DROP:
-- esta función devolve as fotos das mesmas partidas, coas mesmas regras de acceso.
-- Pódese repetir sen problema (sen DROP).
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

ALTER TABLE xogun.matches ADD COLUMN IF NOT EXISTS photo_url TEXT;

CREATE OR REPLACE FUNCTION xogun.session_match_photos(p_session UUID)
RETURNS TABLE (id UUID, photo_url TEXT)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = xogun, extensions, public
AS $$
  WITH s AS (
    SELECT m.id, m.created_by, m.planned_at
    FROM xogun.matches m
    WHERE m.id = p_session AND m.planned_at IS NOT NULL
      AND (m.created_by = auth.uid()
           OR EXISTS (SELECT 1 FROM xogun.session_invites i WHERE i.match_id = m.id AND i.user_id = auth.uid()))
  ), who AS (
    SELECT created_by AS uid FROM s
    UNION
    SELECT i.user_id FROM xogun.session_invites i JOIN s ON i.match_id = s.id
  )
  SELECT x.id, x.photo_url
  FROM xogun.matches x
  JOIN s ON true
  WHERE x.id <> s.id
    AND x.status = 'finished'
    AND x.photo_url IS NOT NULL
    AND x.created_by IN (SELECT uid FROM who)
    AND COALESCE(x.started_at, x.finished_at, x.created_at) BETWEEN s.planned_at - INTERVAL '6 hours' AND s.planned_at + INTERVAL '18 hours';
$$;

GRANT EXECUTE ON FUNCTION xogun.session_match_photos(UUID) TO authenticated, service_role;

SELECT 'Parte 18 feita' AS resultado,
  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema = 'xogun' AND table_name = 'matches' AND column_name = 'photo_url') AS columna_foto;
