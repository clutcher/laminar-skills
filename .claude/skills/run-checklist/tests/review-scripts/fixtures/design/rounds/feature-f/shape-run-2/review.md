**Run** · shape mode, the shape model /tmp/laminar-review/feature-f/results/design-model.json · 17 file(s), 36 abstraction(s) · 34 abstraction(s) under review, 68 check(s), 3 finished with a finding, 65 finished with no finding (65 by a judge, 0 by the screen), 0 failed · findings: 3 kept (0 high, 1 moderate, 2 low), 0 to consider (0 in existing code), 0 rejected, 0 not verified, 0 dropped by the line check, 4 repaired from the numbering of the code under review · run folder: /tmp/laminar-review/feature-f/results/shape-runs/2

**Scope** · filtered when the review was started · judges: simplicity-module, simplicity-class, simplicity-method · 99 judge calls planned, 34 in this run

The change created module `src/main/kotlin/com/example/shop/giftcard`, module `src/main/kotlin/com/example/shop/orderpayment`, module `src/main/kotlin/com/example/shop/orderpayment/model` and 5 more. It changed module `src/main/kotlin/com/example/shop`, class `OrderDraft`, class `OrderDraft.Item` and 10 more, in 17 files.

## Simplicity

### Production code

1. Module `src/main/kotlin/com/example/shop`
   - Unnamed Part Failure: The shop folder holds shop capabilities, but orderpayment is a narrower overlap of the order and payment capabilities beside them.
   - Direction: Restore single level of abstraction: move the file into a subfolder named for its part, or into the folder it fits.
   - Confidence: Low. To confirm: The contents of orderpayment/OrderPaymentService.kt and orderpayment/model/ would show whether it is a payment detail or its own capability.

2. Module `src/main/kotlin/com/example/shop/orderpayment/model`
   - Unnamed Part Failure: The model folder of order payment holds GiftCardPayment, which by its name looks like one kind of payment instrument that PaymentInstruments already covers.
   - Direction: Restore single level of abstraction: move the file into a subfolder named for its part, or into the folder it fits.
   - Confidence: Low. To confirm: The contents of GiftCardPayment.kt and PaymentInstruments.kt, to show whether GiftCardPayment is a piece of the data of PaymentInstruments.

3. Method `placeOrder` in `OrderService`
   - Unnamed Part Failure: PlaceOrder mixes order-level steps with unnamed payment assembly of gift card lookup, payment instruments and charge construction, which are details of paying.
   - Direction: Restore single level of abstraction: move the low-level steps into a named method, or move this call up to the caller.
   - Confidence: Moderate. To confirm: Whether payOrder or a payment step elsewhere already takes the draft payment; the body of getKnownGiftCard and orderPaymentService sit outside the code under review.

## Limits

The review judges 3 qualities of the code: simplicity, from how people read the code; correctness, by the errors its design prevents and the paths its tests run; and performance, by the work it wastes.
The review does not find logic errors. A wrong tax formula is written exactly like a correct one, so reading the code cannot tell them apart.
The review does not judge speed. The one performance question it answers is whether the code moves data a known alternative avoids.
The review does not report what a compiler, a linter or a type checker reports, judged against the configuration the repository holds.
