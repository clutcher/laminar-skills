# Wording test: class judge, 1 short sentence as the summary

- File: plugins/laminar/agents/review/simplicity/judge-class.md
- Old body hash: e3b83b50f664f24728d0279f6c0a9f5e1ad58ee2b40bf255919794b8ba4f7683
- New body hash: 4391035ed8550f948df637e454ce78dae276ef77349a12ca8621116f06f6349e
- Old behaviour hash: bd43e40112266fafdeb54baea961a15b38a1158dbe991475cb526061896df4df
- New behaviour hash: bd43e40112266fafdeb54baea961a15b38a1158dbe991475cb526061896df4df
- Kind: A/B, targets only; the suite of the release is the control
- Change: the `Output` section asks for a `summary` of "1 short sentence with no dash, no semicolon and no colon" in place of "1 sentence under 25 words with no dash, no semicolon and no colon", the phrase of the 12 other review bodies.
- Why: story 2.7 of release 0.80.0, by D154: the summary of a finding is 1 short sentence, and no script reads a word count. The 6 simplicity bodies ship as 1 batch, so the gate of each body is 1 expected line and 1 forbidden line of a clean case of its judge type at 12 calls per arm, and the suite of the release is the control, by `SKILL.md`, section 4.
- Harness: F4a. The arms are the project agent types `ab-arm-sumlenclas-old` and `ab-arm-sumlenclas-new`, each the agent file with only its `name` line changed (sonnet at high), in a neutral start folder outside every git working tree, with 1 headless Sonnet operator started with `--strict-mcp-config`. Each call gets the production judge message of its item (a class), the path of the item and `Checks to answer:`, with the production schema, model and effort of the judge, and the arms are interleaved call by call in 1 Workflow call, 12 calls per arm and item. The items come from the prepare of each eval case by the eval integrity check, copied to neutral paths. The batch first asked each arm whether its text holds the words "under 25 words", and the old arm answered yes and the new arm no.
- Arm body hashes (sha256, frontmatter stripped): ab-arm-sumlenclas-old e3b83b50f664f24728d0279f6c0a9f5e1ad58ee2b40bf255919794b8ba4f7683; ab-arm-sumlenclas-new 4391035ed8550f948df637e454ce78dae276ef77349a12ca8621116f06f6349e
- Arms and counts: calls that file a graded check on the item, of 12, old / new. `collection-holder-that-also-logs-each-rental`, `RentalBikes` (expected S2): 12 / 12. `function-fields-that-declare-the-contract-of-a-variation`, `PaymentProvider` (forbidden S2): 0 / 0. No call of either arm was unusable.
- Summary length: over every finding of the batch, the median 22.5 words and the longest 26 on the old arm, 22 and 26 on the new.
- Controls and counts: none run in this A/B; the suite of the release is the control.
- Reading: PASS by the rule fixed before the first call: the expected line raises on the new arm in at least 9 of 12 and within 3 of the old arm, and the forbidden line raises on the new arm no more than on the old arm plus 1.
- Verify stage: the `Output` section is not copied by the merge; the 242 stored runs of eval-r790b merged again with the old and the new bodies give 482 refute and verify files, and 0 differ.
- Run folder: `.workspace/evals/review/ab-summary-length/` (`build.py`, `batch-template.js`, `launch.sh`, `run.sh`, `collect.py`, `count.py`, `pass-rule.md`, `remerge-compare.py`, `targets.json`, `batches/`, `results/`, `operator/`)
- Output cost: $0.69 the A/B of 50 calls, by the operator result; the batch of 6 bodies cost $3.50 against an estimate of $3.5.
- Date: 2026-12-12
