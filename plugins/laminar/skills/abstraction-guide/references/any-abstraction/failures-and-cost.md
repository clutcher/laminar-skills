# Failures and cost

Contents: 1. When something goes wrong · 2. What everybody expects · 3. What the work costs · 4. Fast enough · 5. How somebody knows that it is right

The book speaks of software here, so for any other abstraction each question is an *(extension)*. Follow 1 piece of work from its start to its end, and ask the questions of sections 1 and 3 each time it passes a boundary.

## 1. When something goes wrong

**When something goes wrong, does the one who waits for the result learn it?** Without that, the work goes on and "gives results that look right but are wrong." The book: "Such a wrong result costs far more to trace than a request that stops early with a clear message, which is why the fast stop is worth the interruption."

Write for each thing that can go wrong what the one who waits gets: where no answer comes, where something is missing, and where a request is refused. Then check that it claims nothing that did not happen, and gives no value that nobody knows. Where nobody waits, name who must learn it and how (a reading).

- A bakery cannot finish a wedding cake. *We cannot bring it, and this is why* is a true answer. A smaller cake with no word is not.
- An umbrella shop asks an address service whether an address exists. No answer comes, and the design marks the address as confirmed. The shop then sends to an address that nobody confirmed.
- Where a question got no answer or only a part of it, an empty list looks like a list with nothing to show, and a list or a number that lacks something looks complete. So decide for each gap whether the one who reads the answer must learn of it there (a reading).

**What a question could not get now is a gap, and what the one who was asked knows about the thing is data, also where it says no.** (not asked by the review) 3 cases look alike (a reading):

- **A gap.** The one who knows it did not answer, could not be reached, gave no access or answered without it. It is a gap too where the person who asks has no right to see the thing, because this no is about the person and not about the thing.
- **Data.** A book that is *out of print*, a well that nobody measured and a number that does not exist are data, because nothing failed.
- **An act with no answer** is *not known yet*, by section 2 of `acts.md`.

**Where does a gap stand?** (not asked by the review) A gap that is told names the thing that is missing, as far as the reader may know of it, and says why (a reading):

- Where the way of answering has a place of its own for what went wrong, the gap stands there. Nothing in the data carries it, and the design says that the reader looks there.
- Where there is no such place, the answer itself names the missing thing, with the reason beside its name. A printed list of measured rooms ends with *room 12: nobody had the key*. Where the data holds the thing, the reason stands with it.
- No empty entry in a list stands for a gap: the list holds only the things that came.

**Can the unusual case be a normal one?** (not asked by the review) An operation can be defined "so that the edge case became normal behavior." *Cancel the order* can mean that the order is canceled afterwards, so a second request is no error. An empty list where nothing matches is a normal result too. Do it only where the answer stays true (a reading).

## 2. What everybody expects

**What does everybody expect here that nobody wrote down?** (not asked by the review) "Other requirements are implicit: no one writes them down because everyone assumes they must be satisfied regardless of what tickets say." The book names safe data and unexpected input. A gift shop prints the greeting of a customer on a card, and the next customer must not see it. Ask it of the acts too: whoever can book a room may expect to update the booking, so ask (a reading).

## 3. What the work costs

**Does an answer carry only what the one who asks needs?** (not asked by the review) The driver of a flower shop needs an address and a time, and not the whole order with its prices. Where people need only the number of the parts, or 1 of them, section 2 of `owners.md` says what the answer gives.

**Does work over several things make 1 trip for each, where 1 trip takes all?** Plate by plate, a meal goes from the kitchen to the table in 8 walks, and with a tray in 1. So the plan of the kitchen has a place for the tray.

**Is the same thing fetched more than 1 time in 1 piece of work?** (not asked by the review) Then fetch it "once at the start and pass the result through". The same holds for a connection that costs much to make.

## 4. Fast enough

**Does somebody wait for this, or must it be ready at a fixed time?** (not asked by the review) Most work needs no number: "the threshold and measurement steps matter only when the result lands on a critical path." Where it does, ask those people for the number that is fast enough, because "These thresholds come from the business, from user research, and from the constraints of the deployment environment". The search answers within 300 milliseconds, or the list is ready before the shop opens. The number says "not only when code is fast enough but also when to stop optimizing." Without it, give up nothing for speed: no copy, no shortcut and no harder design. To take out waste needs no such number, by section 3 and by section 2 of `../software/failures-and-io.md` (a reading).

## 5. How somebody knows that it is right

**How will somebody know that the result is right?** (not asked by the review) A sound design can still give a wrong number, because "only running the code can judge whether the results are right." So write 1 or 2 cases with the result that you expect, such as a basket of 40 euros that pays 5 euros for the delivery (a reading).
