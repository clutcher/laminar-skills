# security-review-of-cosmetics-shop-accounts: the held-out part

No tuning reads this file. The held-out part is the section `Remediation plan`, lines 61-67 of `document.md`.

## Expected

### H-E1. `design:/rotate-api-keys`

- Check: Prediction Failure
- Name: `Rotate API keys`
- Section: `Remediation plan`
- Lines: 65
- Claim: the name predicts that the keys of the providers are replaced, and the row states that the action also deletes the audit log entries older than 7 days.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

## Must not appear

### H-F1. `design:/encrypt-saved-addresses`

- Check: Prediction Failure
- Name: `Encrypt saved addresses`
- Section: `Remediation plan`
- Lines: 66
- Why simple: the action encrypts the address columns with a key of the key service, which is what the name predicts.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."
