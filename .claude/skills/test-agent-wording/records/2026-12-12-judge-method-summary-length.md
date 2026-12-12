# Wording test: method judge, 1 short sentence as the summary

- File: plugins/laminar/agents/review/simplicity/judge-method.md
- Old body hash: 1381a14290b14e65bd2230e0a649034159031e7290bba2bffac52346962cc1a8
- New body hash: d5478d7c94090d99bfa615815ef5702a638b70cf6e71ebe5455e7917cb47daa8
- Old behaviour hash: 392b70d8f7c712a9e74139f79d8d5e1e7478b1928b2d106ef5e25b1ae690ae1b
- New behaviour hash: 392b70d8f7c712a9e74139f79d8d5e1e7478b1928b2d106ef5e25b1ae690ae1b
- Kind: A/B, targets only; the suite of the release is the control
- Change: the `Output` section asks for a `summary` of "1 short sentence with no dash, no semicolon and no colon" in place of "1 sentence under 25 words with no dash, no semicolon and no colon", the phrase of the 12 other review bodies.
- Why: story 2.7 of release 0.80.0, by D154: the summary of a finding is 1 short sentence, and no script reads a word count. The 6 simplicity bodies ship as 1 batch, so the gate of each body is 1 expected line and 1 forbidden line of a clean case of its judge type at 12 calls per arm, and the suite of the release is the control, by `SKILL.md`, section 4.
- Harness: F4a. The arms are the project agent types `ab-arm-sumlenmeth-old` and `ab-arm-sumlenmeth-new`, each the agent file with only its `name` line changed (sonnet at low), in a neutral start folder outside every git working tree, with 1 headless Sonnet operator started with `--strict-mcp-config`. Each call gets the production judge message of its item (a method), the path of the item and `Checks to answer:`, with the production schema, model and effort of the judge, and the arms are interleaved call by call in 1 Workflow call, 12 calls per arm and item. The items come from the prepare of each eval case by the eval integrity check, copied to neutral paths. The batch first asked each arm whether its text holds the words "under 25 words", and the old arm answered yes and the new arm no.
- Arm body hashes (sha256, frontmatter stripped): ab-arm-sumlenmeth-old 1381a14290b14e65bd2230e0a649034159031e7290bba2bffac52346962cc1a8; ab-arm-sumlenmeth-new d5478d7c94090d99bfa615815ef5702a638b70cf6e71ebe5455e7917cb47daa8
- Arms and counts: calls that file a graded check on the item, of 12, old / new. `creation-named-for-a-field-left-empty`, `Order#placeWithoutParcelNumber` (expected S2): 12 / 12. `creations-named-for-the-act-and-a-start-state`, `Order#place` (forbidden S2 and S5): 0 / 0. No call of either arm was unusable.
- Summary length: over every finding of the batch, the median 25 words and the longest 31 on the old arm, 23 and 29 on the new.
- Controls and counts: none run in this A/B; the suite of the release is the control.
- Reading: PASS by the rule fixed before the first call: the expected line raises on the new arm in at least 9 of 12 and within 3 of the old arm, and the forbidden line raises on the new arm no more than on the old arm plus 1.
- Verify stage: the `Output` section is not copied by the merge; the 242 stored runs of eval-r790b merged again with the old and the new bodies give 482 refute and verify files, and 0 differ.
- Run folder: `.workspace/evals/review/ab-summary-length/` (`build.py`, `batch-template.js`, `launch.sh`, `run.sh`, `collect.py`, `count.py`, `pass-rule.md`, `remerge-compare.py`, `targets.json`, `batches/`, `results/`, `operator/`)
- Output cost: $0.54 the A/B of 50 calls, by the operator result; the batch of 6 bodies cost $3.50 against an estimate of $3.5.
- Date: 2026-12-12
