# Wording test: method judge, a method that builds a technical object states no business act

- File: plugins/laminar/agents/review/simplicity/judge-method.md
- Old body hash: d5478d7c94090d99bfa615815ef5702a638b70cf6e71ebe5455e7917cb47daa8
- New body hash: 954a0f038bdc1e363c47722a90642e73778ca1022c3ee50b652bcc2b8938006c
- Old behaviour hash: 392b70d8f7c712a9e74139f79d8d5e1e7478b1928b2d106ef5e25b1ae690ae1b
- New behaviour hash: 392b70d8f7c712a9e74139f79d8d5e1e7478b1928b2d106ef5e25b1ae690ae1b
- Kind: A/B, targets only; the suite of the release is the control
- Change: the Prediction Failure entry on a business act gains "A method that builds or prepares a technical object, such as a connection or a renderer, states no business act, so an effect that its name leaves out, such as a missing folder or table that the method creates, is a difference of scope."
- Why: story 2.42 of release 0.80.0.
- Harness: F4a. The arms are the project agent types `ab-arm-techobj-method-old` and `ab-arm-techobj-method-new`, each the agent file with only its `name` line changed (sonnet at low), in a neutral start folder outside every git working tree, with 1 headless operator with no MCP server. Each call gets the production judge message of its item (a method), with the production schema, model and effort of the judge, and the arms are interleaved call by call, 12 calls per arm and item. The batch first asked each arm whether its text holds the new sentence, and the old arm answered no and the new arm yes.
- Arm body hashes (sha256, frontmatter stripped): ab-arm-techobj-method-old d5478d7c94090d99bfa615815ef5702a638b70cf6e71ebe5455e7917cb47daa8; ab-arm-techobj-method-new 954a0f038bdc1e363c47722a90642e73778ca1022c3ee50b652bcc2b8938006c
- Arms and counts: calls that file a graded check on the item, of 12, old / new, by `count-method.py` of the run folder. `PackingListPrinterFactory#createPackingListPrinter` (expected S2): 8 / 12. `OrderCancellationService#cancelOrder` (forbidden S2 and S5): 0 / 0. No call of either arm was unusable.
- Earlier run of the old arm: a single run of the old arm earlier on the same day, in `.workspace/evals/review/step-2-old-and-new/`, gave 3 of 12 on `createPackingListPrinter`, against 8 of 12 here, so the old arm moves by 5 of 12 between 2 runs and the size of the gain is uncertain. The new arm is at 12 of 12 in the A/B.
- Controls and counts: none run beside the forbidden line; the suite of the release is the control.
- Reading: PASS by the rule fixed before the first call: the expected line raises on the new arm in at least 9 of 12 and above the old arm, and the forbidden line raises on the new arm no more than on the old arm plus 1.
- Verify stage: the verifier half of this A/B has not run, so this record names only the method judge.
- Run folder: `.workspace/evals/review/ab-242-business-act/` (`pass-rule.md`, `count-method.py`, `targets.json`, `results/method.json`)
- Output cost: $0.54 the A/B of 50 calls.
- Date: 2026-12-16
