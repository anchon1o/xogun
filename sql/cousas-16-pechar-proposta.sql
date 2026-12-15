-- Xōgun en cousas · Parte 16: pechar unha proposta do grupo e crear a sesión no Calendario (Plan 11.1)
-- Tamén arranxa que os convidados a unha sesión do Calendario non a vían (a política de matches
-- só deixaba ver as propias, as públicas e aquelas nas que se xogou).
-- Pódese repetir sen problema (sen DROP).
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

-- ── Convidados ven a sesión e os outros convidados ─────────────
-- SECURITY DEFINER: le session_invites sen pasar pola súa RLS (evita recursión con matches)
CREATE OR REPLACE FUNCTION xogun.is_session_invitee(p_match_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = xogun, extensions, public
AS $$
  SELECT EXISTS (SELECT 1 FROM xogun.session_invites WHERE match_id = p_match_id AND user_id = auth.uid());
$$;
GRANT EXECUTE ON FUNCTION xogun.is_session_invitee(UUID) TO authenticated, service_role;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'matches' AND policyname = 'matches_select_invited') THEN
    CREATE POLICY matches_select_invited ON xogun.matches FOR SELECT TO authenticated
      USING (xogun.is_session_invitee(id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'session_invites' AND policyname = 'session_invites_select_same_session') THEN
    CREATE POLICY session_invites_select_same_session ON xogun.session_invites FOR SELECT TO authenticated
      USING (xogun.is_session_invitee(match_id));
  END IF;
END $$;

-- ── Proposta pechada: sesión creada e xogos escollidos ─────────
ALTER TABLE group_proposals ADD COLUMN IF NOT EXISTS match_id  UUID REFERENCES matches(id) ON DELETE SET NULL;
ALTER TABLE group_proposals ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ;
ALTER TABLE group_proposals ADD COLUMN IF NOT EXISTS chosen    UUID[];   -- xogos escollidos ao pechar

DO $$
BEGIN
  -- Pecha (actualiza) quen mandou a proposta ou un admin do grupo
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'group_proposals' AND policyname = 'group_proposals_update') THEN
    CREATE POLICY group_proposals_update ON xogun.group_proposals FOR UPDATE TO authenticated
      USING (created_by = auth.uid() OR xogun.is_group_admin(group_id))
      WITH CHECK (created_by = auth.uid() OR xogun.is_group_admin(group_id));
  END IF;
END $$;

GRANT UPDATE ON group_proposals TO authenticated;

SELECT 'Parte 16 feita' AS resultado;
