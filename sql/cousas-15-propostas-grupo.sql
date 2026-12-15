-- Xōgun en cousas · Parte 15: propostas de «Que xogamos?» para o grupo (Plan 10.2)
-- Quen planifica manda os xogos escollidos a un grupo; os membros votan (👍) os que lles apetecen.
-- Pódese repetir sen problema.
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

CREATE TABLE IF NOT EXISTS group_proposals (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id   UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  play_on    DATE,                                  -- día da quedada (opcional)
  items      JSONB NOT NULL DEFAULT '[]'::jsonb,    -- [{game_id, owners: [nomes]}]
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS group_proposals_group ON group_proposals(group_id, created_at DESC);

CREATE TABLE IF NOT EXISTS group_proposal_votes (
  proposal_id UUID NOT NULL REFERENCES group_proposals(id) ON DELETE CASCADE,
  game_id     UUID NOT NULL,
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (proposal_id, game_id, user_id)
);

ALTER TABLE group_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_proposal_votes ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  -- Propostas: as ven e as crean os membros do grupo; bórraas quen a fixo ou un admin do grupo
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'group_proposals' AND policyname = 'group_proposals_select') THEN
    CREATE POLICY group_proposals_select ON xogun.group_proposals FOR SELECT TO authenticated
      USING (xogun.is_group_member(group_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'group_proposals' AND policyname = 'group_proposals_insert') THEN
    CREATE POLICY group_proposals_insert ON xogun.group_proposals FOR INSERT TO authenticated
      WITH CHECK (created_by = auth.uid() AND xogun.is_group_member(group_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'group_proposals' AND policyname = 'group_proposals_delete') THEN
    CREATE POLICY group_proposals_delete ON xogun.group_proposals FOR DELETE TO authenticated
      USING (created_by = auth.uid() OR xogun.is_group_admin(group_id));
  END IF;

  -- Votos: os ven os membros do grupo da proposta; cada un pon e quita os seus
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'group_proposal_votes' AND policyname = 'group_proposal_votes_select') THEN
    CREATE POLICY group_proposal_votes_select ON xogun.group_proposal_votes FOR SELECT TO authenticated
      USING (EXISTS (SELECT 1 FROM xogun.group_proposals p WHERE p.id = proposal_id AND xogun.is_group_member(p.group_id)));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'group_proposal_votes' AND policyname = 'group_proposal_votes_insert') THEN
    CREATE POLICY group_proposal_votes_insert ON xogun.group_proposal_votes FOR INSERT TO authenticated
      WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM xogun.group_proposals p WHERE p.id = proposal_id AND xogun.is_group_member(p.group_id)));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'group_proposal_votes' AND policyname = 'group_proposal_votes_delete') THEN
    CREATE POLICY group_proposal_votes_delete ON xogun.group_proposal_votes FOR DELETE TO authenticated
      USING (user_id = auth.uid());
  END IF;
END $$;

GRANT SELECT, INSERT, DELETE ON group_proposals TO authenticated;
GRANT SELECT, INSERT, DELETE ON group_proposal_votes TO authenticated;

SELECT 'Parte 15 feita' AS resultado, (SELECT count(*) FROM group_proposals) AS propostas;
