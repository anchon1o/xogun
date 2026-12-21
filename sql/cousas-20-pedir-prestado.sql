-- Xōgun en cousas · Parte 20: pedir un xogo prestado (Plan 20.1 e 20.2)
-- Unha persoa pídelle a outra un xogo que ten como «Teño»; quen o ten acepta (queda como
-- prestado na súa colección) ou di que agora non. Quen o pediu ve «Que me prestaron».
-- Estados: pending → accepted → returned, ou pending → declined / cancelled. Sen DELETE.
-- Pódese repetir sen problema.
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

CREATE TABLE IF NOT EXISTS loan_requests (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id      UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  owner_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  requester_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  note         TEXT CHECK (note IS NULL OR char_length(note) <= 200),
  status       TEXT NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled', 'returned')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  answered_at  TIMESTAMPTZ,
  returned_at  TIMESTAMPTZ,
  CHECK (owner_id <> requester_id)
);
CREATE INDEX IF NOT EXISTS loan_requests_owner ON loan_requests(owner_id, status);
CREATE INDEX IF NOT EXISTS loan_requests_requester ON loan_requests(requester_id, status);
-- Unha soa petición aberta por persoa, xogo e dono
CREATE UNIQUE INDEX IF NOT EXISTS loan_requests_one_pending
  ON loan_requests(game_id, owner_id, requester_id) WHERE status = 'pending';

ALTER TABLE loan_requests ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  -- Ven a petición só as dúas persoas
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'loan_requests' AND policyname = 'loan_requests_select') THEN
    CREATE POLICY loan_requests_select ON xogun.loan_requests FOR SELECT TO authenticated
      USING (owner_id = auth.uid() OR requester_id = auth.uid());
  END IF;
  -- Pide quen está activo, só no seu nome, e só un xogo que pode ver como «Teño» do dono
  -- (a subconsulta respecta a RLS de user_games, é dicir, a visibilidade da colección)
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'loan_requests' AND policyname = 'loan_requests_insert') THEN
    CREATE POLICY loan_requests_insert ON xogun.loan_requests FOR INSERT TO authenticated WITH CHECK (
      requester_id = auth.uid() AND status = 'pending' AND xogun.is_member() AND
      EXISTS (SELECT 1 FROM xogun.user_games ug WHERE ug.user_id = owner_id AND ug.game_id = loan_requests.game_id AND ug.status IN ('owned', 'favorite'))
    );
  END IF;
  -- Responde o dono (aceptar, agora non, devolto); quen pediu pode cancelala
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'loan_requests' AND policyname = 'loan_requests_update') THEN
    CREATE POLICY loan_requests_update ON xogun.loan_requests FOR UPDATE TO authenticated
      USING (owner_id = auth.uid() OR requester_id = auth.uid())
      WITH CHECK (owner_id = auth.uid() OR (requester_id = auth.uid() AND status IN ('pending', 'cancelled')));
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE ON loan_requests TO authenticated;

SELECT 'Parte 20 feita' AS resultado, (SELECT count(*) FROM loan_requests) AS peticions;
