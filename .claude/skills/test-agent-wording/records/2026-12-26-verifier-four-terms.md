# Wording test: verifier

- File: plugins/laminar/agents/review/verifier.md
- Old body hash: 699efae5d05492108eb5e39439e15eef2cb5f95620f2b57181b77999f754afa9
- New body hash: 01b3014ad8e6eed5bd28d5e366d4dc77c779ff1a830ccff130366cb1f86c2a36
- Old behaviour hash: 5bee2ca99e06b734c34dbcb259c271db2739eb56ffb6add2c4bef77b7637cf8f
- New behaviour hash: 5bee2ca99e06b734c34dbcb259c271db2739eb56ffb6add2c4bef77b7637cf8f
- Kind: no A/B: the change renames the terms of the structure of an abstraction and has no behaviour target; the full suite of the release is the control
- Harness: no A/B harness; 1 full suite of the review, 476 cases, 1 repetition, on a frozen copy of the plugin by `--plugin-dir` in headless sessions, at the model and the effort of each agent file
- Arms and counts: none; only the new body ran
- Controls and counts: the suite ran this body in 63 cases, 61 of them pass; whole suite 438 of 476; the 336 cases of eval-r801 (release 0.80.0, not the old body) 308 against 311, 20 newly fail and 17 newly pass; `shared-instance-read-through-its-companion-in-kotlin` lowered a finding in the suite where eval-r801 rejected it (passes 1 of 3)
- Reading: not an A/B, so no effect of this wording is measured; the suite shows no sign against the new words over all renamed bodies together
- Run folder: p2/story-10-20/eval-r811, with eval-r812 and eval-r813 for 10 cases
- Date: 2026-12-26
- Output cost: measured $54.22 for the suite (estimate $64), $2.76 for 2 more repetitions of 10 cases (estimate $2.80), $2.42 for 7 cases 2 times on 0.80.2 (estimate $2.20), for the 13 bodies together, and $0.76 for the A/B of the method judge (estimate $0.90); $60.16 in all
