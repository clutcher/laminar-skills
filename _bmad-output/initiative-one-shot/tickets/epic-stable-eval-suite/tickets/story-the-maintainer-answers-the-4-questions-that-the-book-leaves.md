---
id: 14
type: story
title: "The maintainer answers the 4 questions that the book leaves open"
parent: epic-stable-eval-suite
after: []
refined: false
hitl: true
risk: medium
---

# The maintainer answers the 4 questions that the book leaves open

## Description

The book does not settle 4 points on which 5 failing or changing cases rest. The maintainer rules each one, and the cases and the judge questions follow the ruling.

## Requirements

Verify: Done when each of the 4 rulings stands in the decisions record, each named case follows its ruling, and each judge that must learn the ruling has a story or a test of its wording.

## The 4 questions

### Question 1: must the name of a method say by which rule it chooses its result?

Open question: the body tries several sources in order and gives the first answer. Is the name fine?

```java
class DeliveryTime {
    int determineDays(Order order) {
        if (order.requestedDays() != null) {
            return order.requestedDays();
        }
        Integer usualDays = customerProfiles.findUsualDays(order.customerId());
        if (usualDays != null) {
            return usualDays;
        }
        return SHOP_DEFAULT_DAYS;
    }
}
```

- Option A: the name is fine. It predicts a number of days, the body gives it and changes nothing, and the order of the sources is what the name hides. The line of the case becomes a forbidden one.
- Option B: `determine` says as little as resolve or handle, so it is a Prediction Failure, and a name such as `chooseRequestedOrUsualDays` is due. The line stays, and the judge needs the question "Does the verb say more than that a result comes back?"
- The book never says whether a name for a result must also name the order in which the result is chosen.
- Case: `general-verb-over-a-precedence-rule`, which always fails.

### Question 2: is a call to another system a part of its own beside the services, or is it a service too?

Open question: is this folder clean?

```text
order/internal/service/OrderPlacingService.java
order/internal/remote/PaymentCheckService.java       (interface)
order/internal/remote/PaymentCheckHttpService.java   (calls the payment provider)
```

- Option A: `remote` and `service` are 2 parts, because 1 handles transport and the other runs the steps, as the book keeps `out/` apart from the services. The folder is clean, and the finding becomes a forbidden line.
- Option B: the check is a service by what it does, so `remote` is a detail of `service`, and a reader who looks for it opens the wrong folder. The line stays, and the judge needs the question "Would a reader look for what this folder holds inside the folder beside it?"
- Case: `remote-services-beside-the-service-folder`, which always fails. With option A, `remote-insurance-check-beside-the-rental-creation-service` must be read again too.

### Question 3: may 1 file named for the business stand beside files named for their kind of code?

Open question: are these 2 folders clean?

```text
order/                          order/
    Order.java                      model/
    OrderFacade.java                    Order.java
    OrderService.java                   OrderLine.java
    OrderRepository.java            ShippingCostEstimator.java
```

On the left, 3 names say what code they contain, and `Order` says only the business. On the right, `model/` says what code it contains, and the estimator says what it does.

- Option A: it depends on the reader, so both folders are borderline. The rule of the judge stays, and the 3 cases get the line `at most 1 at High confidence`.
- Option B: both folders are clean. The 3 cases stay, and the judge gets a bound: 1 inner abstraction that is alone for its part is no detail, also where it answers by the other choice. This must be measured on the 11 cases where the same rule finds what is expected.
- The report recommends option A: it costs no model run and no new clause, and the book shows both forms.
- Cases: `payroll-beside-its-facade-service-and-repository` and `quilt-pieces-in-a-model-folder`, which change their answer, and the clean twin `appointment-beside-its-facade-service-and-repository`.

### Question 4: is a result that holds the mails it sent, under the name of the act, a finding?

Open question: does the name `OrderCancellation` fit this record?

```java
public record OrderCancellation(OrderId orderId, Set<SentMail> sentMails) {}

OrderCancellation cancellation = orderCancellationService.cancelOrder(orderId);
boolean isCustomerInformed = cancellation.sentMails().contains(SentMail.CUSTOMER_CONFIRMATION);
```

- Option A: it is fine. The mail is a part of the act, and the set is the better form of DL-62. The case forbids both findings again, as it did until 2026-12-29, and the judge must learn that what an act caused is a part of the record of that act.
- Option B: it is a finding. The name says cancellation, and the record holds the outcome, so it is `OrderCancellationResult`. The case stays, and DL-62 gets a sentence that the set repairs the boolean and not the name.
- The report leans to option B. It does not make the judge stable by itself, because `sentMails` is as much a detail under the new name.
- Case: `cancel-answer-names-the-mails-it-sent`, which changes its answer.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/epic-stable-eval-suite.md
- source — local, not published — .workspace/reports/2026-12-30-always-failing-cases-by-the-book.md
- source — local, not published — .workspace/reports/2026-12-30-changing-cases-by-the-book.md

## Notes

- 2026-12-30 — Dropped: moved to 8.7, 8.11 and 8.12, by D526 (c). The maintainer answers each question when its judge is moved: question 4 in story 8.7, questions 2 and 3 in story 8.11, question 1 in story 8.12. This file keeps the full text of the 4 questions for these stories.
