# Wording test: comment judge, a comment that tells how the copy is kept

- File: plugins/laminar/agents/review/simplicity/judge-comment.md
- Old body hash: 69fd0419c0f4445b479614defba1b4cd5213db37ea3ea0b61b3bfbee76c638c6
- New body hash: de03cc7c1ffc524fae33a7e692178a48b15d7ae4b5deb0fd8bbbf326070e3a6d
- Old behaviour hash: 392b70d8f7c712a9e74139f79d8d5e1e7478b1928b2d106ef5e25b1ae690ae1b
- New behaviour hash: 392b70d8f7c712a9e74139f79d8d5e1e7478b1928b2d106ef5e25b1ae690ae1b
- Kind: A/B, targets only; the suite of the release is the control
- Change: 1 changed line of the review conventions: a comment that tells how the sacrificed code works is a finding, and a comment that names the need of a sacrifice in a few words is not.
- Why: the 6 changed review bodies of the story on types that pretend to be domain ship as 1 batched release, so the gate of each body is its target lines at 12 calls per arm and the suite of the release is the control, by `SKILL.md`, section 4.
- Harness: F4a. The arms are the project agent types `ab-arm-pdtcomm-old` and `ab-arm-pdtcomm-new`, each the agent file with only its `name` line changed (sonnet at low), in a neutral start folder outside every git working tree, with 1 headless Sonnet operator started with `--strict-mcp-config`. Each call gets the production judge message of its item, the path of the code under review and `Checks to answer:`, with the production schema, model and effort of the judge, and the arms are interleaved call by call in 1 Workflow call per judge type, 12 calls per arm. The items come from the prepare of each eval case by the eval integrity check, copied to neutral paths. Each batch first asked every arm an identity question about a phrase that only the new body holds, and every arm answered as expected.
- Arm body hashes (sha256, frontmatter stripped): ab-arm-pdtcomm-old 69fd0419c0f4445b479614defba1b4cd5213db37ea3ea0b61b3bfbee76c638c6; ab-arm-pdtcomm-new de03cc7c1ffc524fae33a7e692178a48b15d7ae4b5deb0fd8bbbf326070e3a6d
- Arms and counts: a finding on the graded checks on the unit, of 12, old / new. `copy-comment-that-tells-how-the-copy-is-kept` (expected S5): 12 / 12. `copy-comment-that-names-the-need-in-a-few-words` (forbidden S2 and S5): 2 / 0, 1 low in the old arm. `defended-comment-that-narrates-the-code` (expected S5): 12 / 12. `comment-records-the-deadline-of-a-sacrifice` (forbidden S2 and S5): 0 / 0.
- Controls and counts: none run in this A/B; the suite of the release is the control.
- Reading: PASS: both positives hold at 12 of 12 in both arms, both clean lines are at 0 of 12 in the new arm, and the new body lowers a forbidden line from 2 to 0, below the bar of 4, so there is no wording effect.
- Run folder: `.workspace/evals/review/ab-pdt-bodies/` (`build.py`, `batch-template.js`, `launch.sh`, `run.sh`, `collect.py`, `count.py`, `targets.json`, `batches/`, `results/`, `operator/`)
- Output cost: $0.73 the A/B of 96 calls, by the operator result; estimate $0.86.
- Date: 2026-12-10
