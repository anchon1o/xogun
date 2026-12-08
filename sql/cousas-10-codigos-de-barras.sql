-- Xōgun en cousas · Parte 10: códigos de barras das caixas (P24)
-- Sen BGG: a primeira vez que alguén escanea un código vincúlao a un xogo do catálogo;
-- despois, quen o escanee atópao directamente. Pódese repetir sen problema.
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

CREATE TABLE IF NOT EXISTS game_barcodes (
  code       TEXT PRIMARY KEY CHECK (code ~ '^[0-9]{8,14}$'),   -- EAN-8, UPC-A, EAN-13, GTIN-14
  game_id    UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS game_barcodes_game ON game_barcodes(game_id);

ALTER TABLE game_barcodes ENABLE ROW LEVEL SECURITY;

-- Regras (sen DROP: só se crean se aínda non existen)
DO $$
BEGIN
  -- Lectura: calquera usuario con sesión
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'game_barcodes' AND policyname = 'game_barcodes_select') THEN
    CREATE POLICY game_barcodes_select ON xogun.game_barcodes FOR SELECT TO authenticated USING (true);
  END IF;
  -- Vincular: calquera usuario con sesión, en nome propio
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'game_barcodes' AND policyname = 'game_barcodes_insert') THEN
    CREATE POLICY game_barcodes_insert ON xogun.game_barcodes FOR INSERT TO authenticated
      WITH CHECK (created_by = auth.uid());
  END IF;
  -- Corrixir un vínculo mal feito: quen o creou ou un admin
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'game_barcodes' AND policyname = 'game_barcodes_update') THEN
    CREATE POLICY game_barcodes_update ON xogun.game_barcodes FOR UPDATE TO authenticated
      USING (created_by = auth.uid() OR EXISTS (SELECT 1 FROM xogun.profiles WHERE id = auth.uid() AND is_admin))
      WITH CHECK (created_by = auth.uid() OR EXISTS (SELECT 1 FROM xogun.profiles WHERE id = auth.uid() AND is_admin));
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE ON game_barcodes TO authenticated;
