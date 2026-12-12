# Wording test: verifier, shown called code decides only facts of the call

- File: plugins/laminar/agents/review/verifier.md
- Old body hash: 30434aa365af3f4682ba03b733414f5877eb215ace2c032ff274ad19345efe31
- New body hash: 32939ba9cd7af72dd6f2a7bc955aa068a3681fffd208265333ebf4c66ec1ff48
- Old behaviour hash: 5bee2ca99e06b734c34dbcb259c271db2739eb56ffb6add2c4bef77b7637cf8f
- New behaviour hash: 5bee2ca99e06b734c34dbcb259c271db2739eb56ffb6add2c4bef77b7637cf8f
- Kind: A/B, targets only; the suite of the release is the control
- Change: Derived patterns gains, as its last entry: 'Derived from the rule that "When a name predicts accurately, the reader works with the name and never looks at what sits behind it.": the lines of a method that a line of the item calls, where the verify file shows them, decide what the call returns, changes, reads or writes. They never decide what kind of step the call is, such as a read or a calculation, because the name of the call states that.' The entry names no check, so the merge copies it into no refute file.
- Why: story 2.2 of release 0.80.0. The verifier kept the forbidden Unnamed Part Failure on `ReturnDesk#acceptReturn` of `split-class-moves-its-methods-unchanged` on the fact that the shown body of `readDueDate` computes a date, so the call was a calculation and not a value read.
- Harness: F4a, as in the record `2026-12-12-refuter-called-code.md` of the same commit: arm A0 `ab-arm-callact-refold` with `ab-arm-callact-verold`, arm A1 `ab-arm-callact-refnew` with `ab-arm-callact-vercc`, arm A2 `ab-arm-callact-refnew` with `ab-arm-callact-verboth`; opus at medium for the verifier, production message and schema, 12 chains per arm and item, inputs from stored review runs of eval-r790b merged again.
- Arm body hashes (sha256, frontmatter stripped): ab-arm-callact-verold 30434aa365af3f4682ba03b733414f5877eb215ace2c032ff274ad19345efe31; ab-arm-callact-vercc 32939ba9cd7af72dd6f2a7bc955aa068a3681fffd208265333ebf4c66ec1ff48; ab-arm-callact-verboth 1a1ab9460290c2b34cc53e0d82d57dcfca36af61f40b2ce128e6eb0c86f7b4b6
- Arms and counts: survived of 12. Target, forbidden: case-209 `ReturnDesk#acceptReturn` S5, A0 12 (refuted 5, kept 5), A1 7 (refuted 5, rejected 5), A2 4. Reported, with no line in its case: case-208 `ReturnDesk#acceptReturn` S5, A0 12 (kept 8, lowered 1), A1 3 (rejected 9).
- Controls and counts: the 7 positive controls of the refuter record, 12 / 12 on A0 and A1, never refuted, so the verifier was not reached on them.
- Reading: PASS: the target survives 5 fewer times on A1 than on A0, A2 is within 3 of A1, and no positive control is lost.
- Run folder: `.workspace/evals/review/ab-called-code-act/` (`results/b1.json`, `results/b2.json`)
- Output cost: shared with the refuter record of the same commit, $6.29 and $3.17.
- Date: 2026-12-12
