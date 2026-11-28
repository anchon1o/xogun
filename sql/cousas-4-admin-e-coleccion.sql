-- Xōgun en cousas · Parte 4/4: permisos, admin e a túa colección
CREATE SCHEMA IF NOT EXISTS xogun;
SET search_path TO xogun, extensions;


-- Permisos para a API de Supabase sobre o esquema xogun
GRANT USAGE ON SCHEMA xogun TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES    IN SCHEMA xogun TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA xogun TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES  IN SCHEMA xogun TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA xogun GRANT ALL ON TABLES    TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA xogun GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA xogun GRANT ALL ON ROUTINES  TO anon, authenticated, service_role;

-- As funcións buscan sempre as táboas en xogun
DO $$
DECLARE f RECORD;
BEGIN
  FOR f IN SELECT p.oid::regprocedure AS sig FROM pg_proc p
           JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'xogun'
  LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = xogun, extensions, public', f.sig);
  END LOOP;
END $$;

-- Paso 2: Engadir á colección de Antonio
-- SUBSTITÚE 'TU_USER_ID' polo UUID do teu usuario en Supabase
-- Authentication → Users → copia o UUID
-- ============================================================

DO $$
DECLARE
  v_usuario TEXT := 'ancho';   -- <- O TEU USUARIO DE XOGUN (sen @xogun.app). Cámbiao se é outro.
  uid UUID;
BEGIN
  SELECT id INTO uid FROM auth.users WHERE lower(email) = lower(v_usuario || '@xogun.app');
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Non existe o usuario %@xogun.app. Créao antes en Authentication -> Users -> Add user.', v_usuario;
  END IF;
  INSERT INTO profiles (id, email, display_name, is_admin)
  VALUES (uid, lower(v_usuario || '@xogun.app'), initcap(v_usuario), true)
  ON CONFLICT (id) DO UPDATE SET is_admin = true;


-- Xogos propios
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 230498
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 298619
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 5, 0 FROM games WHERE bgg_id = 174988
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 400205
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 227018
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 316377
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 154560
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 314088
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 359402
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 256442
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 344958
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 254639
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 360879
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 298705
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 295948
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 359871
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 419279
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 257766
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 341935
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 395375
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 369270
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 383459
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 230802
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 299571
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 6, 0 FROM games WHERE bgg_id = 191925
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 30933
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 362874
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 439547
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 447766
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 6, 0 FROM games WHERE bgg_id = 211534
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 232252
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 211926
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 225526
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 378890
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 240980
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 288424
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 413246
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 322677
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 202831
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 131835
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 133772
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 248376
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 284936
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 214396
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 230914
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 302840
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 50381
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 290367
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 345972
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 8, 0 FROM games WHERE bgg_id = 191710
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 8, 0 FROM games WHERE bgg_id = 16727
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 312490
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 269257
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 97093
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 280203
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 205398
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 233961
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 249763
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 8, 0 FROM games WHERE bgg_id = 1294
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 224037
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 314503
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 158899
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 402024
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 243697
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 306656
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 359348
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 319579
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 284083
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 300753
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 246784
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 298069
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 437581
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 329002
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 326908
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 265381
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 378293
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 169654
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 402206
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 9, 0 FROM games WHERE bgg_id = 39856
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 8, 0 FROM games WHERE bgg_id = 145325
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 8, 0 FROM games WHERE bgg_id = 156189
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 9, 0 FROM games WHERE bgg_id = 92828
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 243698
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 63268
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 172540
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 221544
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 329714
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 357028
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 307963
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 342900
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 299946
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 204817
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 8, 0 FROM games WHERE bgg_id = 172225
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 312667
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 204053
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 8, 0 FROM games WHERE bgg_id = 172242
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 346205
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 300993
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 256381
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 294233
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 334829
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 271601
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 269072
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 281194
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 352418
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 309110
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 65244
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 6, 0 FROM games WHERE bgg_id = 235251
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 296912
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 313093
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 339214
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 318084
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 321539
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 167892
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 5, 0 FROM games WHERE bgg_id = 30539
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 83195
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 12692
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 275044
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 303734
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 270293
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 235252
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 6, 0 FROM games WHERE bgg_id = 237704
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 173018
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 337195
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 8, 0 FROM games WHERE bgg_id = 98778
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 356909
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 366013
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 252892
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 420737
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 320718
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 234105
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 9, 0 FROM games WHERE bgg_id = 154597
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 302520
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 239621
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 339906
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 306482
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 5, 0 FROM games WHERE bgg_id = 62319
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 230667
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 314530
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 8, 0 FROM games WHERE bgg_id = 54043
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 6, 0 FROM games WHERE bgg_id = 295541
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 254640
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 6, 0 FROM games WHERE bgg_id = 545
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 84732
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 244584
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 374595
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 387964
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 204602
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 241692
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 348072
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 277458
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 348450
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 370235
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 192814
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 316412
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 282700
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 257056
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 358690
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 298047
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 303600
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 302670
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 321731
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 303602
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 302669
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 302668
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 303599
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 204498
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 235513
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 244992
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 311715
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 207290
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 342764
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 421020
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 220632
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 280131
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 267945
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 1927
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 3943
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 6866
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 236143
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 257939
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 264284
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 915
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 275215
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 418460
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 231040
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 12942
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 91430
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 270445
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 315071
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 160477
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 322696
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 1515
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 293537
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 299573
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 291962
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 386102
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 114283
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 415128
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 181120
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 1383
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 327062
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 181960
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 69676
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 319031
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 405538
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 281637
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 306882
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 314401
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 387780
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 371922
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 9, 0 FROM games WHERE bgg_id = 237728
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 9, 0 FROM games WHERE bgg_id = 264344
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 301085
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 227224
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 8, 0 FROM games WHERE bgg_id = 41114
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 232666
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 304668
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 37728
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 278824
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 237182
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 22245
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 344427
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 406322
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 8, 0 FROM games WHERE bgg_id = 2381
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 291453
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 256705
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 188834
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 287258
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 285183
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 200847
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 211364
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 265996
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 360692
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 9, 0 FROM games WHERE bgg_id = 1198
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 432062
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 313262
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 255165
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 306142
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 8, 0 FROM games WHERE bgg_id = 230765
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 303553
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 204135
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 241590
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 303733
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 184491
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 191679
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 238090
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 286363
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 299169
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 162886
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 432417
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 359878
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 251658
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 123570
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 415524
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 2653
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 192291
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 406321
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 285712
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 1038
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 308416
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 369084
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 247694
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 335609
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 344258
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 406663
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 295293
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 274533
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 288010
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 342070
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 295192
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 201921
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 244536
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 186375
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 7, 0 FROM games WHERE bgg_id = 261901
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 300905
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 312859
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 6, 0 FROM games WHERE bgg_id = 295540
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 6, 0 FROM games WHERE bgg_id = 299815
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 6, 0 FROM games WHERE bgg_id = 295539
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 6, 0 FROM games WHERE bgg_id = 300848
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 242325
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 352515
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 386728
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', 8, 0 FROM games WHERE bgg_id = 2952
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 61135
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 255907
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 356123
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 257614
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 385529
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 315695
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 361380
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 418871
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 418481
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 241724
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 351540
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 177702
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 262543
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 168680
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 298371
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 266192
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 260334
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 354729
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 227935
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 400366
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 269146
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 371981
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 246759
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 247572
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, personal_rating, times_played)
  SELECT uid, id, 'owned', NULL, 0 FROM games WHERE bgg_id = 424219
  ON CONFLICT (user_id, game_id) DO NOTHING;

-- Lista de desexos
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 447707
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 173346
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 215065
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 429861
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 22545
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 277670
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 338093
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 369395
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 302388
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 393114
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 379300
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 437384
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 332386
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 295947
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 416851
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 195137
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 359895
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 220700
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 178900
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 269595
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 362020
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 454148
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 429863
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 521
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 245476
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 344554
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 381117
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 215311
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 447243
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 97207
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 343847
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 715
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 142379
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 365653
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 424981
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 199792
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 135779
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 192834
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 192701
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 352574
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 420087
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 330881
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 256478
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 368432
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 273065
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 286215
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 291457
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 188
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 330036
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 200853
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 228234
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 366910
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 265402
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 281259
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 28023
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 193042
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 284378
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 183251
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 406231
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 349082
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 320280
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 59959
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 352890
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 118
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 410919
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 235902
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 393175
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 231733
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 192275
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 147949
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 452304
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 429405
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 313807
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 73365
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 198953
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 347865
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 309728
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 295788
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 258779
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 333280
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 402106
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 624
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 332772
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 402679
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 406454
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 194655
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 169786
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 272380
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 92415
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 150145
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 373106
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 338960
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 255984
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 375459
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 391834
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 346773
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 286096
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 375651
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 255668
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 134352
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 425276
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 448419
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 194690
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 237179
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 424975
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 331106
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 353411
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 263097
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 6830
  ON CONFLICT (user_id, game_id) DO NOTHING;
  INSERT INTO user_games (user_id, game_id, status, times_played)
  SELECT uid, id, 'wishlist', 0 FROM games WHERE bgg_id = 249289
  ON CONFLICT (user_id, game_id) DO NOTHING;

END $$;

-- ============================================================
-- Recuperado da base antiga (copia do 18-08-2026):
-- imaxes engadidas a man, valoracións, estado e visibilidade da colección
-- ============================================================
DO $$
DECLARE
  v_usuario TEXT := 'ancho';   -- <- o mesmo usuario de arriba
  uid UUID;
BEGIN
  SELECT id INTO uid FROM auth.users WHERE lower(email) = lower(v_usuario || '@xogun.app');
  IF uid IS NULL THEN RETURN; END IF;

  UPDATE games SET images = '["https://www.ludonauta.es/files/ludico/juegos-mesas/juego-mesa-astra-1468985162.jpg"]'::jsonb WHERE bgg_id = 369270 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSQ_nOKb_MoNywBekJaMqCHbEJC5cX7srgLBZxQtBKoFA&s=10"]'::jsonb WHERE bgg_id = 174988 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSCrm6kyhhm-EbaSmr8EjNG2ThZSjjRmGTu7SefLSRdGQ&s=10"]'::jsonb WHERE bgg_id = 227018 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRoUwCSVVRNw9QdgbGkX8_Z97fpsFYtPxB68hewy7hdwQ&s=10"]'::jsonb WHERE bgg_id = 314088 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTuYvHsRptMoXvzACpFNvD0_4VQ7Z_-2LI9UqDKJb5cPobkuwFukcZi7jY&s=10"]'::jsonb WHERE bgg_id = 359402 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRjwyn0PrINtcfztgL57bKY6UEV9doKXbV33qaiSFj8Ovyk9kmutJ4h3-KU&s=10"]'::jsonb WHERE bgg_id = 256442 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQpsTPW9GYHK0PNeg0mFN8g618r2Y9B-m_uWsQVo-FEIXZc9q4CQrmA4Hat&s=10"]'::jsonb WHERE bgg_id = 360879 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://juegosdelamesaredonda.com/57991-home_default/art-robbery.jpg"]'::jsonb WHERE bgg_id = 341935 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://m.media-amazon.com/images/I/71+IzitUY0L._AC_UF894,1000_QL80_.jpg"]'::jsonb WHERE bgg_id = 298705 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRuBVs2XLvZvyqx51gESR-syjkVsrzoPHZDlv16g56Iqw&s=10"]'::jsonb WHERE bgg_id = 299571 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTo7tPfE41AW4ydJ2ItujrCa2w0ZAREwOvLN7ye282c6w&s"]'::jsonb WHERE bgg_id = 30933 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQV2ghE58rcqQTsidCVo6MkpL4yVmsJd3whnvc-kQuK4A&s=10"]'::jsonb WHERE bgg_id = 295948 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS0MOHkn-LBqs8z4yHtrpO2KNOB3IQE-52m0t2pDFrWuEYxJXyYgClrw-Gg&s=10"]'::jsonb WHERE bgg_id = 383459 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://www.ludonauta.es/files/ludico/juegos-mesas/juego-mesa-bears-vs-babies-2017-444302721.jpg"]'::jsonb WHERE bgg_id = 211534 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQjGRa959OivnGv5cZ-gPlljFdLVzsKSSQ9xtg0Jnj8Dg&s=10"]'::jsonb WHERE bgg_id = 240980 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR8roPAr5cHDK0eUymCOWtVm_o-JlHbG47TB6zlTe2oOg&s"]'::jsonb WHERE bgg_id = 191710 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSz0shKwWn-PinTv6DildKenIV3pulNTafE2h6cEJIOSQ&s=10"]'::jsonb WHERE bgg_id = 419279 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRccF1KU5766GbzRHF657DxGAR3Pn8nQVnTmZv9M_6FnA&s=10"]'::jsonb WHERE bgg_id = 395375 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT2ilJYede0s2r_9eroE0PsjuBQqYwmY7rJUD2lH_roG8NTihNwkT75jrw&s=10"]'::jsonb WHERE bgg_id = 211926 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQbLlY2PgjC2rzYMIGm5V5OorhrI5Z2hXajn9ZnTbZ_0ykNjud18v3TL--6&s=10"]'::jsonb WHERE bgg_id = 322677 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ7ECTvxCoWgr-O7NBOswQyjY6eSLYxOZWIXcrU-TiuGfolO8LiPfOqJypn&s=10"]'::jsonb WHERE bgg_id = 133772 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://cf.geekdo-images.com/OlgSeO2iljQeps0MhQ5g8g__itemrep/img/LHAILzYgG5lueOkq_JFRVQSiKwI=/fit-in/246x300/filters:strip_icc()/pic6096335.png"]'::jsonb WHERE bgg_id = 248376 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://www.ludonauta.es/files/ludico/juegos-mesas/juego-mesa-criaturas-de-serie-b-2017-2108228377.jpg"]'::jsonb WHERE bgg_id = 214396 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQUL9K7h3zNw6idjFBCBI8dQD2C8SnFkY3M6o3ESDEY54Uvu7Kw0LHXwA2a&s=10"]'::jsonb WHERE bgg_id = 302840 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSxpPRw8oxKOZ6JKcZ-lQSLvgxjNnLmDhW1w0-XqzSoLnVc3deQfRKRt8Y&s=10"]'::jsonb WHERE bgg_id = 50381 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSzqhgv-hVeRerpV9TZlRVEz_sD1nbs7T-AUZyHQan1mD-zjUIuT9YIqZOT&s=10"]'::jsonb WHERE bgg_id = 345972 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTe1yp5elynGbQ9W-CM1x3MtHUrjvpoCXGyDDUUpvZEHQ&s=10"]'::jsonb WHERE bgg_id = 416851 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://muevecubos.com/pic/16/pic_434070.jpg"]'::jsonb WHERE bgg_id = 447707 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR_fxoGjzBPBWb90dIcbIR71GJDyJR7S5T6hzg3yoN5GPIMpTsKDGQOYt71&s=10"]'::jsonb WHERE bgg_id = 215065 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTQKTL35vZ-RxHS7rE1iMTGT44OGMhjYKsWh7RtJzkMnQ&s=10"]'::jsonb WHERE bgg_id = 277670 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://cf.geekdo-images.com/EDJ1Xynm6XjAKeG-q2B85A__opengraph/img/PwgxkiyCRUyMEoWWJdtk71fC3OM=/0x190:1654x1058/fit-in/1200x630/filters:strip_icc()/pic7600216.jpg"]'::jsonb WHERE bgg_id = 338093 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://cdn.anyfinder.eu/assets/QiqacaPGtwk5s2VtjNdC8tdwxcNrcSDj4zTRH06wClEAwiPnwCfft0ECOpRVlMxo"]'::jsonb WHERE bgg_id = 302388 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR6GpHk1V2Cw8rtg3BiZ3pyb8HXYnWmLRvuwjr8idpj3tj1Pn_IjSjK-48&s=10"]'::jsonb WHERE bgg_id = 379300 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRUQ9rwbx3VZ57l42bVvpxw91uNhMkNVBvKmfyadab6tg&s=10"]'::jsonb WHERE bgg_id = 257766 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTM3ZhQRxVa84YDhdndV_NC9C9-sM_TVFvispNlHwUr8A&s=10"]'::jsonb WHERE bgg_id = 300993 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT5Z7soM7UoPWL1lWNj3h3G_YOZ_PcyVE-mkDSGvCQ5zQ&s=10"]'::jsonb WHERE bgg_id = 235513 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRNH1B6NeJt19aPBgl7pXqJeU1NI9dlo3CE9WkNnM0r6Q&s=10"]'::jsonb WHERE bgg_id = 298619 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTCwtCyd7fibH-RQLZOySWJgHy5kTr7N75i2AphPLInoQ&s=10"]'::jsonb WHERE bgg_id = 400205 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://www.ludonauta.es/files/ludico/juegos-mesas/juego-mesa-7-wonders-2020-1912488892.jpg"]'::jsonb WHERE bgg_id = 316377 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQQRmYRMfce4fYXgNFrutkkesMssErcgl-62ejkxDCR-Q&s=10"]'::jsonb WHERE bgg_id = 321539 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR8Dhhs8CeWi0n8GL-Om23uTCDtaY_CHOCTQHRqxjRT2w&s=10"]'::jsonb WHERE bgg_id = 429861 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcShZc7FiU-sh6GZdNwTe5Hoi9BgEaIemntP-ZO5cvJb4Q&s=10"]'::jsonb WHERE bgg_id = 154560 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTLPPW5-KQ1sCbGHG2ODqfx9IQTPCgAATSkFfXEzRvPcg&s=10"]'::jsonb WHERE bgg_id = 254639 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://buttonshygames.com/cdn/shop/products/ScreenShot2020-11-27at7.40.37AM.png?v=1606480869"]'::jsonb WHERE bgg_id = 322696 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://www.ludonauta.es/files/ludico/juegos-mesas/juego-mesa-arcs-2024-1940027528.jpg"]'::jsonb WHERE bgg_id = 359871 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSvu5eo_VQoNWXyaw9n3JwfuYC3JNio7L1XU5PWm9cDaUuRJpaAIPbV4gM&s=10"]'::jsonb WHERE bgg_id = 230802 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSSglLm0kWfI1IDmIUMzSCi_aSgmMYvjaonGoykCyk4uw&s=10"]'::jsonb WHERE bgg_id = 191925 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://zacatrus.es/media/catalog/product/cache/207e23213cf636ccdef205098cf3c8a3/b/a/barbecubes-juego.jpg"]'::jsonb WHERE bgg_id = 393114 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSJ4txOSBuXjVyPb1GyKOEJSZnsakNMtfoAnn9umodAvJPhVSEEmwlQWuUq&s=10"]'::jsonb WHERE bgg_id = 205398 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://vendimageuploadcdn.global.ssl.fastly.net/350,fit,q90/vend-images/product/original/3/f/3fb37028cd8ee4f7dc0e26dbaa66679110601a2e.jpg"]'::jsonb WHERE bgg_id = 97093 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRA2meqfeRcpQmw9B8JWusj9BYeiMEUq8ZyN20_wZkdiQ&s=10"]'::jsonb WHERE bgg_id = 362874 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTBq9ycgxxDKFgiPf2U8QF0v5F7dKQI4rydxiGsdt49dw&s=10"]'::jsonb WHERE bgg_id = 225526 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS0SyBrzPI1zN_clq1Bw89cuKTzCA3dkfT5-9aq9Cu0ocLhs7blxgr2KWLc&s=10"]'::jsonb WHERE bgg_id = 288424 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT4YDb-MOIqQwDz87rUev7lcOtsV_3yF82tEI5ISKL5hyTSkzw8jy8Mo41B&s=10"]'::jsonb WHERE bgg_id = 295947 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://cf.geekdo-images.com/HCd0D6d_zJTFlJP8EKDQNg__itemrep@2x/img/DHVPUPFnLWjUWrDbUFPCtqOB1wY=/fit-in/492x600/filters:strip_icc()/pic6348774.png"]'::jsonb WHERE bgg_id = 344958 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSEjj5jlwtN1T9pOgonG1PMn6PY5sxoxbtqeZg16fTJIof_byJgtfJfyZk&s=10"]'::jsonb WHERE bgg_id = 173346 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcShqY2fEVQoDKbIADzgsTJ3d1HAtdjJM46EAJc1wMkhiQ&s=10"]'::jsonb WHERE bgg_id = 135779 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQjoddPPswcigD65tRNwXS2wf4FGpO6ASafRdLDWtg0dQ&s=10"]'::jsonb WHERE bgg_id = 22545 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTwc_jyEWLYcHJh5-rXJad3PKZgJuQfwKwT7lpc8kPZLg&s=10"]'::jsonb WHERE bgg_id = 369395 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://cf.geekdo-images.com/7GYgmctK0pCKlSFj7C_07g__itemrep/img/SNGzWSxdJdnym5lbNgDlBG2KzaE=/fit-in/246x300/filters:strip_icc()/pic3939938.jpg"]'::jsonb WHERE bgg_id = 232252 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQt-WCkCzRsZIYx4gEZZpQ1WcoGSq3mDIY-08xhMblXVF5ZBfmtEeDY6Tpn&s=10"]'::jsonb WHERE bgg_id = 437384 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSJEbEX7OPWiTa8ykphGDDF23igHTFd1VfF87_umr0JSw&s"]'::jsonb WHERE bgg_id = 413246 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://www.thegamesteward.com/cdn/shop/products/boss-monster-the-dungeon-building-card-game-kickstarter-special-kickstarter-board-game-brotherwise-games-34726756090008.jpg?v=1634369988&width=996"]'::jsonb WHERE bgg_id = 131835 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://cf.geekdo-images.com/dZpf-LzH_minmaAdBl6EfA__itemrep/img/X03jTo-btiUM2NghWWHeOefMLNw=/fit-in/246x300/filters:strip_icc()/pic3075947.jpg"]'::jsonb WHERE bgg_id = 202831 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTtxgCisJwMcqec3y3RKuPOKnUObyHJql_RaOqBPi9UgQ&s=10"]'::jsonb WHERE bgg_id = 332386 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTY9zg9j070Nq1cE71bqT6tbJiT6dWjmBnK1KcT_Gio8jE3XAw-z25DsRkG&s=10"]'::jsonb WHERE bgg_id = 284936 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://cf.geekdo-images.com/RuVaR99haabPBv8xQP-K7g__opengraph/img/v94YBFlfRlPSXYdJdJbJXaAPUm8=/0x0:1900x998/fit-in/1200x630/filters:strip_icc()/pic6882456.png"]'::jsonb WHERE bgg_id = 230914 AND (images IS NULL OR images = '[]'::jsonb);
  UPDATE games SET images = '["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRWCNgTl6evcvNdaR4O39oltr75EAiUb2hAUCXMfNiiYQ&s=10"]'::jsonb WHERE bgg_id = 290367 AND (images IS NULL OR images = '[]'::jsonb);

  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 230498);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 298619);
  UPDATE user_games SET status = 'owned', personal_rating = 5, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 174988);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 400205);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 316377);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 154560);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 314088);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 359402);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 256442);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 344958);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 254639);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 360879);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 298705);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 295948);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 359871);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 419279);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 257766);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 341935);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 395375);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 369270);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 383459);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 230802);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 299571);
  UPDATE user_games SET status = 'owned', personal_rating = 6, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 191925);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 30933);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 362874);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 439547);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 447766);
  UPDATE user_games SET status = 'owned', personal_rating = 6, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 211534);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 232252);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 211926);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 225526);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 378890);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 240980);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 288424);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 413246);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 322677);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 202831);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 131835);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 133772);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 248376);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 284936);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 214396);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 230914);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 302840);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 50381);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 290367);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 345972);
  UPDATE user_games SET status = 'owned', personal_rating = 8, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 191710);
  UPDATE user_games SET status = 'owned', personal_rating = 8, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 16727);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 312490);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 269257);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 97093);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 280203);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 205398);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 233961);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 249763);
  UPDATE user_games SET status = 'owned', personal_rating = 8, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 1294);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 224037);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 314503);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 158899);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 402024);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 243697);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 306656);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 359348);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 319579);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 284083);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 300753);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 246784);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 298069);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 437581);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 329002);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 326908);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 265381);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 378293);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 169654);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 402206);
  UPDATE user_games SET status = 'owned', personal_rating = 9, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 39856);
  UPDATE user_games SET status = 'owned', personal_rating = 8, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 145325);
  UPDATE user_games SET status = 'owned', personal_rating = 8, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 156189);
  UPDATE user_games SET status = 'owned', personal_rating = 9, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 92828);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 243698);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 63268);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 172540);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 221544);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 329714);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 357028);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 307963);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 342900);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 299946);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 204817);
  UPDATE user_games SET status = 'owned', personal_rating = 8, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 172225);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 312667);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 204053);
  UPDATE user_games SET status = 'owned', personal_rating = 8, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 172242);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 346205);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 300993);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 256381);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 294233);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 334829);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 271601);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 269072);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 281194);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 352418);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 309110);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 65244);
  UPDATE user_games SET status = 'owned', personal_rating = 6, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 235251);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 296912);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 313093);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 339214);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 318084);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 321539);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 167892);
  UPDATE user_games SET status = 'owned', personal_rating = 5, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 30539);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 83195);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 12692);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 275044);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 303734);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 270293);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 235252);
  UPDATE user_games SET status = 'owned', personal_rating = 6, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 237704);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 173018);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 337195);
  UPDATE user_games SET status = 'owned', personal_rating = 8, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 98778);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 356909);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 366013);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 252892);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 420737);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 320718);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 234105);
  UPDATE user_games SET status = 'owned', personal_rating = 9, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 154597);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 302520);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 239621);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 339906);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 306482);
  UPDATE user_games SET status = 'owned', personal_rating = 5, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 62319);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 230667);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 314530);
  UPDATE user_games SET status = 'owned', personal_rating = 8, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 54043);
  UPDATE user_games SET status = 'owned', personal_rating = 6, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 295541);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 254640);
  UPDATE user_games SET status = 'owned', personal_rating = 6, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 545);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 84732);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 244584);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 374595);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 387964);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 204602);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 241692);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 348072);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 277458);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 348450);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 370235);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 192814);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 316412);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 282700);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 257056);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 358690);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 298047);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 303600);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 302670);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 321731);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 303602);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 302669);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 302668);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 303599);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 204498);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 235513);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 244992);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 311715);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 207290);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 342764);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 421020);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 220632);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 280131);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 267945);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 1927);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 3943);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 6866);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 236143);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 257939);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 264284);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 915);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 275215);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 418460);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 231040);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 12942);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 91430);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 270445);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 315071);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 160477);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 322696);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 1515);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 293537);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 299573);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 291962);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 386102);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 114283);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 415128);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 181120);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 1383);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 327062);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 181960);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 69676);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 319031);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 405538);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 281637);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 306882);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 314401);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 387780);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 371922);
  UPDATE user_games SET status = 'owned', personal_rating = 9, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 237728);
  UPDATE user_games SET status = 'owned', personal_rating = 9, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 264344);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 301085);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 227224);
  UPDATE user_games SET status = 'owned', personal_rating = 8, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 41114);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 232666);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 304668);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 37728);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 278824);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 237182);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 22245);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 344427);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 406322);
  UPDATE user_games SET status = 'owned', personal_rating = 8, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 2381);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 291453);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 256705);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 188834);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 287258);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 285183);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 200847);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 211364);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 265996);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 360692);
  UPDATE user_games SET status = 'owned', personal_rating = 9, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 1198);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 432062);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 313262);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 255165);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 306142);
  UPDATE user_games SET status = 'owned', personal_rating = 8, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 230765);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 303553);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 204135);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 241590);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 303733);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 184491);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 191679);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 238090);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 286363);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 299169);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 162886);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 432417);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 359878);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 251658);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 123570);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 415524);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 2653);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 192291);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 406321);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 285712);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 1038);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 308416);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 369084);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 247694);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 335609);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 344258);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 406663);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 295293);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 274533);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 288010);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 342070);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 295192);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 201921);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 244536);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 186375);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 261901);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 300905);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 312859);
  UPDATE user_games SET status = 'owned', personal_rating = 6, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 295540);
  UPDATE user_games SET status = 'owned', personal_rating = 6, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 299815);
  UPDATE user_games SET status = 'owned', personal_rating = 6, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 295539);
  UPDATE user_games SET status = 'owned', personal_rating = 6, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 300848);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 242325);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 352515);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 386728);
  UPDATE user_games SET status = 'owned', personal_rating = 8, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 2952);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 61135);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 255907);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 356123);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 257614);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 385529);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 315695);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 361380);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 418871);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 418481);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 241724);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 351540);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 177702);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 262543);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 168680);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 298371);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 266192);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 260334);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 354729);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 227935);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 400366);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 269146);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 371981);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 246759);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 247572);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 424219);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 447707);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 173346);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 215065);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 22545);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 277670);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 338093);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 369395);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 302388);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 393114);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 379300);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 437384);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 332386);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 295947);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 416851);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 195137);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 359895);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 220700);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 178900);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 269595);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 362020);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 454148);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 429863);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 521);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 245476);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 344554);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 381117);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 215311);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 447243);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 97207);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 343847);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 715);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 142379);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 365653);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 424981);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 199792);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 135779);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 192834);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 192701);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 352574);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 420087);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 330881);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 256478);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 368432);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 273065);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 286215);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 291457);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 188);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 330036);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 200853);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 228234);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 366910);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 265402);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 281259);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 28023);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 193042);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 284378);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 183251);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 406231);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 349082);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 320280);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 59959);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 352890);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 118);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 410919);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 235902);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 393175);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 231733);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 192275);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 147949);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 452304);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 429405);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 313807);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 73365);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 198953);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 347865);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 309728);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 295788);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 258779);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 333280);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 402106);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 624);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 332772);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 402679);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 406454);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 194655);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 169786);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 272380);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 92415);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 150145);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 373106);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 338960);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 255984);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 375459);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 391834);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 346773);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 286096);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 375651);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 255668);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 134352);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 425276);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 448419);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 194690);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 237179);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 424975);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 331106);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 353411);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 263097);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 6830);
  UPDATE user_games SET status = 'wishlist', personal_rating = NULL, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 249289);
  UPDATE user_games SET status = 'owned', personal_rating = 7, visibility = 'friends' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 227018);
  UPDATE user_games SET status = 'owned', personal_rating = NULL, visibility = 'public' WHERE user_id = uid AND game_id = (SELECT id FROM games WHERE bgg_id = 429861);

  UPDATE profiles SET collection_visibility = 'public', avatar_id = 1 WHERE id = uid AND EXISTS (SELECT 1 FROM avatars WHERE id = 1);
END $$;


SELECT 'Feito! Xōgun listo en cousas' AS resultado,
  (SELECT count(*) FROM games) AS xogos,
  (SELECT count(*) FROM user_games) AS na_tua_coleccion,
  (SELECT count(*) FROM games WHERE images <> '[]'::jsonb) AS con_imaxe;
