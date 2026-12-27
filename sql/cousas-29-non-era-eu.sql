-- Xōgun en cousas · Parte 29: «Non era eu» (Plan 54.2)
-- Ao gardar unha partida, os nomes que coinciden coa xente de quen a garda líganse á súa conta
-- (Plan 53). Se a ligazón está mal, a persoa ligada pode desligarse: a RLS de match_players só
-- deixa cambiar os xogadores a quen creou a partida, así que vai pola función
-- unlink_me_from_match (SECURITY DEFINER): só quita o seu propio user_id (o nome queda como
-- convidado) e só en partidas que non creou. Non borra nada. Pódese repetir sen problema.
SET search_path TO xogun, extensions;

CREATE OR REPLACE FUNCTION xogun.unlink_me_from_match(p_match UUID)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = xogun, extensions, public
AS $$
DECLARE
  v_name TEXT;
  v_count INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN RETURN 0; END IF;
  IF EXISTS (SELECT 1 FROM xogun.matches WHERE id = p_match AND created_by = auth.uid()) THEN
    RETURN 0;
  END IF;
  SELECT COALESCE(NULLIF(display_name, ''), split_part(email, '@', 1)) INTO v_name
    FROM xogun.profiles WHERE id = auth.uid();
  UPDATE xogun.match_players
     SET user_id = NULL,
         guest_name = COALESCE(NULLIF(guest_name, ''), v_name, 'Convidado')
   WHERE match_id = p_match AND user_id = auth.uid();
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END $$;

GRANT EXECUTE ON FUNCTION xogun.unlink_me_from_match(UUID) TO authenticated;

SELECT 'Parte 29 feita' AS resultado;
