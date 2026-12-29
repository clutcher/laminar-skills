# Wording test: judge-class-inner-abstractions

- File: plugins/laminar/agents/review/simplicity/judge-class-inner-abstractions.md
- Old body hash: 38eac5bf9c64392ab9bda6bccf3b99268a0811d0a99df7656e83a7a8f154dbb4
- New body hash: 1db418563cc2ff7fa2d6b6efc64f29cb534bd817a92bf922689d98911ce4609c
- Old behaviour hash: 392b70d8f7c712a9e74139f79d8d5e1e7478b1928b2d106ef5e25b1ae690ae1b
- New behaviour hash: 392b70d8f7c712a9e74139f79d8d5e1e7478b1928b2d106ef5e25b1ae690ae1b
- Kind: no A/B: the change renames the terms of the structure of an abstraction and has no behaviour target; the full suite of the release is the control
- Harness: no A/B harness; 1 full suite of the review, 476 cases, 1 repetition, on a frozen copy of the plugin by `--plugin-dir` in headless sessions, at the model and the effort of each agent file
- Arms and counts: none; only the new body ran
- Controls and counts: the suite ran this body in 104 cases, 93 of them pass; whole suite 438 of 476; the 336 cases of eval-r801 (release 0.80.0, not the old body) 308 against 311, 20 newly fail and 17 newly pass; `partner-code-among-order-status-values` fails on 0.80.2 too (0 of 2); `air-shipping-rule-on-the-product` passes 2 of 2 and `data-named-type-books-carriers` 1 of 2 on 0.80.2 and both 0 of 3 on the new plugin, each through the class judge, whose body did not change, so neither is decided and neither is traced to this body
- Reading: not an A/B, so no effect of this wording is measured; the suite shows no sign against the new words over all renamed bodies together
- Run folder: p2/story-10-20/eval-r811, with eval-r812 and eval-r813 for 10 cases
- Date: 2026-12-26
- Output cost: measured $54.22 for the suite (estimate $64), $2.76 for 2 more repetitions of 10 cases (estimate $2.80), $2.42 for 7 cases 2 times on 0.80.2 (estimate $2.20), for the 13 bodies together, and $0.76 for the A/B of the method judge (estimate $0.90); $60.16 in all
