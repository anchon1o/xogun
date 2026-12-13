-- Xōgun en cousas · Parte 12: torneos por mesas (Plan 7.3)
-- Permite o formato 'tables' (partidas de 3+ xogadores) na táboa tournaments.
-- OPCIONAL: sen isto a app garda os torneos por mesas co formato 'league' e recoñéceos
-- polas roldas (cada mesa leva "table"), así que funcionan igual.
-- Só cambia a regra que valida o formato; non toca ningún dato. Pódese repetir.
SET search_path TO xogun, extensions;

ALTER TABLE xogun.tournaments DROP CONSTRAINT IF EXISTS tournaments_format_check;
ALTER TABLE xogun.tournaments ADD CONSTRAINT tournaments_format_check
  CHECK (format IN ('league', 'knockout', 'tables'));

-- Arranxa os torneos por mesas que se gardaron como 'league' antes deste ficheiro
UPDATE xogun.tournaments SET format = 'tables'
  WHERE format = 'league' AND jsonb_typeof(rounds -> 0 -> 0 -> 'table') = 'array';
