-- PostgreSQL starter schema. Amounts are stored as integer minor units (AFN whole units).
-- Posted journal entries are immutable; corrections use reversal entries.
CREATE TABLE IF NOT EXISTS app_users (
  id BIGSERIAL PRIMARY KEY, username VARCHAR(80) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL, role VARCHAR(30) NOT NULL DEFAULT 'operator',
  is_active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS customers (
  id BIGSERIAL PRIMARY KEY, code VARCHAR(40) UNIQUE NOT NULL,
  full_name VARCHAR(180) NOT NULL, phone VARCHAR(40),
  opening_balance BIGINT NOT NULL DEFAULT 0,
  opening_balance_side VARCHAR(10) NOT NULL DEFAULT 'debit' CHECK (opening_balance_side IN ('debit','credit')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE, notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS customer_external_ids (
  id BIGSERIAL PRIMARY KEY, customer_id BIGINT NOT NULL REFERENCES customers(id),
  provider VARCHAR(30) NOT NULL CHECK (provider IN ('afghan_pay','active','zood_pay')),
  external_id VARCHAR(100) NOT NULL, UNIQUE(provider, external_id)
);
CREATE TABLE IF NOT EXISTS service_companies (
  id BIGSERIAL PRIMARY KEY, code VARCHAR(40) UNIQUE NOT NULL, name VARCHAR(160) NOT NULL,
  opening_balance BIGINT NOT NULL DEFAULT 0, opening_balance_side VARCHAR(10) NOT NULL DEFAULT 'debit'
    CHECK (opening_balance_side IN ('debit','credit')), is_active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS cash_accounts (
  id BIGSERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL UNIQUE, opening_balance BIGINT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS journal_entries (
  id BIGSERIAL PRIMARY KEY, entry_no VARCHAR(50) UNIQUE NOT NULL,
  entry_date DATE NOT NULL, description TEXT NOT NULL,
  status VARCHAR(12) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','posted','reversed')),
  created_by BIGINT REFERENCES app_users(id), posted_at TIMESTAMPTZ,
  reverses_entry_id BIGINT UNIQUE REFERENCES journal_entries(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS journal_lines (
  id BIGSERIAL PRIMARY KEY, entry_id BIGINT NOT NULL REFERENCES journal_entries(id),
  account_type VARCHAR(20) NOT NULL CHECK (account_type IN ('customer','company','cash','capital','system')),
  account_id BIGINT NOT NULL, debit BIGINT NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit BIGINT NOT NULL DEFAULT 0 CHECK (credit >= 0),
  CHECK ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0))
);
CREATE INDEX IF NOT EXISTS idx_journal_entries_date ON journal_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_journal_lines_account ON journal_lines(account_type, account_id);
CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY, user_id BIGINT REFERENCES app_users(id),
  action VARCHAR(80) NOT NULL, entity_type VARCHAR(50) NOT NULL, entity_id BIGINT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Posting service must enforce: sum(debit) = sum(credit), at least two lines,
-- and all posted lines immutable. Account-side mappings await business-owner confirmation.
