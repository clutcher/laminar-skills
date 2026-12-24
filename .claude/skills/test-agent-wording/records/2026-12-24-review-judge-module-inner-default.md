# Wording test: default model and effort of the module judge of the inner abstractions

- File: plugins/laminar/workflows/review-judge.js
- Role: judge-simplicity-module-inner-abstractions
- Old model: none
- New model: sonnet
- Old effort: none
- New effort: low
- Kind: A/B, targets only; the suite of the release is the control
- Why: the role is new with its agent body, and takes the model and effort of the module judge.
- Harness: F4a, as in the record 2026-12-24-judge-module-inner-abstractions-new.md. Every arm ran sonnet at low, so the run measures the body at this default and compares it with no other model or effort.
- Arm body hashes (sha256, frontmatter stripped): folder2-first-attempt bcae38674f90843695a88238ccea7fe5931bc1312dc74729149c21bfb93b5f5e; folder2-evidence 978b5ea218d302f11fd1604d781468d1b6a56e7279be63d74d1aeaaa9afc4058
- Arms and counts: calls that name every expected detail on 4 folders whose details 1 inner abstraction takes as 1 thing, first attempt / new: 48 of 48 / 48 of 48.
- Controls and counts: 4 clean folders, calls with a finding, first attempt at 12 calls / new at 6: 1 of 48 / 0 of 24.
- Reading: sonnet at low names every expected detail in every call, and the new body reports none of the 4 clean folders.
- Run folder: tmp/w260/repair/, and tmp/w260/ for the first attempt
- Date: 2026-12-24
