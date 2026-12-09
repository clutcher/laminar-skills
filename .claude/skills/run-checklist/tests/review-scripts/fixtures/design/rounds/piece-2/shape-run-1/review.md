**Run** · shape mode, the shape model /tmp/laminar-review/piece-2/results/design-model.json · 13 file(s), 35 abstraction(s) · 35 abstraction(s) under review, 70 check(s), 6 finished with a finding, 64 finished with no finding (64 by a judge, 0 by the screen), 0 failed · findings: 4 kept (1 high, 2 moderate, 1 low), 0 to consider (0 in existing code), 2 rejected, 0 not verified, 0 dropped by the line check · run folder: /tmp/laminar-review/piece-2/results/shape-runs/1

**Scope** · filtered when the review was started · judges: simplicity-module, simplicity-class, simplicity-method · 100 judge calls planned, 35 in this run

The change created module `src/main/java/com/example/workshop/checkout`, module `src/main/java/com/example/workshop/invoicing/issuing`, class `WorkDone` and 12 more. It changed module `src/main/java/com/example/workshop`, module `src/main/java/com/example/workshop/invoicing`, class `OpenJobRequest` and 1 more, in 13 files.

## Simplicity

### Production code

1. Method `sendReadyToCollect` in `JobCheckout`
   - Prediction Failure: The name promises a ready-to-collect notice, but the signature takes a whole Invoice and the body sends its total too, which the name does not mention.
   - Direction: Encapsulate: change the code to do what the name says, or rename it where the code is right.
   - Confidence: Low.

2. Method `openJob` in `RepairDesk`
   - Prediction Failure: The name openJob predicts creating and keeping a job, but the body also sends the customer a message, an effect the name does not mention.
   - Unnamed Part Failure: Composing and sending the customer a confirmation message is not part of opening a job and sits among the parts with no name.
   - Directions:
     - Prediction Failure: Encapsulate: change the code to do what the name says, or rename it where the code is right.
     - Unnamed Part Failure: Restore single level of abstraction: move the low-level steps into a named method, or move this call up to the caller.
   - Confidence:
     - Prediction Failure: High
     - Unnamed Part Failure: Moderate. To confirm: Whether the desk treats customer confirmation as part of opening a job is not shown in this code.

3. Method `findCataloguePartsByPartNumber` in `JobInvoicing`
   - Unnamed Part Failure: Finding catalogue parts by part number includes a loop collecting part numbers from parts used, a detail with no name, plus a separate indexing loop.
   - Direction: Restore single level of abstraction: move the low-level steps into a named method, or move this call up to the caller.
   - Confidence: Moderate. To confirm: The author should say whether turning parts used into part numbers is part of finding catalogue parts by part number, or a separate step that deserves its own name, such as a partNumbersOf(partsUsed) step.

## Limits

The review judges 3 qualities of the code: simplicity, from how people read the code; correctness, by the errors its design prevents and the paths its tests run; and performance, by the work it wastes.
The review does not find logic errors. A wrong tax formula is written exactly like a correct one, so reading the code cannot tell them apart.
The review does not judge speed. The one performance question it answers is whether the code moves data a known alternative avoids.
The review does not report what a compiler, a linter or a type checker reports, judged against the configuration the repository holds.
