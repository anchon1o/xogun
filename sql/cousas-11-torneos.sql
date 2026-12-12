-- Xōgun en cousas · Parte 11: torneos sinxelos (Plan 6.2, P10)
-- Un torneo garda os xogadores (nomes) e as roldas cos emparellamentos e resultados en JSON.
-- Formatos: 'league' (todos contra todos) e 'knockout' (eliminatoria).
-- Vese e énchese por quen o creou e, se ten grupo, polos membros dese grupo.
-- Pódese repetir sen problema (sen DROP).
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

CREATE TABLE IF NOT EXISTS tournaments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  format     TEXT NOT NULL CHECK (format IN ('league', 'knockout')),
  game_id    UUID REFERENCES games(id) ON DELETE SET NULL,
  game_name  TEXT,
  group_id   UUID REFERENCES groups(id) ON DELETE SET NULL,
  players    JSONB NOT NULL DEFAULT '[]'::jsonb,   -- ["Ana", "Brais", …]
  rounds     JSONB NOT NULL DEFAULT '[]'::jsonb,   -- [[{id, a, b, winner: 'a'|'b'|'draw'|null, match_id}], …]
  status     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'finished')),
  champion   TEXT,
  created_by UUID NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS tournaments_created_by ON tournaments(created_by);
CREATE INDEX IF NOT EXISTS tournaments_group ON tournaments(group_id);

ALTER TABLE tournaments ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'tournaments' AND policyname = 'tournaments_select') THEN
    CREATE POLICY tournaments_select ON xogun.tournaments FOR SELECT TO authenticated
      USING (created_by = auth.uid() OR (group_id IS NOT NULL AND xogun.is_group_member(group_id)));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'tournaments' AND policyname = 'tournaments_insert') THEN
    CREATE POLICY tournaments_insert ON xogun.tournaments FOR INSERT TO authenticated
      WITH CHECK (created_by = auth.uid());
  END IF;
  -- Anotar resultados: quen o creou ou calquera membro do seu grupo
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'tournaments' AND policyname = 'tournaments_update') THEN
    CREATE POLICY tournaments_update ON xogun.tournaments FOR UPDATE TO authenticated
      USING (created_by = auth.uid() OR (group_id IS NOT NULL AND xogun.is_group_member(group_id)))
      WITH CHECK (created_by = auth.uid() OR (group_id IS NOT NULL AND xogun.is_group_member(group_id)));
  END IF;
  -- Eliminar: só quen o creou (a app pide confirmación)
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'tournaments' AND policyname = 'tournaments_delete') THEN
    CREATE POLICY tournaments_delete ON xogun.tournaments FOR DELETE TO authenticated
      USING (created_by = auth.uid());
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON tournaments TO authenticated;
