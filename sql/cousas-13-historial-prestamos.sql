-- Xōgun en cousas · Parte 13: historial de préstamos (Plan 9.1)
-- Cada vez que prestas un xogo gárdase unha fila; ao marcalo «Devolto» énchese returned_at.
-- user_games segue gardando o préstamo actual (loaned_to, loaned_at). Pódese repetir sen problema.
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

CREATE TABLE IF NOT EXISTS game_loans (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  game_id     UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  loaned_to   TEXT NOT NULL CHECK (char_length(loaned_to) BETWEEN 1 AND 60),
  loaned_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  returned_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS game_loans_user_game ON game_loans(user_id, game_id, loaned_at DESC);

ALTER TABLE game_loans ENABLE ROW LEVEL SECURITY;

-- Só o dono do xogo ve e anota os seus préstamos (sen DELETE)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'game_loans' AND policyname = 'game_loans_select') THEN
    CREATE POLICY game_loans_select ON xogun.game_loans FOR SELECT TO authenticated USING (user_id = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'game_loans' AND policyname = 'game_loans_insert') THEN
    CREATE POLICY game_loans_insert ON xogun.game_loans FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'game_loans' AND policyname = 'game_loans_update') THEN
    CREATE POLICY game_loans_update ON xogun.game_loans FOR UPDATE TO authenticated
      USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE ON game_loans TO authenticated;

-- Os préstamos que xa estaban abertos pasan ao historial (unha soa vez)
INSERT INTO game_loans (user_id, game_id, loaned_to, loaned_at)
SELECT ug.user_id, ug.game_id, ug.loaned_to, COALESCE(ug.loaned_at, NOW())
FROM user_games ug
WHERE ug.loaned_to IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM game_loans l WHERE l.user_id = ug.user_id AND l.game_id = ug.game_id AND l.returned_at IS NULL);

SELECT 'Parte 13 feita' AS resultado, (SELECT count(*) FROM game_loans) AS prestamos;
