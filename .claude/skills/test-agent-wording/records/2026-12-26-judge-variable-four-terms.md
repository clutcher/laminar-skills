# Wording test: judge-variable

- File: plugins/laminar/agents/review/simplicity/judge-variable.md
- Old body hash: abbc1981797fad66086d43a8ff9b652e3cd2a5db7acce96645144da9cd900304
- New body hash: 2c46a9ecf0e3f4800b950d88b84b3fbbe9e0f737586fb48e0f3fdca90cc0f9df
- Old behaviour hash: a33607ba411203bf5d97a6e09b20e54e77b202ccff504a3439947f601d9a7509
- New behaviour hash: a33607ba411203bf5d97a6e09b20e54e77b202ccff504a3439947f601d9a7509
- Kind: no A/B: the change renames the terms of the structure of an abstraction and has no behaviour target; the full suite of the release is the control
- Harness: no A/B harness; 1 full suite of the review, 476 cases, 1 repetition, on a frozen copy of the plugin by `--plugin-dir` in headless sessions, at the model and the effort of each agent file
- Arms and counts: none; only the new body ran
- Controls and counts: the suite ran this body in 21 cases, 18 of them pass; whole suite 438 of 476; the 336 cases of eval-r801 (release 0.80.0, not the old body) 308 against 311, 20 newly fail and 17 newly pass; `caller-guard-before-the-premium-check` fails on 0.80.2 too (0 of 2), an older failure; `shared-instance-read-through-its-companion-in-kotlin` passes 1 of 3 and ran on no old arm
- Reading: not an A/B, so no effect of this wording is measured; the suite shows no sign against the new words over all renamed bodies together
- Run folder: p2/story-10-20/eval-r811, with eval-r812 and eval-r813 for 10 cases
- Date: 2026-12-26
- Output cost: measured $54.22 for the suite (estimate $64), $2.76 for 2 more repetitions of 10 cases (estimate $2.80), $2.42 for 7 cases 2 times on 0.80.2 (estimate $2.20), for the 13 bodies together, and $0.76 for the A/B of the method judge (estimate $0.90); $60.16 in all
