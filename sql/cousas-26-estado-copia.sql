-- Xōgun en cousas · Parte 26: «Como está a túa copia» (Plan 30.1–30.2)
-- Nota curta do estado da copia persoal (p. ex. «falta unha carta», «enfundado», «edición en inglés»).
-- copy_note: null = nada apuntado. copy_note_shared: se true, quen o pide prestado ve a nota.
-- Só se usa cando user_games.status é 'owned' ou 'favorite'.
-- Cada persoa só toca as súas filas (RLS xa existente).
-- Pódese repetir sen problema.
SET search_path TO xogun, extensions;

ALTER TABLE user_games ADD COLUMN IF NOT EXISTS copy_note TEXT
  CHECK (copy_note IS NULL OR char_length(copy_note) BETWEEN 1 AND 120);
ALTER TABLE user_games ADD COLUMN IF NOT EXISTS copy_note_shared BOOLEAN NOT NULL DEFAULT false;
