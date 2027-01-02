# Accounting rules and safe implementation boundary

## Confirmed
- **Approved customer balance rule (2027-01-02):** opening balance + posted outgoing − posted incoming. Example: 1,000 + 500 − 200 = 1,300 AFN.
- Draft and voided transactions do not affect customer balances; only posted transactions are included.
- New transactions are created as `draft` and require `super_admin` approval through `POST /transactions/drafts/:id/approve` before they affect customer balances.
- Approval changes `draft` to `posted` in a database transaction, records `approved_by` and `approved_at`, and writes an audit log. A transaction that is already processed cannot be approved again.
- Operators may create drafts; only administrators may approve them.
- Customer balances are derived from the `customer_balances` database view and are not manually overwritten.
- Do not blindly add or subtract an outgoing amount from a customer balance.
- Use a journal ledger with debit and credit columns. Posted entries are immutable; corrections are reversals.
- Workbook summary contains system balance, receivables balance, provider balances, cash and capital.
- Workbook includes daily outgoing/incoming totals and provider settlement sheets for Zood Pay, Shahi, Abdul-Mudir Badakhshan and Afghan Pay.

## Not yet confirmed
The double-entry debit/credit mapping for outgoing and incoming operations, whether the workbook's Sheet4 is the official incoming sheet, fees, settlement timing, and sign conventions for each system/provider summary balance remain unconfirmed. The approved customer-balance formula does not by itself authorize ledger posting. Do not enable production ledger posting until these are approved against real business examples.

## Customer account statement
- `GET /customers/:id/statement` returns the customer opening balance and chronological posted transactions.
- Each row includes the prior balance and resulting balance. Outgoing increases the receivable; incoming decreases it.
- Draft and voided rows are excluded. Ties on transaction date are ordered by creation timestamp and transaction ID for deterministic results.

## Balance calculation
For customer receivables, calculate opening balance + posted outgoing − posted incoming. Keep opening balance unchanged when new activity is posted. For the general ledger, keep debit and credit totals separately and derive the displayed side from their difference.

## Workbook migration
Do not commit customer names, phone numbers, provider IDs, or transaction amounts from the supplied workbook to GitHub. Import must be a local, authenticated operation with a preview, duplicate checks, and a rollback plan.


## Financial reports
- `GET /reports/summary?from=YYYY-MM-DD&to=YYYY-MM-DD` returns daily outgoing and incoming totals and period totals from `posted` transactions only.
- The customer balance total is the sum of current balances for active customers from `customer_balances`. It is a current snapshot, not a balance restricted to the selected date range.
- The dashboard loads the current local day by default. Selecting a report date range updates the period totals shown on the dashboard.
- The report export is UTF-8 CSV with a BOM, which opens in Excel. It is not a native XLSX workbook.
- Cashbox and provider settlement balances are intentionally not reported until their accounting definitions and settlement rules are approved.
