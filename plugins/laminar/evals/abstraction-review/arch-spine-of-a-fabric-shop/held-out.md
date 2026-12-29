# arch-spine-of-a-fabric-shop

- Template: `arch-spine`
- Document: `document.md`
- Held-out part: the section `Structural seed and operations`, lines 150-156 of `document.md`. No tuning reads this file or these lines of the document.

## Expected

### H-E1. `design:/roll-labels`

- Check: Looped I/O
- Name: `Roll labels`
- Section: `Structural seed and operations`
- Lines: 155
- Claim: the job sends 1 request to the Fabric Service for each roll, which is about 120 requests for 1 delivery. The job already holds the list of the rolls, and the Fabric Service keeps all fabrics, so 1 request with the whole list gives the same names.
- Book: "a loop issues one I/O operation per item when a single batch operation would process all items at once"
- Maintainer: not confirmed yet

## Must not appear

### H-F1. `design:/evening-count`

- Check: Looped I/O
- Name: `Evening count`
- Section: `Structural seed and operations`
- Lines: 154
- Why simple: the job needs the length of every roll, and it reads all of them with 1 query. The comparison with the cuts of the day comes after that read, and the text names no request for each roll.
- Book: "replace N individual queries with one query that returns the same data"
- Maintainer: not confirmed yet
