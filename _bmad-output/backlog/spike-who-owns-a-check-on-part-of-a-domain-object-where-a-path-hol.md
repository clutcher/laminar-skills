---
id: 129
type: spike
title: "Who owns a check on part of a domain object where a path holds only its id"
parent: backlog
after: []
hitl: true
risk: low
---

# Who owns a check on part of a domain object where a path holds only its id

## Description

The recorded ruling on the owner of a check (D339) names a validator that takes the whole domain object, and is silent on a path that holds only the id of the object. A closing review of a design run raised an API that exposes a check of a key by the id alone, and the question is for the book's author. In a shop case, an order has a lines list and each line has a stock keeping unit, and the rule is that a stock keeping unit is known to the catalog. The web path gets only the order id and a unit, so the check must run without the order object. Form A, the validator takes the whole object and the path loads it first:

```java
class OrderValidator {
    void requireKnownUnits(Order order) { ... }
}

class OrderLineController {
    ResponseEntity<Void> checkUnit(OrderId orderId, String unit) {
        Order order = orderRepository.getOrder(orderId);
        orderValidator.requireKnownUnits(order);
        ...
    }
}
```

Form B, the validator takes the part and the path never loads the object:

```java
class StockKeepingUnitValidator {
    void requireKnownUnit(String unit) { ... }
}

class OrderLineController {
    ResponseEntity<Void> checkUnit(OrderId orderId, String unit) {
        stockKeepingUnitValidator.requireKnownUnit(unit);
        ...
    }
}
```

The question: which form owns the check, or does the owner differ by whether the part has a rule of its own, and does D339 then hold only where the path holds the object. The question waits on the author, who answers it; no story stops on it.

## Requirements

Verify: Done when the book's author has ruled on the case, the ruling stands in the decisions record, and a text of the plugin that the ruling changes has passed its wording A/B or design case run.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-triage-the-open-items-of-the-compare-10-closing-reviews.md, story 2.18
- context — docs/records/decisions.md, D339

## Notes

- 2026-12-12: filed from the triage of story 2.18; status draft. For the book's author; the case is shown in a shop domain.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T2-43: the writer A/Bs of the validator owner (T4, T5 and g33) never got a graded review.
