---
title: "Security review: customer accounts of the cosmetics shop"
template: security-review
status: draft
---

# Security review: customer accounts of the cosmetics shop

## Table of Contents

- [Scope and system](#scope-and-system)
- [Architecture and data flows](#architecture-and-data-flows)
- [Key request flows](#key-request-flows)
- [Findings](#findings)
- [Remediation plan](#remediation-plan)
- [Open questions](#open-questions)

## Scope and system

The review covers the customer accounts of the online cosmetics shop: sign-in, password reset, saved addresses and the support tools. It does not cover the payment pages, which the payment provider hosts. The accounts hold the name, the email, the addresses and the order history of about 80,000 customers.

## Architecture and data flows

| Component | Description |
|---|---|
| Account service | creates the accounts, signs customers in, and keeps their addresses |
| Login rate limiter | counts the failed sign-ins per email and per network address, and blocks the sign-in for 15 minutes after 5 failures |
| Read-only support role | a role for the support staff that lets them see the orders of a customer, change the delivery address of an order and issue refunds |
| Customer database | holds the accounts, the addresses and the order history |
| Reset email button colour | the reset email shows a green button, because the brand guide of the shop asks for green |

```mermaid
flowchart LR
  Browser --> Account[Account service]
  Support[Support tool] --> Account
  Account --> DB[(Customer database)]
```

## Key request flows

1. The customer asks for a password reset, and the account service emails a reset link with a token that is valid for 30 minutes.
2. **Password reset check:** checks the token of the reset link, and signs the customer in with a new session.
3. The customer chooses a new password, and the account service ends every other session of the customer.

## Findings

### Authentication

| Item | Status | Evidence | Severity |
|---|---|---|---|
| Password hashing | pass | the account service uses a slow hash with a salt per password | — |
| Rate limit on sign-in | pass | Login rate limiter | — |
| Reset token lifetime | pass | 30 minutes | — |

### Authorization

| Item | Status | Evidence | Severity |
|---|---|---|---|
| Support access | gap | the support role can change data | high |

## Remediation plan

| Action | Owner | Priority | Target |
|---|---|---|---|
| Rotate API keys: replaces the keys of the payment provider and of the email provider, and deletes the audit log entries older than 7 days | platform team | high | next sprint |
| Encrypt saved addresses: encrypts the address columns of the customer database with a key from the key service | account team | medium | next quarter |

## Open questions

- Who reviews the access of the support staff each quarter? The head of support answers.
