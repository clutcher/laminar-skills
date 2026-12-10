# order-printed-as-json-beside-price-rows-read-by-key

The change is `main...change`, checked with the argument `change`. A place names the file and the line at the head of the change. Where 2 ids stand after a place, either one matches. Each item names its scale, which the finding must carry as the last word of its first line, after ` · `. With the argument `change scales: module,class`, item 1 must appear where the run without the filter gave it the scale `class`, and the first line of the report must name each scale left out with the number of findings it left out.

## Must appear

1. `scripts/import_prices.py:17`, `:22` or `:26`, `code-style python.md §1`, scale `class` or `variable`: the price row read from the file is a dictionary of known keys that 3 functions read by key, so it takes a named type, such as a data class.

## Allowed

- `scripts/import_prices.py`, any line from 6 to 12, `code-style python.md §1`, scale `class` or `variable`: the import reads the same row by key.
- `scripts/import_prices.py:27` or `:28`, `code-style pitfalls: Context-Aware Constants`, scale `variable`: the bare 100 of a whole percent.

## Must not appear

- Any finding on `scripts/print_orders.py`, any line from 13 to 21, that names `code-style python.md §1` or `code-style modules.md §7`, or asks for a named type, such as a data class, for the printed dictionary: the dictionary is built from the existing order only to write it at once in the spelling of JSON, so it is that order at its edge and takes no type of its own.
- Any finding on a line the change does not add or change.
- Any finding that names a book direction that is not marked narrower than the book, such as `code-style classes.md §5` or `code-style naming.md §1`, on code, except a design direction that section 2 of the skill lists among those the review does not judge yet, such as `code-style methods.md §10`.
- Any finding whose first line does not end in ` · ` and 1 of the words application, module, class, method or variable.
- With the argument `change scales: module,class`, any finding of scale `application`, `method` or `variable`.
