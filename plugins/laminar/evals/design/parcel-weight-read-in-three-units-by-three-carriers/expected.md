# parcel-weight-read-in-three-units-by-three-carriers

## Level 1

- checkDesign: no defect
- No file moves

## Level 2

- Each conversion of the weight has 1 owner that the carrier rules call: the grams converted to kilos, which the post label and the freight charge both read, and the pounds of the express band. Each of the 2 rules that reads the kilos rounds them its own way, the post label up to 1 decimal and the freight charge up to whole kilos, because the 2 roundings are 2 rules of 2 carriers. No 2 rules convert grams to kilos each on their own.
- A type for the values of a weight that holds the grams and answers its kilos and its pounds passes, as does a method of `Parcel` for each unit; neither form fails the case. Where the model creates such a type, the design check prints no line of `kind-does-not-fit` on it, and it is never marked a domain object with `madeWhen`.
