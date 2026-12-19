-- Xōgun en cousas · Parte 17: resumo da quedada na páxina do grupo (Plan 13.2)
-- As partidas do Marcador gárdanse privadas (is_public false) e cos xogadores como nomes,
-- así que os convidados non verían as partidas que gardaron os outros. Esta función devolve,
-- só a quen creou a sesión ou foi convidado, as partidas rematadas que gardaron eses mesmos
-- (creador + convidados) entre 6 h antes e 18 h despois da hora da quedada.
-- Pódese repetir sen problema (sen DROP).
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

CREATE OR REPLACE FUNCTION xogun.session_matches(p_session UUID)
RETURNS TABLE (
  id            UUID,
  game_id       UUID,
  game_name     TEXT,
  created_by    UUID,
  started_at    TIMESTAMPTZ,
  finished_at   TIMESTAMPTZ,
  duration_mins SMALLINT,
  players       JSONB
)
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
  SELECT x.id, x.game_id, COALESCE(g.name, x.game_name), x.created_by, x.started_at, x.finished_at, x.duration_mins,
         COALESCE((
           SELECT jsonb_agg(jsonb_build_object(
                    'name', COALESCE(p.display_name, replace(p.email, '@xogun.app', ''), x2.guest_name, '?'),
                    'user_id', x2.user_id,
                    'winner', COALESCE(x2.winner, false)) ORDER BY x2.winner DESC NULLS LAST, x2.created_at)
           FROM xogun.match_players x2
           LEFT JOIN xogun.profiles p ON p.id = x2.user_id
           WHERE x2.match_id = x.id
         ), '[]'::jsonb)
  FROM xogun.matches x
  JOIN s ON true
  LEFT JOIN xogun.games g ON g.id = x.game_id
  WHERE x.id <> s.id
    AND x.status = 'finished'
    AND x.created_by IN (SELECT uid FROM who)
    AND COALESCE(x.started_at, x.finished_at, x.created_at) BETWEEN s.planned_at - INTERVAL '6 hours' AND s.planned_at + INTERVAL '18 hours'
  ORDER BY COALESCE(x.started_at, x.finished_at, x.created_at);
$$;

GRANT EXECUTE ON FUNCTION xogun.session_matches(UUID) TO authenticated, service_role;
