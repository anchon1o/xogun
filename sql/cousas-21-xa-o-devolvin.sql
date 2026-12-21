-- Xōgun en cousas · Parte 21: «Xa o devolvín» (Plan 21.2)
-- Quen ten un xogo prestado (petición aceptada) avisa de que xa o devolveu; o dono confírmao
-- cun toque (o xogo volve á súa colección e a petición pasa a 'returned') ou di «Aínda non o teño».
-- Quen pediu non pode actualizar unha petición aceptada pola RLS, así que avisa coa función
-- claim_loan_return (SECURITY DEFINER, só cambia return_claimed_at da súa propia petición).
-- Pódese repetir sen problema.
SET search_path TO xogun, extensions;

ALTER TABLE loan_requests ADD COLUMN IF NOT EXISTS return_claimed_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION xogun.claim_loan_return(p_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = xogun, extensions, public
AS $$
BEGIN
  UPDATE xogun.loan_requests SET return_claimed_at = NOW()
   WHERE id = p_id AND requester_id = auth.uid() AND status = 'accepted';
  RETURN FOUND;
END $$;

GRANT EXECUTE ON FUNCTION xogun.claim_loan_return(UUID) TO authenticated;

SELECT 'Parte 21 feita' AS resultado;
