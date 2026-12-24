-- Xōgun en cousas · Parte 28: dúbidas de regras de cada grupo para cada xogo (Plan 37.2)
-- Preguntas curtas («Pódese mover en diagonal?») e a resposta que acorda o grupo.
-- Ven, preguntan e responden os membros do grupo. Elimina quen preguntou ou un admin do grupo.
-- Pódese repetir sen problema (sen DROP).
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

CREATE TABLE IF NOT EXISTS rule_questions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id    UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  game_id     UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  question    TEXT NOT NULL CHECK (char_length(question) BETWEEN 1 AND 300),
  answer      TEXT CHECK (answer IS NULL OR char_length(answer) <= 600),
  asked_by    UUID REFERENCES profiles(id) ON DELETE SET NULL,
  answered_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  answered_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS rule_questions_game ON rule_questions(game_id, group_id);

ALTER TABLE rule_questions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'rule_questions' AND policyname = 'rule_questions_select') THEN
    CREATE POLICY rule_questions_select ON xogun.rule_questions FOR SELECT TO authenticated
      USING (xogun.is_group_member(group_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'rule_questions' AND policyname = 'rule_questions_insert') THEN
    CREATE POLICY rule_questions_insert ON xogun.rule_questions FOR INSERT TO authenticated
      WITH CHECK (xogun.is_group_member(group_id) AND asked_by = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'rule_questions' AND policyname = 'rule_questions_update') THEN
    CREATE POLICY rule_questions_update ON xogun.rule_questions FOR UPDATE TO authenticated
      USING (xogun.is_group_member(group_id))
      WITH CHECK (xogun.is_group_member(group_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'rule_questions' AND policyname = 'rule_questions_delete') THEN
    CREATE POLICY rule_questions_delete ON xogun.rule_questions FOR DELETE TO authenticated
      USING (asked_by = auth.uid() OR xogun.is_group_admin(group_id));
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON rule_questions TO authenticated;

SELECT 'Parte 28 feita' AS resultado;
