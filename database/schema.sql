-- Initial schema for Credit Card Service Management
-- Accounting posting rules remain intentionally inactive pending owner approval.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO roles (code, title) VALUES
  ('super_admin', 'مدیر کل'), ('operator', 'اپراتور'), ('viewer', 'فقط مشاهده')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role_id UUID NOT NULL REFERENCES roles(id),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE recovery_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX recovery_codes_user_unused_idx ON recovery_codes (user_id, code_hash) WHERE used_at IS NULL;

CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  phone TEXT,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX customers_full_name_idx ON customers (full_name);
CREATE INDEX customers_phone_idx ON customers (phone);
CREATE TABLE customer_external_ids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id),
  provider_code TEXT NOT NULL CHECK (provider_code IN ('afghan_pay', 'active', 'zood_pay', 'other')),
  external_id TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (provider_code, external_id)
);
CREATE TABLE counterparties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'company',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO counterparties (code, name, category) VALUES
  ('zood_pay', 'شرکت زود پی', 'company'),
  ('shahi', 'شرکت شاهی', 'company'),
  ('afghan_pay', 'شرکت افغان پی', 'company'),
  ('abdul_mudir_badakhshan', 'عبدالمدیر بدخشان', 'counterparty'),
  ('naqdeena', 'شرکت نقدینه', 'company')
ON CONFLICT (code) DO NOTHING;
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('outgoing', 'incoming')),
  customer_id UUID NOT NULL REFERENCES customers(id),
  counterparty_id UUID REFERENCES counterparties(id),
  amount NUMERIC(20, 4) NOT NULL CHECK (amount > 0),
  currency_code TEXT NOT NULL DEFAULT 'AFN',
  transaction_date DATE NOT NULL,
  external_reference TEXT,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'posted', 'voided')),
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX transactions_date_idx ON transactions (transaction_date);
CREATE INDEX transactions_customer_date_idx ON transactions (customer_id, transaction_date);
CREATE INDEX transactions_type_date_idx ON transactions (transaction_type, transaction_date);
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  before_data JSONB,
  after_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_created_at_idx ON audit_logs (created_at);
CREATE TABLE ledger_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN ('asset', 'liability', 'equity', 'income', 'expense')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL REFERENCES transactions(id),
  account_id UUID NOT NULL REFERENCES ledger_accounts(id),
  debit NUMERIC(20, 4) NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit NUMERIC(20, 4) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  currency_code TEXT NOT NULL DEFAULT 'AFN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0))
);
CREATE INDEX ledger_entries_transaction_idx ON ledger_entries (transaction_id);
CREATE INDEX ledger_entries_account_idx ON ledger_entries (account_id);
