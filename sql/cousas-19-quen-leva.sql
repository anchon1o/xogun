-- Xōgun en cousas · Parte 19: quen leva cada xogo á quedada (Plan 17.2)
-- Nas sesións planificadas do Calendario (tamén as que saen de pechar unha proposta do grupo),
-- cada persoa que vai (quen creou a sesión ou un convidado) marca «Eu levo este» nun xogo.
-- Ven as marcas quen creou a sesión e os convidados. Cada un pon e quita só as súas.
-- Pódese repetir sen problema (sen DROP).
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

CREATE TABLE IF NOT EXISTS session_bring (
  match_id   UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  game_id    UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (match_id, game_id, user_id)
);
CREATE INDEX IF NOT EXISTS session_bring_match ON session_bring(match_id);

ALTER TABLE session_bring ENABLE ROW LEVEL SECURITY;

-- Quen creou a sesión ou está convidado (SECURITY DEFINER: sen pasar pola RLS de matches)
CREATE OR REPLACE FUNCTION xogun.is_session_participant(p_match_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = xogun, extensions, public
AS $$
  SELECT EXISTS (SELECT 1 FROM xogun.matches WHERE id = p_match_id AND created_by = auth.uid())
      OR EXISTS (SELECT 1 FROM xogun.session_invites WHERE match_id = p_match_id AND user_id = auth.uid());
$$;
GRANT EXECUTE ON FUNCTION xogun.is_session_participant(UUID) TO authenticated, service_role;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'session_bring' AND policyname = 'session_bring_select') THEN
    CREATE POLICY session_bring_select ON xogun.session_bring FOR SELECT TO authenticated
      USING (xogun.is_session_participant(match_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'session_bring' AND policyname = 'session_bring_insert') THEN
    CREATE POLICY session_bring_insert ON xogun.session_bring FOR INSERT TO authenticated
      WITH CHECK (user_id = auth.uid() AND xogun.is_session_participant(match_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'session_bring' AND policyname = 'session_bring_delete') THEN
    CREATE POLICY session_bring_delete ON xogun.session_bring FOR DELETE TO authenticated
      USING (user_id = auth.uid());
  END IF;
END $$;

GRANT SELECT, INSERT, DELETE ON session_bring TO authenticated;

SELECT 'Parte 19 feita' AS resultado;
