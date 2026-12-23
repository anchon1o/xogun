-- Xōgun en cousas · Parte 25: «Onde o gardo» (Plan 29.1)
-- Ubicación libre e curta de cada xogo na colección persoal (p. ex. «Andel 2», «Casa da aldea»).
-- Só se usa cando user_games.status é 'owned' ou 'favorite'; null = sen dicir.
-- Cada persoa só toca as súas filas (RLS xa existente).
-- Pódese repetir sen problema.
SET search_path TO xogun, extensions;

ALTER TABLE user_games ADD COLUMN IF NOT EXISTS location TEXT
  CHECK (location IS NULL OR char_length(location) BETWEEN 1 AND 40);
