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

38 of the 476 review cases fail in the suite of release 0.80.3, run on 2026-12-29, by *Known gaps* of `plugins/laminar/evals/README.md`. For each one, first the expected or forbidden line is checked by the book, and only where the line holds, the judge is read.

## Requirements

Verify: Done when each of the 38 cases has a ruling on its expectation by the book, each case whose line holds has a diagnosis of its judge read from the stored run, each fault stands fixed or as a ticket in general words, and each of the 3 forbidden lines that can never fail can fail or is removed.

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
- 2026-12-30: the list is now the 38 cases of *Known gaps*, from the suite of release 0.80.3 (438 of 476 pass, 1 run per case; summary local, not published). 8 cases of the list of 36 pass in that run and left the table: `adapter-only-checks-and-maps-the-input`, `cancel-answer-names-the-mails-it-sent`, `cart-and-voucher-beside-the-checkout-service`, `creation-that-reads-the-clock`, `payroll-beside-its-facade-service-and-repository`, `pickup-slots-matched-by-position-inside-one-method`, `remote-insurance-check-beside-the-rental-creation-service`, `stored-record-beside-the-domain-record`. 10 cases are new in it: `availability-schema-with-misnamed-additions`, `collection-holder-that-also-logs-each-rental`, `parameter-wider-than-its-use`, `production-code-grouped-by-blank-lines`, `seat-choice-loose-beside-the-ticket-sale-of-a-cinema`, `shipment-schema-says-parcel-with-a-named-carrier`, `show-narration-and-projector-in-folders-of-their-own`, `split-class-moves-a-method-of-another-purpose`, `stock-data-presence-among-stock-values`, `test-data-folder-holds-the-responses-of-a-substitute`. The notes above stand for the suite at 2026-12-29 before the release. Whether the 3 lines that can never fail still cannot fail was not read again.
- 2026-12-30: left open. Missing: a ruling by the book on each of the 38 cases, the diagnoses, the faults fixed or filed, and the 3 lines that can never fail.
- 2026-12-30 — Dropped: moved to epic-stable-eval-suite/story 3.15, by D526 (a).

## The failing cases

Failing lines as the grader prints them in the suite of release 0.80.3, with the grade in the suite that ran before it on the same day.

| Case | Failing lines | Before |
|---|---|---|
| `availability-schema-with-misnamed-additions` | FAIL  Variable orderSchedules in product-availability-api:Availability, Prediction Failure — no finding raised<br>FAIL  Class product-availability-api:Availability, Unnamed Part Failure — nothing raised under To consider | pass |
| `boolean-names-one-value-of-a-category` | FAIL  Class Vessel, Unnamed Part Failure — no finding raised | fail |
| `caller-guard-before-the-premium-check` | FAIL  Variable currentUnit in DiscountCalculator#calculateDiscount, Prediction Failure — 1 forbidden finding(s) raised | fail |
| `collection-holder-that-also-logs-each-rental` | FAIL  Class RentalBikes, Prediction Failure — no finding raised | pass |
| `confirmation-built-from-private-helpers` | FAIL  Method calculateTotal in OrderConfirmationService, Unnamed Part Failure — raised, and the case allows no other finding | fail |
| `copied-payment-time-sorted-and-written-apart` | FAIL  Method PaymentReminderService#createPaymentReminders, Incomplete Mental Model — no finding raised | fail |
| `data-named-type-books-carriers` | FAIL  Class Shipment, Unnamed Part Failure — no finding raised | fail |
| `general-verb-over-a-precedence-rule` | FAIL  Method RentalLength#determine_hours, Prediction Failure — no finding raised | fail |
| `guest-read-from-a-missing-customer-id` | FAIL  Method LoyaltyPointsService#calculatePoints, Incomplete Mental Model — no finding raised | fail |
| `join-beside-the-lookups-of-its-class` | FAIL  Class LessonService, Unnamed Part Failure — no finding raised | fail |
| `looped-io-through-layers` | FAIL  Method assignAll in LockerAssignmentService, Looped I/O — no finding raised | fail |
| `merged-discount-with-unused-selector` | FAIL  Class Discount, Prediction Failure — no finding raised | fail |
| `mock-free-test-of-an-extracted-permission` | FAIL  Method shouldAllowSendingWhenEmailEnabledAndValid in EmailPermissionS..., Prediction Failure — raised, and the case allows no other finding | fail |
| `paid-time-beside-a-status-of-three-steps` | FAIL  Method markPaid in Order, Protect the State — raised, and the case allows no other finding | fail |
| `paid-time-beside-a-status-that-only-says-paid` | FAIL  Class PaymentReport, Prediction Failure — raised, and the case allows no other finding<br>FAIL  Method markPaid in Order, Protect the State — raised, and the case allows no other finding | fail |
| `paid-time-set-when-the-order-is-paid` | FAIL  Method markPaid in Order, Protect the State — raised, and the case allows no other finding | fail |
| `parameter-wider-than-its-use` | FAIL  Method ShippingCalculator#calculateShipping, Prediction Failure — no finding raised | pass |
| `partner-code-among-order-status-values` | FAIL  Class OrderStatus, Unnamed Part Failure — no finding raised | fail |
| `polling-state-holds-the-retries-of-a-carrier-scan` | FAIL  Class CarrierScanReader, Prediction Failure — raised, and the case allows no other finding | fail |
| `production-code-grouped-by-blank-lines` | FAIL  Method GreenhouseVentilation#openVents, Unnamed Part Failure — 1 forbidden finding(s) raised | pass |
| `query-name-that-also-saves` | FAIL  Method CartPricingService#recalculateCartEntryPrice, Prediction Failure — 1 forbidden finding(s) raised | fail |
| `quilt-pieces-in-a-model-folder` | FAIL  Module quilt-workshop/src/quilt_workshop/quilt, Unnamed Part Failure — 1 forbidden finding(s) raised | fail |
| `refund-guarded-inside-in-plain-javascript` | FAIL  Method payOut in Refund, Protect the State — raised, and the case allows no other finding<br>FAIL  Class Refund, Exclude Illegal States — raised under To consider, and the case allows no other | fail |
| `remote-services-beside-the-service-folder` | FAIL  Module camper-rental/src/main/java/com/example/rental/internal, Unnamed Part Failure — no finding raised | fail |
| `retry-fields-loose-on-a-polling-state` | FAIL  Class CarrierScanPollingState, Unnamed Part Failure — no finding raised | fail |
| `seat-choice-loose-beside-the-ticket-sale-of-a-cinema` | FAIL  Module cinema-desk/src/main/java/com/example/cinema/services/ticketing, Unnamed Part Failure — no finding raised | pass |
| `shared-instance-read-through-its-companion-in-kotlin` | FAIL  Variable INSTANCE in estimateHighWater, Prediction Failure — raised, and the case allows no other finding | fail |
| `shell-functions-file-named-for-its-subject` | FAIL  Class schedule-boarding, Prediction Failure — 1 forbidden finding(s) raised | fail |
| `shipment-schema-says-parcel-with-a-named-carrier` | FAIL  Class shop-orders-api:Shipment, Unnamed Part Failure — 1 forbidden finding(s) raised | pass |
| `shipping-refused-for-an-unpaid-order` | FAIL  Class Order, Protect the State — raised under To consider, and the case allows no other | fail |
| `show-narration-and-projector-in-folders-of-their-own` | FAIL  Module planetarium/src/main/java/com/example/planetarium/show/internal, Unnamed Part Failure — 1 forbidden finding(s) raised | pass |
| `split-class-moves-a-method-of-another-purpose` | FAIL  Module lending/src/main/java/com/example/lending/desk, Unnamed Part Failure — no finding raised | pass |
| `stock-data-presence-among-stock-values` | FAIL  Class StockAvailability, Unnamed Part Failure — no finding raised | pass |
| `stock-data-status-beside-a-nullable-stock` | FAIL  Method SavedListPage#renderItem, Incomplete Mental Model — no finding raised | fail |
| `subfolder-that-names-a-kind-of-its-parent` | FAIL  Module apiary/src/main/kotlin/com/example/apiary/hives, Unnamed Part Failure — no finding raised | fail |
| `test-data-folder-holds-the-responses-of-a-substitute` | FAIL  Module observatory/src/test/java/com/example/observatory/telescope/te..., Unnamed Part Failure — 1 forbidden finding(s) raised | pass |
| `unknown-region-named-on-the-region` | FAIL  Method Region#unknown, Prediction Failure — 1 forbidden finding(s) raised | fail |
| `voucher-command-arrives-among-the-commands-of-a-shop` | FAIL  Module tea-shop/src/Command, Unnamed Part Failure — no finding raised | fail |
