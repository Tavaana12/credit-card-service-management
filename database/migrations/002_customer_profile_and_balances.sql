-- Customer profile and opening-balance support.
-- Apply after database/schema.sql. Existing records keep a zero opening balance.
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS opening_balance NUMERIC(20,4) NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'customers_opening_balance_nonnegative'
      AND conrelid = 'customers'::regclass
  ) THEN
    ALTER TABLE customers
      ADD CONSTRAINT customers_opening_balance_nonnegative CHECK (opening_balance >= 0);
  END IF;
END $$;

CREATE OR REPLACE VIEW customer_balances AS
SELECT
  c.id AS customer_id,
  c.opening_balance,
  COALESCE(SUM(CASE WHEN t.status = 'posted' AND t.transaction_type = 'outgoing' THEN t.amount ELSE 0 END), 0) AS total_outgoing,
  COALESCE(SUM(CASE WHEN t.status = 'posted' AND t.transaction_type = 'incoming' THEN t.amount ELSE 0 END), 0) AS total_incoming,
  c.opening_balance
    + COALESCE(SUM(CASE WHEN t.status = 'posted' AND t.transaction_type = 'outgoing' THEN t.amount ELSE 0 END), 0)
    - COALESCE(SUM(CASE WHEN t.status = 'posted' AND t.transaction_type = 'incoming' THEN t.amount ELSE 0 END), 0)
    AS current_balance
FROM customers c
LEFT JOIN transactions t ON t.customer_id = c.id
GROUP BY c.id, c.opening_balance;

COMMENT ON VIEW customer_balances IS
  'Customer receivable = opening balance + posted outgoing - posted incoming. Draft and voided transactions do not affect balance.';
