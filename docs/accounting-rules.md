# Accounting rules and safe implementation boundary

## Confirmed
- Customer balances depend on their opening/prior balance and the direction of subsequent activity.
- Do not blindly add or subtract an outgoing amount from a customer balance.
- Use a journal ledger with debit and credit columns. Posted entries are immutable; corrections are reversals.
- Workbook summary contains system balance, receivables balance, provider balances, cash and capital.
- Workbook includes daily outgoing/incoming totals and provider settlement sheets for Zood Pay, Shahi, Abdul-Mudir Badakhshan and Afghan Pay.

## Not yet confirmed
The precise debit/credit mapping for outgoing and incoming operations, whether the workbook's Sheet4 is the official incoming sheet, fees, settlement timing, and sign conventions for each summary balance remain unconfirmed. Do not enable production posting until these are approved against real business examples.

## Balance calculation
For an account with opening side and amount, calculate net position from posted journal lines only. Keep debit and credit totals separately; derive the displayed side from their difference. Never overwrite the opening balance when new activity is posted.

## Workbook migration
Do not commit customer names, phone numbers, provider IDs, or transaction amounts from the supplied workbook to GitHub. Import must be a local, authenticated operation with a preview, duplicate checks, and a rollback plan.
