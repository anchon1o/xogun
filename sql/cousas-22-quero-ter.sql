-- Xōgun en cousas · Parte 22: «Quero ter» con prioridade e prezo orientativo (Plan 24.1)
-- Só se usan cando user_games.status = 'wishlist'. Cada persoa só toca as súas filas (RLS xa existente).
-- wish_priority: 1 = moitas ganas, 2 = algún día, 3 = se aparece barato (null = sen dicir).
-- wish_price: prezo orientativo en euros (null = sen prezo).
-- Pódese repetir sen problema.
SET search_path TO xogun, extensions;

ALTER TABLE user_games ADD COLUMN IF NOT EXISTS wish_priority SMALLINT
  CHECK (wish_priority BETWEEN 1 AND 3);
ALTER TABLE user_games ADD COLUMN IF NOT EXISTS wish_price NUMERIC(7,2)
  CHECK (wish_price >= 0);
