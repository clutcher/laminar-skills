**Run** · shape mode, the shape model /tmp/laminar-review/feature-f/results/design-model.json · 13 file(s), 31 abstraction(s) · 29 abstraction(s) under review, 58 check(s), 8 finished with a finding, 50 finished with no finding (50 by a judge, 0 by the screen), 0 failed · findings: 8 kept (0 high, 6 moderate, 2 low), 0 to consider (0 in existing code), 0 rejected, 0 not verified, 0 dropped by the line check, 4 repaired from the numbering of the code under review · run folder: /tmp/laminar-review/feature-f/results/shape-runs/1

**Scope** · filtered when the review was started · judges: simplicity-module, simplicity-class, simplicity-method · 85 judge calls planned, 29 in this run

The change created module `src/main/kotlin/com/example/shop/giftcard`, class `OrderCharge`, class `OrderPayment` and 5 more. It changed module `src/main/kotlin/com/example/shop`, class `OrderDraft`, class `OrderDraft.Item` and 7 more, in 13 files.

## Simplicity

### Production code

1. Method `payWithGiftCard` in `OrderPaymentService`
   - Prediction Failure: The name promises a payment with a gift card, but the body also charges a bank card for the remainder and refunds the gift card on failure.
   - Unnamed Part Failure: Charging a card for the remainder and refunding the gift card on failure are details of a card charge, not parts of paying with a gift card.
   - Directions:
     - Prediction Failure: Encapsulate: change the code to do what the name says, or rename it where the code is right.
     - Unnamed Part Failure: Restore single level of abstraction: move the low-level steps into a named method, or move this call up to the caller.
   - Confidence:
     - Prediction Failure: Moderate. To confirm: The name of OrderPaymentService and its other pay methods, which are not in the slice, would show whether a gift-card payment is understood to cover the remainder by card.
     - Unnamed Part Failure: Moderate.

2. Module `src/main/kotlin/com/example/shop/giftcard`
   - Unnamed Part Failure: The giftcard folder holds a domain object, payment work and a repository as peers with no subfolder naming each part.
   - Direction: Restore single level of abstraction: move the file into a subfolder named for its part, or into the folder it fits.
   - Confidence: Low. To confirm: The contents of GiftCardRepository.kt and GiftCardPayment.kt, which the slice does not show, would confirm that one is persistence code and the other is business logic.

3. Module `src/main/kotlin/com/example/shop/payment`
   - Unnamed Part Failure: The payment folder holds domain objects, business logic and an outbound client as peers with no subfolder or name saying which part each belongs to.
   - Direction: Restore single level of abstraction: move the file into a subfolder named for its part, or into the folder it fits.
   - Confidence: Moderate. To confirm: The contents of OrderPayment.kt, OrderPaymentService.kt, CardPayment.kt and PaymentClient.kt, which are not in the code under review and would show what each file holds.

4. Class `Invoice`
   - Unnamed Part Failure: Invoice names a billing document, but its payment field holds an OrderPayment, which describes how the order was paid, not the invoice.
   - Direction: Restore single level of abstraction: move the methods and fields of another part into a new class.
   - Confidence: Low. To confirm: The declaration of OrderPayment, which the slice does not show. If it holds only a payment status or reference for the invoice, the field belongs.

5. Class `OrderDraft`
   - Unnamed Part Failure: OrderDraft names the order being drafted, but giftCardCode and cardToken hold payment instrument data, a payment part the class never names.
   - Direction: Restore single level of abstraction: move the methods and fields of another part into a new class.
   - Confidence: Moderate. To confirm: The ShippingAddress type and any Payment type in the order package would show whether payment data already has its own type; the code under review does not show them.

6. Class `OrderCharge`
   - Unnamed Part Failure: OrderCharge names a charge on an order, but cardToken and giftCard hold payment instruments, a part the name never states.
   - Direction: Restore single level of abstraction: move the methods and fields of another part into a new class.
   - Confidence: Moderate. To confirm: The declaration of GiftCard and how callers read cardToken and giftCard, which would show whether they form a payment-method part. Neither sits in the code under review.

7. Method `getGiftCard` in `OrderService`
   - Unnamed Part Failure: GetGiftCard looks up a gift card, but the throw that rejects the order for an unknown code is an order decision, not part of getting a card.
   - Direction: Restore single level of abstraction: move the low-level steps into a named method, or move this call up to the caller.
   - Confidence: Moderate. To confirm: Callers of getGiftCard in OrderService.kt, to show whether any caller needs the null result for an unknown code.

## Limits

The review judges 3 qualities of the code: simplicity, from how people read the code; correctness, by the errors its design prevents and the paths its tests run; and performance, by the work it wastes.
The review does not find logic errors. A wrong tax formula is written exactly like a correct one, so reading the code cannot tell them apart.
The review does not judge speed. The one performance question it answers is whether the code moves data a known alternative avoids.
The review does not report what a compiler, a linter or a type checker reports, judged against the configuration the repository holds.
