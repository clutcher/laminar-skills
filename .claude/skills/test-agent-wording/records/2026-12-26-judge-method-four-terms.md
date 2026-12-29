# Wording test: judge-method

- File: plugins/laminar/agents/review/simplicity/judge-method.md
- Old body hash: 954a0f038bdc1e363c47722a90642e73778ca1022c3ee50b652bcc2b8938006c
- New body hash: ead1f8d5d62b8724b9bd8d3b8d00ecff27b67f93a0d94bd1b777171540ea978d
- Old behaviour hash: 392b70d8f7c712a9e74139f79d8d5e1e7478b1928b2d106ef5e25b1ae690ae1b
- New behaviour hash: 392b70d8f7c712a9e74139f79d8d5e1e7478b1928b2d106ef5e25b1ae690ae1b
- Kind: A/B, targets only; the suite of the release is the control
- Harness: 3 copies of the plugin, each loaded by `--plugin-dir` in its own headless session, the 3 sessions at once; each session asks `review-judge-simplicity-method` 10 times on the same message (the code under review of `CartPricingService#recalculateCartEntryPrice` of `query-name-that-also-saves`), with the production schema, Sonnet at low effort; not the harness F4a
- Arms and counts: extra Prediction Failure on 10 judge calls: old (0.80.2) 7; new 7; new with `the inner call` restored 7
- Controls and counts: the suite ran this body in 80 cases, 71 of them pass; whole suite 438 of 476; the 336 cases of eval-r801 (release 0.80.0, not the old body) 308 against 311, 20 newly fail and 17 newly pass; `query-name-that-also-saves` brings its extra finding in 7 of 10 judge calls on the old body and 7 of 10 on the new one; `confirmation-built-from-private-helpers` fails on 0.80.2 too (0 of 2), an older failure; `four-nested-checks-around-an-action` passes 2 of 3 and ran on no old arm
- Reading: no effect of the new words on this line (7, 7 and 7 of 10, against a rule set before the run of 4 or more apart), so the body stays; departures from section 4 of the skill: 10 calls per arm in place of 12, 1 target line and no line of a clean case
- Run folder: p2/story-10-20, the sessions ab-old, ab-frozen and ab-restored; the suite in eval-r811
- Date: 2026-12-26
- Arm body hashes (sha256, frontmatter stripped): old (0.80.2) 954a0f038bdc1e363c47722a90642e73778ca1022c3ee50b652bcc2b8938006c; new ead1f8d5d62b8724b9bd8d3b8d00ecff27b67f93a0d94bd1b777171540ea978d; new with `the inner call` restored 8e194b615b9135726cb504eb77c40c5fff94a8f761fb48ff83f35485294a35ef
- Output cost: measured $54.22 for the suite (estimate $64), $2.76 for 2 more repetitions of 10 cases (estimate $2.80), $2.42 for 7 cases 2 times on 0.80.2 (estimate $2.20), for the 13 bodies together, and $0.76 for the A/B of the method judge (estimate $0.90); $60.16 in all
