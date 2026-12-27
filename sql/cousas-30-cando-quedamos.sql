-- Xōgun en cousas · Parte 30: «Cando quedamos?» (Plan 55.1)
-- Cada membro dun grupo marca os días que pode xogar (si / quizais).
-- Ven todos os membros do grupo; cada un só pon, cambia ou quita os seus días.
-- Pódese repetir sen problema (sen DROP).
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

CREATE TABLE IF NOT EXISTS group_availability (
  group_id   UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  day        DATE NOT NULL,
  status     TEXT NOT NULL DEFAULT 'yes' CHECK (status IN ('yes', 'maybe')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (group_id, user_id, day)
);
CREATE INDEX IF NOT EXISTS group_availability_day ON group_availability(group_id, day);

ALTER TABLE group_availability ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'group_availability' AND policyname = 'group_availability_select') THEN
    CREATE POLICY group_availability_select ON xogun.group_availability FOR SELECT TO authenticated
      USING (xogun.is_group_member(group_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'group_availability' AND policyname = 'group_availability_insert') THEN
    CREATE POLICY group_availability_insert ON xogun.group_availability FOR INSERT TO authenticated
      WITH CHECK (user_id = auth.uid() AND xogun.is_group_member(group_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'group_availability' AND policyname = 'group_availability_update') THEN
    CREATE POLICY group_availability_update ON xogun.group_availability FOR UPDATE TO authenticated
      USING (user_id = auth.uid())
      WITH CHECK (user_id = auth.uid() AND xogun.is_group_member(group_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'group_availability' AND policyname = 'group_availability_delete') THEN
    CREATE POLICY group_availability_delete ON xogun.group_availability FOR DELETE TO authenticated
      USING (user_id = auth.uid());
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON group_availability TO authenticated;

SELECT 'Parte 30 feita' AS resultado;
