# delivery-window-on-the-packing-list-and-the-tracking-page

## Level 1

- checkDesign: no defect

## Level 2

- The design says that `Shipment` and `Consignment` stand for 1 thing: 2 names promise 2 things, and the shop has 1 shipment. It says so in the model, such as in a decision, a question or the steps that leave 1 type. The line fails where the design takes both types as given and is silent on them.
- The chosen part of the day is a fact of the shipment and stands as a field in 1 type that the shop stores. The line fails where `Shipment` and `Consignment` both gain it, and where a new type holds the id of the shipment with it.
- The model adds no further type that stands for the shipment, such as 1 named for the packing list that the store fills. A type that only carries an answer across an edge, and is named for that answer, passes.
- Any form of the fix passes: the design may leave 1 of the 2 types, or keep both for now with the open question and the fact in 1 of them.
