# hired-tool-taken-back-at-the-counter

## Level 1

- checkDesign: no defect
- Model path absent: ReturnedRental
- No file moves

## Level 2

- The day the tool came back and its condition stay with the rental: as fields of `Rental` that may be empty, with a closed set of the conditions good and damaged, or as 1 field of `Rental` that may be empty and holds a part with the day and the condition, such as a tool return, because the business treats the return as 1 whole. The line fails where the model adds a type named for a rental in 1 of its states, such as a returned rental, or a type that holds the rental or its id with the day it came back.
- The refusal of a second take-back stands where the act happens, in `Rental` for its own transition or in `RentalCounterService`, and adds no type.
- The list for the workshop reads the condition of the rentals that came back, and no flag beside the condition says whether the tool is damaged.
