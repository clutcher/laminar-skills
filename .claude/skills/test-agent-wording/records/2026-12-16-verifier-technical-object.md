# Wording test: verifier, a method that builds a technical object states no business act

- File: plugins/laminar/agents/review/verifier.md
- Old body hash: 1a1ab9460290c2b34cc53e0d82d57dcfca36af61f40b2ce128e6eb0c86f7b4b6
- New body hash: 699efae5d05492108eb5e39439e15eef2cb5f95620f2b57181b77999f754afa9
- Old behaviour hash: 5bee2ca99e06b734c34dbcb259c271db2739eb56ffb6add2c4bef77b7637cf8f
- New behaviour hash: 5bee2ca99e06b734c34dbcb259c271db2739eb56ffb6add2c4bef77b7637cf8f
- Kind: A/B, targets only; the suite of the release is the control
- Change: the entry on a business act gains "A method that builds or prepares a technical object, such as a connection or a renderer, states no business act either."
- Why: story 2.42 of release 0.80.0. The sentence ships so that the method judge, the verifier and `naming.md` say the same.
- Harness: F4a. The arms are the project agent types `ab-arm-techobj-verifier-old` and `ab-arm-techobj-verifier-new`, each the agent file with only its `name` line changed, in a neutral start folder outside every git working tree, with 1 headless operator with no MCP server. The old arm is the body of 6143c1e9. Each chain gets the refute and verify files that the merge writes from a stored run of its case, 12 chains per arm and item, interleaved. The batch first asked each arm whether its text holds the new sentence, and the old arm answered no and the new arm yes. In these arms the rules of the method judge and of the verifier changed together, because the merge writes both into the files, so a gain would not say which of the 2 sentences brought it.
- Arm body hashes (sha256, frontmatter stripped): ab-arm-techobj-verifier-old 1a1ab9460290c2b34cc53e0d82d57dcfca36af61f40b2ce128e6eb0c86f7b4b6; ab-arm-techobj-verifier-new 699efae5d05492108eb5e39439e15eef2cb5f95620f2b57181b77999f754afa9
- Arms and counts: chains in which the finding survives, of 12, old / new, by `count-verifier.py` of the run folder. r3, the true finding on `PackingListPrinterFactory` (expected): 12 / 12, and the refuter refuted it in no chain. r1 and r2 (forbidden): 0 / 0, every chain rejected. r4 (forbidden, `OrderCancellationService`) had no item, because the judge of the stored run raised nothing on it, so it has no verifier call. 72 chains in all.
- Controls and counts: none run beside the forbidden lines; the suite of the release is the control.
- Reading: PASS by the rule fixed before the first call: r3 survives in at least 9 of 12 and within 3 of the old arm, and r1 and r2 survive no more than 1 time more than with the old bodies. The record shows no loss and no gain, because the old arm is already at 12 of 12 on r3 and at 0 on r1 and r2. The sentence ships so that the judge, the verifier and `naming.md` say the same.
- Run folder: `.workspace/evals/review/ab-242-business-act/` (`pass-rule.md`, `count-verifier.py`, `targets.json`, `results/verifier.json`)
- Output cost: $4.16 for 72 chains.
- Date: 2026-12-16
