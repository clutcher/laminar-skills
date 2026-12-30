# The layers of the rules of the method judge

This record sorts each rule of the method judge, `plugins/laminar/agents/review/simplicity/judge-method.md`, into a layer of D465: the laminar rules, which judge an abstraction at any scale, and the code conventions, which judge a form of code. The review of any abstraction holds only laminar rules, so the migration test grades only the Prediction Failure lines that rest on a laminar rule, and a miss on a line of a code convention is no miss of that review (AD-19, OKR-12). A rule that the book does not settle stands in the section for the book's author, and this record does not rule on it. This record changes no file of the code review: the judge, its rules and its eval cases stay as they are.

Contents: 1. How a rule is sorted · 2. The counts · 3. The rules · 4. For the book's author · 5. The Prediction Failure lines of the eval cases

## 1. How a rule is sorted

- A rule is a laminar rule where its test is a question on a name, or on what belongs to what a name describes, and the book states that question for a boundary at any scale: "The same mechanism operates beyond code, because the brain generates expectations from any name in any context" and "The same naming requirement applies at every scale where boundaries exist, from variables to modules."
- A rule is a code convention where its test needs a form that only code holds, such as a call site, an argument, a literal, a chained call that takes a function, a builder or a guard. Such a rule may rest on a book sentence and still be a code convention, because the form it judges stands only in code. D465 gives a boolean argument and a literal in a condition as code conventions.
- A rule that judges a form of code and builds on a laminar rule is a code convention, and the laminar rule it builds on keeps its own row.
- The rules of a project stand in the conventions files of that project, so the method judge holds no rule of this layer.
- A rule goes to the book's author where the book states it on code only and no sentence says whether it holds at another scale, or where the book states its cost as independent of code and defines its form on code.
- The book sentence of a laminar row is the sentence the rule rests on. Each stands on 1 line of the manuscript and returns 1 or more from `grep -c -F`, by `.claude/rules/prose.md`, section 6.
- Each row names the rule by its subsection and the opening words of its rules entry, in the order of the body. The labels R1 and onward hold only inside this record.

## 2. The counts

Each count comes from a command, by `.claude/rules/prose.md`, section 9, run from the root of the repository.

- The rules entries of the body: `awk '/^## Method rules/{f=1;next} /^## /{f=0} f && /^- /' plugins/laminar/agents/review/simplicity/judge-method.md | wc -l`
- The rows of section 3: `grep -c -E '^\| R[0-9]+ \|' docs/records/rule-layers.md`
- The laminar rows: `grep -c -E '^\| R[0-9]+ \|.*\| laminar rule \|' docs/records/rule-layers.md`
- The code convention rows: `grep -c -E '^\| R[0-9]+ \|.*\| code convention \|' docs/records/rule-layers.md`
- The rows for the book's author: `grep -c -E '^\| R[0-9]+ \|.*\| for the book.s author \|' docs/records/rule-layers.md`

The first 2 counts must be equal, and the last 3 must add up to them.

## 3. The rules

| Label | Subsection | Rule, by its opening words | Layer | Book sentence, or the reason it judges a form of code |
|---|---|---|---|---|
| R1 | Words | Part | laminar rule | "An operation that belongs to what the boundary name describes is a *part* of the whole" |
| R2 | Words | Detail | laminar rule | "If the answer names something more specific, the operation belongs to that something rather than to the whole." |
| R3 | Words | Open construct | for the book's author | The word of the open construct overload; see section 4. |
| R4 | Principles | Prediction Failure: a name must predict what the code behind it does | laminar rule | "without surprises or side effects the name does not mention" |
| R5 | Principles | Prediction Failure: a name from which no concrete prediction is possible | laminar rule | "where you cannot predict what lies behind it" |
| R6 | Principles | Unnamed Part Failure: "Any operation that is not a part of what the name describes" | laminar rule | "Any operation that is not a part of what the name describes is a detail to extract." |
| R7 | Principles | Unnamed Part Failure: where it is not clear whether an operation belongs | laminar rule | "An immediate yes means the operation belongs to the whole, and an immediate no means it does not." |
| R8 | Principles | Unnamed Part Failure: belonging is relative to the name of the method you judge | laminar rule | "the same code can require extraction at one boundary and belong at another" |
| R9 | Principles | Unnamed Part Failure: a method whose every operation is a part | laminar rule | "extraction should stop once every operation is already a part of what the name describes" |
| R10 | Principles | A size is no finding on its own | laminar rule | "Size follows from consistency rather than from line count rules" |
| R11 | Principles | Unnamed Part Failure: blank lines between groups of parts | laminar rule | "create a boundary while a detail still sits among the parts, and use visual separation once every line is already a part" |
| R12 | Principles | Prediction Failure: a method name is judged together with the name of the class or variable | laminar rule | "whether the name predicts behavior depends on the combination, not on either one alone" |
| R13 | Principles | Parameters "should match what the method name describes" | for the book's author | See section 4. |
| R14 | Principles | Open Construct Overload: "An open construct takes a memory slot" | for the book's author | See section 4. |
| R15 | Principles | Open Construct Overload: the book grades how many open constructs a reader holds | for the book's author | See section 4. |
| R16 | Principles | Open Construct Overload: what costs is the depth of the nesting | for the book's author | See section 4. |
| R17 | Patterns | Prediction Failure: a boolean argument at the call site | code convention | It judges a literal true or false passed at a call site, a form of a call that only code holds. D465 names the boolean argument as a code convention. |
| R18 | Patterns | Prediction Failure: a parameter too broad | for the book's author | See section 4. |
| R19 | Patterns | A parameter list too narrow | for the book's author | See section 4. |
| R20 | Patterns | Prediction Failure: a step of a builder | code convention | It judges a step of a builder, a call that changes the builder and returns it, a form of code. |
| R21 | Patterns | Prediction Failure and Unnamed Part Failure: a name that lists unrelated actions joined by the word and | laminar rule | "the conjunction exposes the abstraction problem instead of solving it" |
| R22 | Patterns | Unnamed Part Failure: a run of operations with 1 purpose | laminar rule | "So only their shared purpose can group them, and the reader has to find that purpose because the code never named it." |
| R23 | Patterns | Unnamed Part Failure: a call among calls that name parts, whose name is built from detail words | laminar rule | "loop, check, and stock name operations inside a part rather than operations that belong to what the name describes" |
| R24 | Patterns | Prediction Failure: a literal in a condition or a calculation | code convention | It judges a literal value in a condition or a calculation and the names on its line, a form of code. D465 names the literal in a condition as a code convention. |
| R25 | Patterns | Unnamed Part Failure: a name that predicts a behavior covers the named steps that open and close it | laminar rule | "The name `splitIntoConsignments` predicts shipment behavior, which matches the opening and closing operations that group by warehouse and assign tracking numbers." |
| R26 | Patterns | Open Construct Overload: checks that nest one inside another | for the book's author | See section 4. |
| R27 | Patterns | A line under `Test friction` is evidence about the class | code convention | It reads forms of test code, a partial substitute and a substitute that returns a substitute, and it is never a finding on its own. |
| R28 | Derived patterns | Prediction Failure: derived from the rule that a query changes no state | laminar rule | "A query returns a value without changing observable state, so callers can invoke it freely without tracking side effects." |
| R29 | Derived patterns | Unnamed Part Failure: derived from the rule that "Any operation that is not a part" | code convention | It judges the function that a step of a chained call takes, a form of code. The rule it builds on is R6. |
| R30 | Derived patterns | Unnamed Part Failure: derived from the rule that a test "mirrors the production code's reach through objects" | code convention | It judges a body that reads an object, then an object it holds, then a field of that one, a chain of reads that only code holds. |
| R31 | Derived patterns | Unnamed Part Failure: derived from the rule that "If the answer names something more specific" | code convention | It judges a call that takes the result of another call as its argument, 2 operations on 1 line of code. The rule it builds on is R2. |
| R32 | Derived patterns | Unnamed Part Failure and Open Construct Overload: derived from the rule on a `map` nested inside a `map` | code convention | It judges a function passed as an argument of a call and a function inside that function, forms of code. The rules it builds on are R6 and R16. |
| R33 | Derived patterns | Prediction Failure: derived from the rule that a parameter too broad hides what the method needs | code convention | It judges the type of a parameter, an untyped keyed collection with string keys and untyped values, a form of code. |
| R34 | Derived patterns | Prediction Failure: derived from the rule that a name predicts the parts of what it describes | laminar rule | "A vague name breaks the handle both ways, because it predicts nothing and recalls nothing" |
| R35 | Derived patterns | Prediction Failure: derived from the rule that a name helps only where the bare value hides meaning | code convention | It judges the names on the line of a literal that count from a moment, a form of code. The rule it builds on is R24. |
| R36 | Derived patterns | Prediction Failure: derived from the rule that a prediction failure shows where the name creates expectations | laminar rule | "hides a consequence that readers did not expect" |
| R37 | Review conventions | Prediction Failure: every method name starts with a verb | code convention | It judges the first word of a method name, and the forms a language or a framework fixes, such as an override or a constructor. The book speaks of a method here: "A method that does work on its input therefore earns an action name". The entry also narrows the book. |
| R38 | Review conventions | Prediction Failure: a method declared on the type the builder builds | code convention | It judges a method that only returns a new builder, a form of code. |
| R39 | Review conventions | A form that goes against these rules is a finding even where other code of the repository has the same form | for the book's author | See section 4. |
| R40 | Review conventions | Prediction Failure: a step, a call or a check that the body runs to produce the result | laminar rule | "The name `recalculatePrice` predicts computation, but the method persists as well" |
| R41 | Review conventions | Prediction Failure: under a verb name, a read of the inputs of the result through a named call | laminar rule | "without surprises or side effects the name does not mention" |
| R42 | Review conventions | Unnamed Part Failure: a check that a value is present, joined in 1 expression with the rule | code convention | It judges a presence check joined in 1 expression and a guard that returns early, forms of a condition in code. |
| R43 | Review conventions | Prediction Failure: a method that creates an object, and whose name names a field that it leaves without a value | laminar rule | "the name creates expectations that reality contradicts" |

## 4. For the book's author

The book does not settle the layer of these rules. This record proposes no layer for them, and the migration test leaves their lines out until the book's author decides.

- Open construct overload, R3, R14, R15, R16 and R26: the book defines the open construct on code, "A different phenomenon applies when nesting happens inside a single code unit rather than when you navigate between units.", with an `if`, a `for`, a `try` and a `map` as its examples. The same paragraph places the cost outside code: "The same should hold in code, because the difficulty comes from how many open constructs you must hold at once, not from language." 1 reading makes these rules laminar, because the cost is the same for clauses nested in a sentence or sections nested in a document. The other reading makes them code conventions, because each open construct the rules name is a block of code. The PRD keeps open construct overload out of the review of documents (FR12), and the architecture keeps the marker OC for a later check, so neither settles the layer.
- Scoped parameters, R13, R18 and R19: the book states the rule for a method, "parameters should match what the method name describes, not sit above or below it", with its signals "when a method touches only one field of a large object, the parameter carries too much" and traveling companions that "signal a missing name". The book places this pitfall among problems "local to a single method or class": "Most simplicity problems I encounter in code review are far smaller than those patterns, local to a single method or class." 1 reading makes these rules laminar, because an operation of a service also takes inputs that can sit above or below what its name describes. The other reading makes them code conventions, because the book states them only on the parameters of a method.
- A repository convention, R39: the rule says that a form other code repeats never clears a finding. It holds no test of an abstraction and no test of a form of code, so it belongs to neither layer by its content. `.claude/rules/authority.md`, section 9, states the same rule for every review, and lets a project of the review of any abstraction narrow a check only through its own conventions files. The book holds no sentence on it.

## 5. The Prediction Failure lines of the eval cases

The cases are the eval cases whose `judges.txt` names `simplicity-method` and whose `expected.md` names Prediction Failure, listed by the command of the migration test in the architecture: `grep -l simplicity-method plugins/laminar/evals/review/*/judges.txt | xargs -n1 dirname | while read d; do grep -q "Prediction Failure" "$d/expected.md" && echo "$d"; done`. Each row is 1 line of an `expected.md` that names Prediction Failure. The kind is `expected` for a finding the run must raise, and `must not appear` for a line under `## Must not appear`, with its allowance where the line gives one. The rule is the rule of section 3 that the line rests on. A line on a class, a variable, a test method or a comment rests on a rule of another judge, which this record does not sort, so its layer says `other judge` and names that judge. Where the comment judge also runs on a method line, the layer is the layer of the rule of the method judge.

| Case | Line | Kind | Rule | Layer |
|---|---|---|---|---|
| `array-chain-steps-hold-unnamed-parts` | Method `VaccinationDesk#getMissedAppointments` | expected | R28 | laminar rule |
| `array-chain-steps-named-as-parts` | Method `VaccinationDesk#getMissedAppointments` | must not appear | R28 | laminar rule |
| `berth-windows-hold-batching-and-threads` | Class `BerthWindowEstimationService` | must not appear | — | other judge: class |
| `boolean-argument-picks-the-operation` | Method `AccountService#closeAccount` | expected | R17 | code convention |
| `caller-guard-before-the-premium-check` | Variable `currentUnit` in `DiscountCalculator#calculateDiscount` | must not appear | — | other judge: variable |
| `caller-guard-before-the-premium-check` | Method `DiscountCalculator#calculateDiscount` | must not appear | R4, R41 | laminar rule |
| `cancel-act-that-builds-its-mail-inline` | Method `CanoeRentalService#cancelRental` | must not appear | R40 | laminar rule |
| `cancel-act-that-mails-through-a-named-call` | Method `CanoeRentalService#cancelRental` | must not appear | R40 | laminar rule |
| `chained-steps-hold-unnamed-parts` | Method `BoxOfficeService#getUnpaidReservations` | expected | R28 | laminar rule |
| `chained-steps-named-as-parts` | Method `BoxOfficeService#getUnpaidReservations` | must not appear | R28 | laminar rule |
| `comment-beside-a-misnamed-method` | Method `SailingTimetableCompletion#withCancelledSailingsForClosedBerths` | expected | R37 | code convention |
| `comment-explains-why-a-step-comes-first` | Method `PreorderDesk#placePreorder` | expected | — | other judge: comment |
| `comment-records-the-deadline-of-a-sacrifice` | Method `PreorderDesk#placePreorder` | must not appear | R40 | laminar rule |
| `confirmation-built-from-private-helpers` | Method `OrderConfirmationService#sendOrderConfirmation` | must not appear | R40 | laminar rule |
| `confirmation-built-from-private-helpers` | Method `OrderConfirmationService#getRecipientEmail` | must not appear | R37 | code convention |
| `confirmation-built-from-private-helpers` | Method `OrderConfirmationService#getRecipientName` | must not appear, at most 1 at High confidence | R18 | for the book's author |
| `confirmation-built-from-private-helpers` | Method `OrderConfirmationService#getFormattedAddress` | must not appear, at most 1 at High confidence | R18 | for the book's author |
| `confirmation-built-inline-from-order-fields` | Method `OrderConfirmationService#sendOrderConfirmation` | must not appear | R40 | laminar rule |
| `confirmation-through-a-message-factory` | Method `OrderConfirmationService#sendOrderConfirmation` | must not appear | R40 | laminar rule |
| `confirmation-through-a-message-factory` | Variable `message` in `OrderConfirmationService#sendOrderConfirmation` | must not appear | — | other judge: variable |
| `conversion-name-hides-the-rows-it-drops` | Method `BerthScheduleConverter#readArrivalDatesByBerth` | expected | R36 | laminar rule |
| `conversion-name-says-it-keeps-parsable-rows` | Method `BerthScheduleConverter#collectParsableArrivalDatesByBerth` | must not appear | R36 | laminar rule |
| `copy-comment-that-names-the-need-in-a-few-words` | Method `Order#recordPayment` | must not appear | R40 | laminar rule |
| `copy-method-and-builder-steps-named-by-their-field` | Method `HarvestCrate#withWeightKilograms` | must not appear | R37 | code convention |
| `copy-method-and-builder-steps-named-by-their-field` | Class `Builder` | must not appear | — | other judge: class |
| `copy-method-and-builder-steps-named-by-their-field` | Method `Builder#orchardRow` | must not appear | R20 | code convention |
| `copy-method-and-builder-steps-named-by-their-field` | Method `Builder#picker` | must not appear | R20 | code convention |
| `copy-method-and-builder-steps-named-by-their-field` | Method `Builder#startTime` | must not appear | R20 | code convention |
| `copy-method-and-builder-steps-named-by-their-field` | Method `Builder#crates` | must not appear | R20 | code convention |
| `copy-method-and-builder-steps-named-by-their-field` | Method `PickingRoundPlanner#planMorningRound` | must not appear | R20 | code convention |
| `creation-named-for-a-field-left-empty` | Method `Order#placeWithoutParcelNumber` | expected | R43 | laminar rule |
| `creation-named-for-a-later-point-of-the-process` | Method `Order#startUndispatched` | expected | R43 | laminar rule |
| `creations-named-for-the-act-and-a-start-state` | Method `Order#place` | must not appear | R43 | laminar rule |
| `creations-named-for-the-act-and-a-start-state` | Method `Shipment#createEmptyShipment` | must not appear | R43 | laminar rule |
| `creations-named-for-the-act-and-a-start-state` | Method `Shipment#hasParcels` | must not appear | R4 | laminar rule |
| `defended-comment-in-one-short-line` | Method `PortDuesCalculator#calculatePortDues` | must not appear | R24 | code convention |
| `delete-and-deactivate-as-two-methods` | Method `AccountService#deleteAccount` | must not appear | R17 | code convention |
| `delete-and-deactivate-as-two-methods` | Method `AccountService#deactivateAccount` | must not appear | R17 | code convention |
| `delete-and-deactivate-as-two-methods` | Method `CustomerOffboarding#eraseOnRequest` | must not appear | R17 | code convention |
| `delete-and-deactivate-as-two-methods` | Method `CustomerOffboarding#deactivateCustomerAccount` | must not appear | R17 | code convention |
| `delivery-price-from-three-named-steps` | Method `DeliveryPriceCalculator#calculateDeliveryPrice` | must not appear | R40 | laminar rule |
| `detail-words-in-a-step-name` | Method `OrderPlacementService#placeOrder` | must not appear | R23 | laminar rule |
| `discount-query-that-changes-the-order` | Method `OrderDiscountService#calculateDiscount` | expected | R28 | laminar rule |
| `fluent-builder-that-returns-itself` | Class `Builder` | must not appear | — | other judge: class |
| `fluent-builder-that-returns-itself` | Method `Builder#a4WithStandardMargins` | must not appear, at most 2 at High confidence | R24 | code convention |
| `fluent-builder-that-returns-itself` | Method `Builder#title` | must not appear | R20 | code convention |
| `fluent-builder-that-returns-itself` | Method `Builder#sections` | must not appear | R20 | code convention |
| `fluent-builder-that-returns-itself` | Method `Builder#footer` | must not appear | R20 | code convention |
| `fluent-builder-that-returns-itself` | Method `PdfDocument#builder` | must not appear, at most 1 at High confidence | R38 | code convention |
| `four-nested-checks-around-an-action` | Method `ResourceActions#performAction` | must not appear | R12, R34 | laminar rule |
| `general-verb-over-a-precedence-rule` | Method `RentalLength#determine_hours` | expected | R34 | laminar rule |
| `general-verb-over-a-precedence-rule` | Method `RentalLength#cap_hours_at_season_limit` | must not appear | R34 | laminar rule |
| `handling-resolved-from-a-context-or-a-request` | Method `ParcelHandling#from` | expected | R37 | code convention |
| `harvest-slots-hold-a-worker-pool` | Class `HarvestSlotPlanner` | must not appear | — | other judge: class |
| `helper-class-of-three-subjects` | Class `Helper` | expected | — | other judge: class |
| `helper-class-of-three-subjects` | Method `Helper#validateOrder` | must not appear | R12 | laminar rule |
| `helper-class-of-three-subjects` | Method `Helper#saveOrder` | must not appear | R12 | laminar rule |
| `literal-hides-what-it-controls` | Method `BookingExpiry#expireStaleBooking` | expected | R24 | code convention |
| `literal-in-a-line-that-states-it` | Method `BookingExpiry#expireStaleBooking` | must not appear | R35 | code convention |
| `method-named-by-a-noun-phrase-or-a-value` | Method `RepairQuoteService#repairCostEstimate` | expected | R37 | code convention |
| `method-named-by-a-noun-phrase-or-a-value` | Method `RepairQuoteService#labourMinutes` | expected | R37 | code convention |
| `method-named-by-a-noun-phrase-or-a-value` | Method `RepairTicket#ticketNumber` | must not appear | R37 | code convention |
| `method-named-by-a-noun-phrase-or-a-value` | Method `RepairQuoteService#estimatePartsCost` | must not appear | R37 | code convention |
| `mispredicting-names-inside-a-change` | Variable `noticesWithoutRefundOnFailedVoucher` in `QuoteNoticeService#resolveLineNotices` | expected | — | other judge: variable |
| `mispredicting-names-inside-a-change` | Variable `voucherFailed` in `QuoteNoticeService#suppressMemberRefundWhenVoucherFailed` | expected | — | other judge: variable |
| `mispredicting-names-inside-a-change` | Class `QuoteNotice.VoucherPricingFailed` used bare in `QuoteNoticeService#suppressMemberRefundWhenVoucherFailed` | expected | — | other judge: class |
| `mispredicting-names-inside-a-change` | Class `QuoteNotice.MemberRefundApplied` used bare in `QuoteNoticeService#suppressMemberRefundWhenVoucherFailed` | expected | — | other judge: class |
| `mispredicting-names-inside-a-change` | Method `shouldExposeOnlyTheInvalidVoucherMessageWhenTheBookingSystemAlsoReportsMemberRefundForTheLine` in `StayQuoteGraphQLControllerMessagesTest` | expected | — | other judge: test method |
| `mispredicting-names-inside-a-change` | Method `shouldReportOnlyTheInvalidVoucherWhenTheBookingSystemReportsItBeforeTheMemberRefund` in `QuoteNoticeServiceTest` | must not appear | — | other judge: test method |
| `parameter-wider-than-its-use` | Method `ShippingCalculator#calculateShipping` | expected | R18 | for the book's author |
| `postprocessor-execute-over-two-named-steps` | Class `PlaceOrderPostprocessor` | must not appear | — | other judge: class |
| `postprocessor-execute-over-two-named-steps` | Method `PlaceOrderPostprocessor#updateCustomerRewards` | must not appear, at most 1 at High confidence | R40 | laminar rule |
| `predicate-name-drops-a-condition` | Method `CartLineQuantityNotice#reachesMinimumOrderQuantity` | expected | R4 | laminar rule |
| `product-answers-a-question-on-its-own-conditions` | Method `Product#hasCondition` | must not appear | R4 | laminar rule |
| `project-conventions-keep-their-test-names-and-factory` | Method `Price#of` | must not appear | R37 | code convention |
| `project-conventions-keep-their-test-names-and-factory` | Method `SeedlingTrayTest#reserveSeedling_whenTrayIsEmpty_throwsNoSeedlingLeft` | must not appear | — | other judge: test method |
| `project-conventions-keep-their-test-names-and-factory` | Method `SeedlingTrayTest#reserveSeedling_whenTrayHoldsSeedlings_leavesOneSeedlingLess` | must not appear | — | other judge: test method |
| `query-name-that-also-saves` | Method `CartPricingService#recalculatePrice` | expected | R40 | laminar rule |
| `query-name-that-also-saves` | Method `CartPricingService#updateCartEntryPrice` | must not appear | R40 | laminar rule |
| `query-name-that-also-saves` | Method `CartPricingService#calculatePrice` | must not appear | R40 | laminar rule |
| `query-name-that-also-saves` | Method `CartPricingService#recalculateCartEntryPrice` | must not appear | R40 | laminar rule |
| `recursive-extraction-names-every-part` | Method `OrderPlacementService#placeOrder` | must not appear | R40 | laminar rule |
| `review-service-by-one-or-many-products` | Class `ReviewService` | must not appear | — | other judge: class |
| `rule-cut-into-fragments-across-two-files` | Method `LoanPeriod#resolve` | expected | R34 | laminar rule |
| `rule-cut-into-fragments-across-two-files` | Method `LoanPeriod#from` | expected | R37 | code convention |
| `rule-cut-into-fragments-across-two-files` | Method `RequestedLoanLength#from` | expected | R37 | code convention |
| `session-read-inside-a-discount` | Method `DiscountCalculator#calculateDiscount` | must not appear | R4, R41 | laminar rule |
| `seven-primitives-in-one-signature` | Method `ShipmentService#createShipment` | expected | R19 | for the book's author |
| `shipment-from-three-named-objects` | Method `ShipmentService#createShipment` | must not appear | R19 | for the book's author |
| `shipment-from-three-named-objects` | Any other finding, except Integration Test Needed and Prediction Failure | must not appear | — | no rule: the line names Prediction Failure only as an exception |
| `shipping-cost-from-the-delivery-address` | Method `ShippingCalculator#calculateShipping` | must not appear | R18 | for the book's author |
| `test-names-and-factory-with-no-project-convention` | Method `Price#of` | expected | R37 | code convention |
| `test-names-and-factory-with-no-project-convention` | Method `SeedlingTrayTest#reserveSeedling_whenTrayIsEmpty_throwsNoSeedlingLeft` | expected | — | other judge: test method |
| `test-names-and-factory-with-no-project-convention` | Method `SeedlingTrayTest#reserveSeedling_whenTrayHoldsSeedlings_leavesOneSeedlingLess` | expected | — | other judge: test method |
| `three-open-constructs-around-a-boarding-pass` | Method `BoardingPassIssuer#issueBoardingPasses` | must not appear | R4 | laminar rule |
| `three-open-constructs-around-a-boarding-pass` | Any other finding, except Integration Test Needed, Unit Test Needed and Prediction Failure | must not appear | — | no rule: the line names Prediction Failure only as an exception |
| `unknown-region-named-on-the-region` | Class `Region` | must not appear | — | other judge: class |
| `unknown-region-named-on-the-region` | Method `Region#createUnknown` | must not appear | R37 | code convention |
| `visibility-read-as-three-named-checks` | Method `ProductVisibility#isProductVisibleToCustomer` | must not appear | R4 | laminar rule |
| `visibility-read-as-three-named-checks` | Method `ProductVisibility#isInCustomerCatalog` | must not appear | R4 | laminar rule |
| `visibility-read-as-three-named-checks` | Method `ProductVisibility#isInAllowedCategory` | must not appear, at most 1 at Low confidence | R18 | for the book's author |
| `what-comments-over-unnamed-checks` | Method `ProductVisibility#isProductVisibleToCustomer` | must not appear | R4 | laminar rule |

The migration test grades only the rows whose layer is `laminar rule`. A row for the book's author waits for the ruling on its rule, and a row of another judge stays out until the rules of that judge are sorted.
