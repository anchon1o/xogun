-- Xōgun en cousas · Parte 23: expansións ligadas ao seu xogo base (Plan 27.1)
-- games.base_game_id: se o xogo é unha expansión, o xogo base do catálogo (null = xogo normal).
-- Se se borra o xogo base, a expansión queda solta (ON DELETE SET NULL).
-- Pódese repetir sen problema.
SET search_path TO xogun, extensions;

ALTER TABLE games ADD COLUMN IF NOT EXISTS base_game_id UUID
  REFERENCES games(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS games_base_game_id_idx ON games(base_game_id) WHERE base_game_id IS NOT NULL;

DO $$ BEGIN
  ALTER TABLE games ADD CONSTRAINT games_base_not_self CHECK (base_game_id IS NULL OR base_game_id <> id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
