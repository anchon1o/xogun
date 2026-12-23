-- Xōgun en cousas · Parte 24: con que expansións se xogou cada partida (Plan 28.1)
-- matches.expansion_ids: IDs (games.id) das expansións usadas; null ou baleiro = só o xogo base.
-- Pódese repetir sen problema.
SET search_path TO xogun, extensions;

ALTER TABLE matches ADD COLUMN IF NOT EXISTS expansion_ids UUID[];
