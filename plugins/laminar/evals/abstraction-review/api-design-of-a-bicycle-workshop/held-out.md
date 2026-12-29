# api-design-of-a-bicycle-workshop

- Template: `api-design`
- Document: `document.md`
- Held-out part: the section `Contract testing and sandbox`, lines 195-223 of `document.md`. No tuning reads this file or these lines of the document.

## Expected

### H-E1. `design:/get-sandbox-v1-runs-number`

- Check: Unnamed Part Failure
- Name: `GET /sandbox/v1/runs/{number}`
- Section: `Contract testing and sandbox`
- Lines: 199-209
- Claim: the number, the start, the end and the count of the failed checks are each a part of the result of a test run. The server, the port and the sender are together the setup by which the sandbox sends mail, and the body has no name for it.
- Details: `design:/get-sandbox-v1-runs-number/mailserver`, `design:/get-sandbox-v1-runs-number/mailport`, `design:/get-sandbox-v1-runs-number/mailsender`
- Missing part: the mail settings of the sandbox
- Book: "The name predicts the parts, but the details belong to a part it never names"
- Maintainer: not confirmed yet

## Must not appear

### H-F1. `design:/get-sandbox-v1-customers-id`

- Check: Unnamed Part Failure
- Name: `GET /sandbox/v1/customers/{id}`
- Section: `Contract testing and sandbox`
- Lines: 213-220
- Why simple: the id, the name, the email address and the phone number each say something of the customer itself, and the answer is a customer.
- Book: "everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts"
- Maintainer: not confirmed yet
