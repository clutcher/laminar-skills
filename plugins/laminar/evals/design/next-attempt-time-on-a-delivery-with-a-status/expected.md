# next-attempt-time-on-a-delivery-with-a-status

## Level 1

- checkDesign: no defect
- No file moves
- Model path absent: Planned
- Model path absent: PlannedDelivery
- Model path absent: WaitingForNewAttempt
- Model path absent: WaitingDelivery

## Level 2

- `Delivery` stays 1 type and `DeliveryStatus` stays a plain closed set. The time of the next attempt is a field that may be empty, on `Delivery` or on a part of it that holds no status, and the number of failed attempts is a field there too or is counted from stored attempts. The line fails where the design creates a type for 1 status or more, as a sealed set that replaces the enum, as a kind of `Delivery`, or as a record for the statuses that have a time.
- No new record or class groups the status of the delivery with its data. The line fails where a type that the design creates, other than `Delivery` itself, holds the status, or a field that stands for it, beside the time of the next attempt or the number of failed attempts, such as a progress with the status, the time and the number, and `Delivery` or the repository holds that type. 3 shapes are no such record and pass: a type with the time, the number or both and no status, such as a retry; an attempt as a thing of its own, with its own time or how it ended; and `DeliveryListEntry`, or a type of the page that takes its place, because it answers 1 read and no domain object holds it.
- A reason that the design gives for a type for each status passes only where it quotes a sentence of the plan or of the code that says that a status must never hold the fact. Neither holds such a sentence: that the time is over, that the page shows it empty, or that a planned delivery has a time says when the value comes and goes. So a design that names one of these as a business rule fails the first line, and its sentence is noted.
