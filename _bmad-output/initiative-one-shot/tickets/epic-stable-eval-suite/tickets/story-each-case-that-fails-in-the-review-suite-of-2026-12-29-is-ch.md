---
id: 12
type: story
title: "Each case that fails in the review suite of 2026-12-29 is checked by the book, then its judge"
parent: epic-stable-eval-suite
after: []
refined: false
hitl: false
risk: medium
---

# Each case that fails in the review suite of 2026-12-29 is checked by the book, then its judge

## Description

36 of the 476 review cases fail in the suite of 2026-12-29. For each one, first the expected or forbidden line is checked by the book, and only where the line holds, the judge is read.

## Requirements

Verify: Done when each of the 36 cases has a ruling on its expectation by the book, each case whose line holds has a diagnosis of its judge read from the stored run, each fault stands fixed or as a ticket in general words, and each of the 3 forbidden lines that can never fail can fail or is removed.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/epic-stable-eval-suite.md
- source — docs/records/decisions.md, D524
- related — story 3.5, a fresh 3-run suite with no unstable case
- related — stories 3.10 and 3.11, older failing lines of the same suite

## Notes

- 2026-12-29: filed; the work comes later. The facts and the list of the cases stand in the leaf file.
- 2026-12-29: the suite ran at commit 2a52645b: 434 of 476 cases pass, against 438 in the suite before. The question rule of D524 (ddd) then fixed 6 cases, so about 440 pass, which is expected and not measured on the whole suite. 36 cases still fail, and 31 of them failed in the suite before too.
- 2026-12-29: by topic, 13 are on an unnamed part failure, 10 on a prediction failure, 5 on the state of an object, 5 on an incomplete mental model and 3 on other checks. 18 miss a result, 16 raise one that the case does not allow, and 2 say a finding where a question is expected. 12 of the 36 come from the 76 cases added on 2026-12-10.
- 2026-12-29: 5 of the 36 passed in the suite before: `pickup-slots-matched-by-position-inside-one-method` (the forbidden line on `QuoteDrafting#draftPickupSlots` is raised in 3 of 4 runs), `copied-payment-time-sorted-and-written-apart`, `cancel-answer-names-the-mails-it-sent`, `stored-record-beside-the-domain-record` and `quilt-pieces-in-a-model-folder`. Their judge messages equal those of the suite before.
- 2026-12-29: `copied-payment-time-sorted-and-written-apart` fails 3 of 3 runs with equal messages, and case 121 loses a finding on a copy in 1 application to the rule that keeps a question with an open case a question.
- 2026-12-29: 3 forbidden lines can never fail, in `copies-across-two-deployable-applications`, `hop-schedule-arrives-beside-the-grain-bill-in-a-recipe-folder` and `mispredicting-names-inside-a-change`.

## The failing cases

Failing lines as the grader prints them, with the date the case was added and its grade in the suite before.

| Case | Failing lines | Added | Before |
|---|---|---|---|
| `adapter-only-checks-and-maps-the-input` | Method PreorderController#placeOrder, Leaked Details — 1 forbidden finding(s) raised | 2026-10-15 | fail |
| `boolean-names-one-value-of-a-category` | Class Vessel, Unnamed Part Failure — no finding raised | 2026-10-15 | fail |
| `caller-guard-before-the-premium-check` | Variable currentUnit in DiscountCalculator#calculateDiscount, Prediction Failure — 1 forbidden finding(s) raised | 2026-10-15 | fail |
| `cancel-answer-names-the-mails-it-sent` | Class OrderCancellation, Prediction Failure — no finding raised | 2026-12-10 | pass |
| `cart-and-voucher-beside-the-checkout-service` | Module garden-centre/src/main/java/com/example/gardencentre/checkout, Unnamed Part Failure — no finding raised | 2026-12-24 | fail |
| `confirmation-built-from-private-helpers` | Method calculateTotal in OrderConfirmationService, Unnamed Part Failure — raised, and the case allows no other finding | 2026-10-15 | fail |
| `copied-payment-time-sorted-and-written-apart` | Method PaymentReminderService#createPaymentReminders, Incomplete Mental Model — no finding raised | 2026-12-10 | pass |
| `creation-that-reads-the-clock` | Method Order#createWithCurrentDate, Remove Hidden Dependencies — no finding raised | 2026-12-10 | fail |
| `data-named-type-books-carriers` | Class Shipment, Unnamed Part Failure — no finding raised | 2026-10-15 | fail |
| `general-verb-over-a-precedence-rule` | Method RentalLength#determine_hours, Prediction Failure — no finding raised | 2026-10-15 | fail |
| `guest-read-from-a-missing-customer-id` | Method LoyaltyPointsService#calculatePoints, Incomplete Mental Model — no finding raised | 2026-12-10 | fail |
| `join-beside-the-lookups-of-its-class` | Class LessonService, Unnamed Part Failure — no finding raised | 2026-12-24 | fail |
| `looped-io-through-layers` | Method assignAll in LockerAssignmentService, Looped I/O — no finding raised | 2026-10-15 | fail |
| `merged-discount-with-unused-selector` | Class Discount, Prediction Failure — no finding raised | 2026-10-15 | fail |
| `mock-free-test-of-an-extracted-permission` | Method shouldAllowSendingWhenEmailEnabledAndValid in EmailPermissionS..., Prediction Failure — raised, and the case allows no other finding | 2026-10-15 | fail |
| `paid-time-beside-a-status-of-three-steps` | Method markPaid in Order, Protect the State — raised, and the case allows no other finding | 2026-12-10 | fail |
| `paid-time-beside-a-status-that-only-says-paid` | Class PaymentReport, Prediction Failure — raised, and the case allows no other finding; Method markPaid in Order, Protect the State — raised, and the case allows no other finding | 2026-12-10 | fail |
| `paid-time-set-when-the-order-is-paid` | Method markPaid in Order, Protect the State — raised, and the case allows no other finding | 2026-12-10 | fail |
| `partner-code-among-order-status-values` | Class OrderStatus, Unnamed Part Failure — no finding raised | 2026-12-10 | fail |
| `payroll-beside-its-facade-service-and-repository` | Module payroll-office/src/main/java/com/example/payroll, Unnamed Part Failure — 1 forbidden finding(s) raised | 2026-12-24 | fail |
| `pickup-slots-matched-by-position-inside-one-method` | Method PickupEstimationService#estimate, Incomplete Mental Model — nothing raised under To consider; Method PickupEstimationService#estimate, Incomplete Mental Model — 1 forbidden finding(s) raised; Method QuoteDrafting#draftPickupSlots, Incomplete Mental Model — 1 forbidden finding(s) raised | 2026-10-15 | pass |
| `polling-state-holds-the-retries-of-a-carrier-scan` | Class CarrierScanReader, Prediction Failure — raised, and the case allows no other finding | 2026-12-16 | fail |
| `query-name-that-also-saves` | Method CartPricingService#recalculateCartEntryPrice, Prediction Failure — 1 forbidden finding(s) raised | 2026-10-15 | fail |
| `quilt-pieces-in-a-model-folder` | Module quilt-workshop/src/quilt_workshop/quilt, Unnamed Part Failure — 1 forbidden finding(s) raised | 2026-12-24 | pass |
| `refund-guarded-inside-in-plain-javascript` | Method declineReason in Refund, Exclude Illegal States — raised, and the case allows no other finding; Class Refund, Protect the State — raised, and the case allows no other finding | 2026-12-10 | fail |
| `remote-insurance-check-beside-the-rental-creation-service` | Module camper-rental/src/main/java/com/example/rental/internal/service, Unnamed Part Failure — no finding raised | 2026-12-24 | fail |
| `remote-services-beside-the-service-folder` | Module camper-rental/src/main/java/com/example/rental/internal, Unnamed Part Failure — no finding raised | 2026-12-24 | fail |
| `retry-fields-loose-on-a-polling-state` | Class CarrierScanPollingState, Unnamed Part Failure — no finding raised | 2026-12-24 | fail |
| `shared-instance-read-through-its-companion-in-kotlin` | Variable INSTANCE in estimateHighWater, Prediction Failure — raised, and the case allows no other finding | 2026-10-15 | fail |
| `shell-functions-file-named-for-its-subject` | Class schedule-boarding, Prediction Failure — 1 forbidden finding(s) raised | 2026-10-28 | fail |
| `shipping-refused-for-an-unpaid-order` | Method ship in Order, Protect the State — raised under To consider, and the case allows no other | 2026-12-10 | fail |
| `stock-data-status-beside-a-nullable-stock` | Method SavedListPage#renderItem, Incomplete Mental Model — no finding raised | 2026-12-10 | fail |
| `stored-record-beside-the-domain-record` | Class BerthBookingEntity, Incomplete Mental Model — nothing raised under To consider | 2026-10-15 | pass |
| `subfolder-that-names-a-kind-of-its-parent` | Module apiary/src/main/kotlin/com/example/apiary/hives, Unnamed Part Failure — no finding raised | 2026-11-12 | fail |
| `unknown-region-named-on-the-region` | Method Region#unknown, Prediction Failure — 1 forbidden finding(s) raised | 2026-12-10 | fail |
| `voucher-command-arrives-among-the-commands-of-a-shop` | Module tea-shop/src/Command, Unnamed Part Failure — no finding raised | 2026-12-24 | fail |
