**Run** · shape mode, the shape model <results>/design-model.json · 20 file(s), 35 abstraction(s) · 15 abstraction(s) under review, 30 check(s), 2 finished with a finding, 28 finished with no finding (28 by a judge, 0 by the screen), 0 failed · findings: 1 kept (0 high, 1 moderate, 0 low), 1 to consider (0 in existing code), 0 rejected, 0 not verified, 0 dropped by the line check · run folder: <results>/shape-runs/4

**Scope** · filtered when the review was started · scales: class, method, variable · left out: application 0, module 0 · judges: simplicity-module, simplicity-class, simplicity-method · paths: src/main/kotlin/com/example/shop/giftcard/GiftCardService.kt, src/main/kotlin/com/example/shop/orderpayment/model/OrderPayment.kt, src/main/kotlin/com/example/shop/orderpayment/OrderPaymentService.kt, src/main/kotlin/com/example/shop/order/OrderService.kt, src/main/kotlin/com/example/shop/invoice/Invoice.kt, src/main/kotlin/com/example/shop/invoice/InvoiceIssuer.kt · 86 judge calls planned, 15 in this run

The change created method `GiftCardService#charge`, method `OrderPaymentService#pay`, method `OrderService#createOrderLines` and 2 more. It changed class `ShopExceptionHandler`, class `GiftCard`, class `GiftCardPayment` and 15 more, in 20 files.

## Simplicity

### Production code

1. Class `InvoicePayment.GiftCard`
   - Prediction Failure: The bare name GiftCard predicts a gift card with a code and balance, but the class holds only the amount paid on an invoice.
   - Direction: Encapsulate: change the code to do what the name says, or rename it where the code is right.
   - Confidence: Moderate. To confirm: A use site that refers to the nested class by the bare name GiftCard, for example in a when branch or an import. The code under review does not show one.

## To consider

2. Method `pay` in `OrderPaymentService`
   - Unnamed Part Failure: Does the refund of the gift card on a failed card charge deserve its own named step, separate from charging the card?
   - Found: The call chargeCardOrRefundGiftCard joins two parts in one phrase, so the compensation rule for a failed card charge has no name of its own in pay.
   - Direction, if this is a defect: Restore single level of abstraction: move the low-level steps into a named method, or move this call up to the caller.

## Limits

The review judges 3 qualities of the code: simplicity, from how people read the code; correctness, by the errors its design prevents and the paths its tests run; and performance, by the work it wastes.
The review does not find logic errors. A wrong tax formula is written exactly like a correct one, so reading the code cannot tell them apart.
The review does not judge speed. The one performance question it answers is whether the code moves data a known alternative avoids.
The review does not report what a compiler, a linter or a type checker reports, judged against the configuration the repository holds.
