-- Xōgun en cousas · Parte 7: préstamos de xogos
-- Executar despois da parte 6. Pódese repetir sen problema.
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

-- A quen lle deixaches o xogo (texto libre: pode non ter conta en Xōgun) e desde cando
ALTER TABLE user_games ADD COLUMN IF NOT EXISTS loaned_to TEXT CHECK (char_length(loaned_to) <= 60);
ALTER TABLE user_games ADD COLUMN IF NOT EXISTS loaned_at TIMESTAMPTZ;

SELECT 'Parte 7 feita' AS resultado,
  (SELECT count(*) FROM information_schema.columns
   WHERE table_schema = 'xogun' AND table_name = 'user_games' AND column_name IN ('loaned_to', 'loaned_at')) AS columnas;
