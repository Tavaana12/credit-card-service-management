-- Approval metadata for pending customer transactions.
-- Apply after database/schema.sql and migration 002.
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'transactions_approval_metadata_check') THEN
    ALTER TABLE transactions
      ADD CONSTRAINT transactions_approval_metadata_check
      CHECK (
        (status = 'posted' AND approved_by IS NOT NULL AND approved_at IS NOT NULL)
        OR (status <> 'posted' AND approved_by IS NULL AND approved_at IS NULL)
      ) NOT VALID;
  END IF;
END $$;

-- Existing posted rows, if any, must be reviewed and backfilled by an administrator
-- before validating this constraint. New approvals always write both fields atomically.
