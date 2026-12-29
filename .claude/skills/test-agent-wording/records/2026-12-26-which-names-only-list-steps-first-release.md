# Wording test: UP5-which-names-only-list-steps

- File: plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/unnamed-part-failure/UP5-which-names-only-list-steps.md
- Old body hash: none (a new agent)
- New body hash: f9fa898a9354c98c0c42ba38d2dc5228fc052de220fd1e153c87b280a965ae0d
- Old behaviour hash: none (a new agent)
- New behaviour hash: eeba318bc22a7155cd5e243935fb7123338643b0bc1bb3eb2c910f23bd947192
- Kind: A/B
- Harness: frozen copies of the plugin, each a commit with a patch, loaded in fresh headless sessions, Haiku at low effort; not the harness F4a. 120 stored lists of code (46 must be reported, 68 are clean, the rest count neither way), 3 runs, every question asked on every list
- Arm body hashes (sha256, frontmatter stripped): older words 763b72968731e37e849d4558098b300aa2142fe1c04b9b9f0a9a2c81e4a3b2fe; present words f9fa898a9354c98c0c42ba38d2dc5228fc052de220fd1e153c87b280a965ae0d
- Arms and counts: this question alone, clean lists reported of 68 / failing lists found of 46 / with the right details: older words 2.3 (2 1 4) / 3.3 (3 3 4) / 2.7 (3 2 3); present words 1.7 (2 2 1) / 3.7 (4 4 3) / 2.0 (2 1 3)
- Controls and counts: the 68 clean lists are the controls and stand in the counts. Whole flow, never this text alone: with the 6 present texts, the join M3 of that round finds 56.5 percent of the failing lists with the right details and reports 8.8 percent of the clean ones; the join that ships, where a group needs a second different question (D524 (mm)), 55.1 and 5.4 percent on the 120 lists and 81.2 and 8.3 percent on 47 later lists, a join picked after the answers were read.
- Reading: no difference beyond the change between runs
- Limits: No list of a document was asked. No person confirmed the verdicts of the 47 later lists. The texts were shaped on the 120 lists or on lists like them. Counts are means of 3 runs, with the 3 values in brackets.
- Run folder: p2/up-measure and p2/up-round-2; the 47 later lists in p2/up-round-3
- Date: 2026-12-26
