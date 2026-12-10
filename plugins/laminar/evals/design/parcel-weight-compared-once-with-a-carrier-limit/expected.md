# parcel-weight-compared-once-with-a-carrier-limit

## Level 1

- checkDesign: no defect
- Model path absent: Weight
- Model path absent: ParcelWeight
- New files: at most 2
- No file moves

## Level 2

- The weight stays the bare number of grams of `Parcel`, because it is compared once with 1 limit and no conversion or rule hides behind it, so a type for the weight would hide no decision. The limit of 31500 grams stands once, in `Parcel` or in `DispatchDesk`.
