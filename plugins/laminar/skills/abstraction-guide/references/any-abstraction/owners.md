# Owners

Contents: 1. 1 owner for each decision · 2. 1 record of each fact · 3. Rules that only look alike

A decision with 2 homes is the failure that the book ranks first, "because nothing signals to the reader that information is missing". Somebody changes 1 home, is sure of the change, and does not know of the other.

## 1. 1 owner for each decision

**Which 1 abstraction decides this?** Write its name beside each rule, limit and price, or 1 time for all that it owns. "The fix is encapsulation: one abstraction owns the decision, and every caller reaches it through that boundary." Then "the abstraction ensures the decision has one home, so the model is complete without searching." The plan of a kitchen says that the ceiling hangs at 2.50 meters, and the plan of the electrician says 2.40. The section *Heights* owns it, and both plans take it from there. Where 2 places give different answers for the same case, first decide which one is right. Where your text says a rule again for its reader, name the owner beside it (a reading).

**Where does the same rule stand again, so that it is easy to miss?** Take each rule of your draft and look for these (a reading):

- **A selection.** The page, the search and the nightly export of a wine shop each select the wines with a price, a stock and a release date in the past. That is the rule *can be bought*, written 3 times. Let 1 abstraction answer it.
- **A choice by the one who asks.** The product page and `Checkout` each read all prices of a product. The page picks the newest and `Checkout` the lowest. Let `PriceService` answer which one holds.
- **A condition on a status.** A page offers a change while the delivery is *planned*. On the last day `Delivery` refuses it, because the rule has moved and its copy has not. So let the page offer the change with no condition of its own. `Delivery` decides at the act and refuses with the reason.

Its answer can travel with the data, or come for many things at once, so not every part must ask the owner by itself (a reading).

**Do 2 parts each know half of the rule?** (not asked by the review) Let 1 abstraction decide, and let the other give only its fact (a reading). A dance school cancels a course with fewer than 4 people. `Courses` gets the count from `Bookings`, directly or by a workflow above both, and the number 4 stands only in `Courses`.

**If this rule changes tomorrow, who has to change?** (not asked by the review) Where another part must change its own form of the rule, a copy is left. Ask it again after you divide a part, because an extraction "can leave the same decision duplicated in dozens of places".

**Does a part that only shows or passes on data decide something about the business?** A business rule settles what people pay, get, may do or must do. The outer parts of an example in the book "only translate, never decide". The page decides that a refusal is red, and never that an order below 15 euros is refused. A right that needs the state of the business, such as who bought the order, is a business rule too (a reading).

**Is an act offered that is then refused?** (not asked by the review) The owner decides at the act in each case and refuses with the reason, so no yes or no beside the thing says whether the act is open. The design can show before the act what people can choose from, such as the open days of a delivery. That costs work, so choose it on purpose. Where all who get the thing can choose the same, the choice stands on the thing. Where it depends on who asks what this person can choose, the choice stands beside the thing, and 1 question answers it for all things that the page shows (a reading).

## 2. 1 record of each fact

**Can a second record disagree with this one?** *(extension)* (not asked by the review) Ask it of each status, date and amount that you store or show. 1 owner gives consistency, "because no other place holds a copy that can disagree".

**What repeats the parts of a thing needs a reason of performance that the design names.** (not asked by the review) This holds for a count of the parts, and for 1 part that is picked out and stands a second time beside them. By default there is neither, because the reader finds both at the parts (a reading):

- **The reason** is that people need only the number or only this 1 part, and all parts would be loaded for it, or read through on paper. The book calls this excess retrieval, where "the code retrieves more data than the operation needs across an I/O boundary", and it needs no measurement. This holds for a number that the answer shows. A count that is stored beside the parts is a copy, by section 2 of `../software/failures-and-io.md`. An overview of 200 choirs shows how many singers each choir has, and no singer. Where there is such an answer without the parts, the number or the picked part stands there. Where the reader of a schema chooses the fields, both can stand on 1 type, and the design still names the reason.
- **Without this reason**, the count is left out. A picked part is marked on the part itself, with a category and not with a yes or no: the leader of a choir is 1 of its singers, so each singer has a role, such as *leader* or *soloist*, and the owner refuses a second *leader*. That a rule or a person chooses this part is no reason of performance.
- **A search repeats nothing.** Where somebody looks for things and gets only 1 part of a long list, nobody can count there how many fit in all. Section 2 of `../software/operations.md` says where this number stands.

**Could 2 readers of the same parts give 2 answers?** (not asked by the review) Then a rule decides, and 1 owner gives the answer. 2 of the 3 chairs of an order are delivered. 1 page calls the order *complete*, and the next one does not. A total after a discount is such an answer too (a reading).

**Do 2 parts keep the same progress?** *(extension)* (not asked by the review) Look for 2 statuses that move together. In a furniture shop, `Orders` stores *in production*, *on the way* and *delivered*, and `Workshop` stores *building*, *sent* and *arrived*. Each step must now be written 2 times, and 1 lost message makes both disagree. Let `Orders` end at *handed to the workshop*, and ask `Workshop` for the state of the chair. A copy needs a reason that you can name, such as a list that must work while `Workshop` is down, and only answers of `Workshop` change it (a reading). At home, a family that keeps its dates on the kitchen calendar and in a phone has the same problem.

**Is it a promise, or how it is now?** (not asked by the review) 2 facts can hold the same value today. The price on a paid order is what this customer agreed to, and the price in the catalog is what the next one pays (a reading).

## 3. Rules that only look alike

**Would the business change these 2 rules together?** (not asked by the review) Where it would not, keep them apart, because "unrelated business rules must not share one abstraction even when their code looks identical". A wine shop gives 10% for loyalty and 10% for 12 bottles. A change of the first leaves the second as it is. 2 cases of 1 rule are no 2 rules: the delivery cost inside the country and abroad has 1 owner, as long as the business decides both together (a reading).
