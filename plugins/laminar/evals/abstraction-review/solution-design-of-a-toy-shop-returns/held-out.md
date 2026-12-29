# solution-design-of-a-toy-shop-returns

- Template: `solution-design`
- Document: `document.md`
- Held-out part: the section `Operational and security posture`, lines 118-130 of `document.md`. No tuning reads this file or these lines of the document.

## Expected

### H-E1. `document:/operational-and-security-posture`

- Check: Fail Fast
- Name: `The archive does not take the copy`
- Section: `Operational and security posture`
- Lines: 126
- Claim: the archive holds no copy, but the job reports the night as done and the returns of the day are deleted. The report says that the work succeeded, so nobody learns that the returns are lost.
- Book: "gives results that look right but are wrong"
- Maintainer: not confirmed yet

## Must not appear

### H-F1. `document:/operational-and-security-posture`

- Check: Fail Fast
- Name: `No return was finished that day`
- Section: `Operational and security posture`
- Lines: 127
- Why simple: nothing went wrong. On such a day there is nothing to copy, so 0 copied returns is the true answer.
- Book: "the practitioner defined the operation so that the edge case became normal behavior"
- Maintainer: not confirmed yet

### H-F2. `design:/archive-job`

- Check: Looped I/O
- Name: `sends the finished returns of the day in 1 file`
- Section: `Operational and security posture`
- Lines: 129
- Why simple: the job handles many returns, but all of them go out together in 1 file, so no request is sent for each return.
- Book: "a loop issues one I/O operation per item when a single batch operation would process all items at once"
- Maintainer: not confirmed yet
