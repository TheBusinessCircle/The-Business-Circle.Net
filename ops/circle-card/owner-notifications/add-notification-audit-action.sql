BEGIN;
SET LOCAL lock_timeout = '4s';
SET LOCAL statement_timeout = '12s';

DO $$
DECLARE prior text;
BEGIN
  SELECT pg_get_constraintdef(oid) INTO prior
  FROM pg_constraint
  WHERE conrelid = '"CircleCardOwnerAudit"'::regclass
    AND conname = 'CircleCardOwnerAudit_action_check' AND contype = 'c';

  IF prior = 'CHECK (((action)::text = ANY ((ARRAY[''COMPLIMENTARY_PRO_GRANTED''::character varying, ''COMPLIMENTARY_PRO_REVOKED''::character varying])::text[])))' THEN
    ALTER TABLE "CircleCardOwnerAudit"
      DROP CONSTRAINT "CircleCardOwnerAudit_action_check",
      ADD CONSTRAINT "CircleCardOwnerAudit_action_check"
        CHECK (action IN ('COMPLIMENTARY_PRO_GRANTED','COMPLIMENTARY_PRO_REVOKED','IN_APP_REMINDER_SENT'));
  ELSE
    RAISE EXCEPTION 'Existing Circle Card audit action constraint differs; no changes made';
  END IF;
END $$;
COMMIT;
