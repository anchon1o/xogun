-- Xōgun en cousas · Parte 27: regras da casa de cada grupo para cada xogo (Plan 36.1)
-- Unha nota compartida por grupo e xogo («Empezamos con 3 cartas», «sen a carta X»…).
-- Ven, escriben e cambian os membros do grupo. Sen DELETE: baleirar o texto = sen regras.
-- Pódese repetir sen problema (sen DROP).
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

CREATE TABLE IF NOT EXISTS house_rules (
  group_id   UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  game_id    UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  text       TEXT NOT NULL DEFAULT '' CHECK (char_length(text) <= 1000),
  updated_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (group_id, game_id)
);
CREATE INDEX IF NOT EXISTS house_rules_game ON house_rules(game_id);

ALTER TABLE house_rules ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'house_rules' AND policyname = 'house_rules_select') THEN
    CREATE POLICY house_rules_select ON xogun.house_rules FOR SELECT TO authenticated
      USING (xogun.is_group_member(group_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'house_rules' AND policyname = 'house_rules_insert') THEN
    CREATE POLICY house_rules_insert ON xogun.house_rules FOR INSERT TO authenticated
      WITH CHECK (xogun.is_group_member(group_id) AND updated_by = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'house_rules' AND policyname = 'house_rules_update') THEN
    CREATE POLICY house_rules_update ON xogun.house_rules FOR UPDATE TO authenticated
      USING (xogun.is_group_member(group_id))
      WITH CHECK (xogun.is_group_member(group_id) AND updated_by = auth.uid());
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE ON house_rules TO authenticated;

SELECT 'Parte 27 feita' AS resultado;
