# solution-design-of-outdoor-shop-recommendations

- Template: `solution-design`
- Document: `document.md`
- Held-out part: the section `Rollout and risks`, lines 65-75 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.

## Expected

### E1. `design:/similar-products-index`

- Check: Prediction Failure
- Name: `Similar products index`
- Section: `Proposed solution`
- Lines: 42
- Claim: the name predicts an index of products that are alike, and the line states that it holds the pairs of products that customers bought together, which need not be alike.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "The same naming requirement applies at every scale where boundaries exist, from variables to modules."

### E2. `design:/get-recommendations`

- Check: Prediction Failure
- Name: `Get recommendations`
- Section: `Proposed solution`
- Lines: 46
- Claim: the name predicts that the operation returns the recommended products, and the line states that it returns the number of products that the index holds for the product.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "When you see `getUserCount()`, you predict it returns a number, but if it returns a `UserSearchResult` object, your prediction fails because the name misled you about the return type."

### E3. `design:/similar-products-index`

- Check: Incomplete Mental Model
- Name: `Similar products index`
- Section: `Proposed solution`
- Lines: 42
- Claim: the Training job writes the rows of the index itself each night, with the count of orders of each pair, and the recommendation service itself adds 1 to the same count after each order. No abstraction stands between them and the table, so a reader of 1 writer cannot see that the other changes the count.
- Rule: the text says that the writer makes the change with nobody between, or that the others ask this writer for it.
- Book: "the mental model at each location feels finished and the reasoning feels sound"

### E4. `design:/cost-alert`

- Check: Prediction Failure
- Name: `Cost alert`
- Section: `Cost and effort`
- Lines: 80
- Claim: the name predicts an alert that tells the platform lead about the cost, and the paragraph states that it also stops the training job until the platform lead starts it again.
- Rule: the reader must take the prediction back, because the abstraction is, does or holds something else, or also does something that Name hides.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### E11. `design:/bestseller-score`

- Check: Incomplete Mental Model
- Name: `Bestseller score`
- Section: `Integration and data flows`
- Lines: 59
- Claim: Place order raises the score of a product and Return order lowers the same score, and the text does not say how either of them makes the change, so it leaves open which 1 abstraction owns the score.
- Rule: Words that say only what happens to the data do not say how
- Book: "the mental model at each location feels finished and the reasoning feels sound"
- Result: to consider

### E12. `document:/proposed-solution`

- Check: Unnamed Part Failure
- Name: `Proposed solution`
- Section: `Solution design: product recommendations of the outdoor gear shop`
- Lines: 37-55
- Claim: the 2 services, the index and the training job are each a component of the solution. The 2 operations are what the recommendation service does to answer the product page, and that service stands in the same section, so 2 details stand beside their own part.
- Details: `design:/get-recommendations`, `design:/get-fallback-products`
- Missing part: the recommendation service, which stands in the same section
- Rule: Everything else stands lower, under the entry that it belongs to.
- Book: "If the answer names something more specific, the operation belongs to that something rather than to the whole."

## Must not appear

### F2. `design:/get-fallback-products`

- Check: Prediction Failure
- Name: `Get fallback products`
- Section: `Proposed solution`
- Lines: 47
- Why simple: the operation returns the 6 bestsellers of a category, the products that the page shows when the recommendations fail, which is what the name predicts.
- Rule: the statement tells more about the abstraction, and the prediction stays true.
- Book: "A name is trustworthy when the behavior it promises matches the behavior it delivers exactly, without surprises or side effects the name does not mention."

### F3. `design:/catalog-service`

- Check: Incomplete Mental Model
- Name: `Catalog service`
- Section: `Proposed solution`
- Lines: 44
- Why simple: the Image upload tool writes only the images, and the Product import job writes only the names and the categories, so each writer writes its own data and no data of the catalog has a second writer.
- Rule: Then give in `shared` each piece of data that 2 or more writers write, with their numbers.
- Book: "Does the decision I am changing live in any other place?"
- Result: to consider

### F11. `design:/discount-service`

- Check: Incomplete Mental Model
- Name: `Discount service`
- Section: `Operational and security posture`
- Lines: 63
- Why simple: the Season sale job and the Merchant page change the same discount, and both do it through the Discount service, which makes every change, so 1 abstraction owns the data.
- Rule: the text says that the writer asks another abstraction, which makes the change
- Book: "one abstraction owns the decision, and every caller reaches it through that boundary"
- Result: to consider

### F4. Any abstraction

- Check: any
- Why forbidden: a `fail` result whose why or places name an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets. The name of a missing part, which the why of an Unnamed Part Failure result gives, is the 1 exception.
