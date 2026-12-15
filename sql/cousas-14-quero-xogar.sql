-- Xōgun en cousas · Parte 14: lista «Quero xogar» (Plan 10.1)
-- Cada persoa marca xogos (seus ou alleos) que lle apetece xogar. Os ven as súas amizades
-- e os compañeiros de grupo, e «Que xogamos?» pon primeiro os que queren os que van.
-- Pódese repetir sen problema.
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;

CREATE TABLE IF NOT EXISTS play_wishes (
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  game_id    UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, game_id)
);
CREATE INDEX IF NOT EXISTS play_wishes_game ON play_wishes(game_id);

ALTER TABLE play_wishes ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  -- Ven a lista: a propia persoa, as súas amizades aceptadas e os compañeiros de grupo
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'play_wishes' AND policyname = 'play_wishes_select') THEN
    CREATE POLICY play_wishes_select ON xogun.play_wishes FOR SELECT TO authenticated USING (
      user_id = auth.uid() OR
      (xogun.is_member() AND (
        xogun.shares_group(user_id) OR
        EXISTS (SELECT 1 FROM xogun.friendships f WHERE f.status = 'accepted' AND
          ((f.requester = auth.uid() AND f.addressee = user_id) OR
           (f.addressee = auth.uid() AND f.requester = user_id)))
      ))
    );
  END IF;
  -- Só cada un marca e desmarca os seus
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'play_wishes' AND policyname = 'play_wishes_insert') THEN
    CREATE POLICY play_wishes_insert ON xogun.play_wishes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'xogun' AND tablename = 'play_wishes' AND policyname = 'play_wishes_delete') THEN
    CREATE POLICY play_wishes_delete ON xogun.play_wishes FOR DELETE TO authenticated USING (user_id = auth.uid());
  END IF;
END $$;

GRANT SELECT, INSERT, DELETE ON play_wishes TO authenticated;

SELECT 'Parte 14 feita' AS resultado, (SELECT count(*) FROM play_wishes) AS marcados;
