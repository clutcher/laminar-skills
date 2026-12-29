# security-review-of-cosmetics-shop-accounts

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Security review: customer accounts of the cosmetics shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-16 | `document:/` | |
| `document:/scope-and-system` | Scope and system | 18-20 | `document:/` | |
| `document:/architecture-and-data-flows` | Architecture and data flows | 22-37 | `document:/` | |
| `document:/key-request-flows` | Key request flows | 39-43 | `document:/` | |
| `document:/findings` | Findings | 45 | `document:/` | |
| `document:/findings/authentication` | Authentication | 47-53 | `document:/findings` | |
| `document:/findings/authorization` | Authorization | 55-59 | `document:/findings` | |
| `document:/remediation-plan` | Remediation plan | 61-66 | `document:/` | |
| `document:/open-questions` | Open questions | 68-70 | `document:/` | |
| `design:/account-service` | Account service | 26 | `document:/architecture-and-data-flows` | |
| `design:/login-rate-limiter` | Login rate limiter | 27 | `document:/architecture-and-data-flows` | |
| `design:/read-only-support-role` | Read-only support role | 28 | `document:/architecture-and-data-flows` | |
| `design:/customer-database` | Customer database | 29 | `document:/architecture-and-data-flows` | |
| `design:/reset-email-button-colour` | Reset email button colour | 30 | `document:/architecture-and-data-flows` | |
| `design:/browser` | Browser | 34 | | |
| `design:/support-tool` | Support tool | 35 | | |
| `design:/password-reset-check` | Password reset check | 42 | `document:/key-request-flows` | |
| `design:/password-hashing` | Password hashing | 51 | `document:/findings/authentication` | |
| `design:/rate-limit-on-sign-in` | Rate limit on sign-in | 52 | `document:/findings/authentication` | |
| `design:/reset-token-lifetime` | Reset token lifetime | 53 | `document:/findings/authentication` | |
| `design:/support-access` | Support access | 59 | `document:/findings/authorization` | |
| `design:/rotate-api-keys` | Rotate API keys | 65 | `document:/remediation-plan` | |
| `design:/encrypt-saved-addresses` | Encrypt saved addresses | 66 | `document:/remediation-plan` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| depends | `design:/browser` | `design:/account-service` | 34 | Browser --> Account[Account service] |
| depends | `design:/support-tool` | `design:/account-service` | 35 | Support[Support tool] --> Account |
| depends | `design:/account-service` | `design:/customer-database` | 36 | Account --> DB[(Customer database)] |
| writes | `design:/encrypt-saved-addresses` | `design:/customer-database` | 66 | encrypts the address columns of the customer database with a key from the key service |
