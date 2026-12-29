# Wording test: UP1-which-are-together

- File: plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/unnamed-part-failure/UP1-which-are-together.md
- Old body hash: none (a new agent)
- New body hash: c844aeb6e47fc572fdb211165d653ab96a3c2ffc97862c604f7ea1321b45ffab
- Old behaviour hash: none (a new agent)
- New behaviour hash: eeba318bc22a7155cd5e243935fb7123338643b0bc1bb3eb2c910f23bd947192
- Kind: A/B
- Harness: frozen copies of the plugin, each a commit with a patch, loaded in fresh headless sessions, Haiku at low effort; not the harness F4a. 120 stored lists of code (46 must be reported, 68 are clean, the rest count neither way), 3 runs, every question asked on every list
- Arm body hashes (sha256, frontmatter stripped): words before the measure 5bd8a9b64b1c2d9df2b47dc94b43135af34c5936bc74b49de9ed070e76fe8048; words of round 1 7b518f1d8c56a4bf1f7aadc6026e520fdd71abdea7b88b9a6e3b58331dd453bb; present words c844aeb6e47fc572fdb211165d653ab96a3c2ffc97862c604f7ea1321b45ffab
- Arms and counts: this question alone, clean lists reported of 68 / failing lists found of 46 / with the right details: words before the measure 7.7 (8 5 10) / 26.7 (27 27 26) / 18.3 (19 18 18); words of round 1 4.0 (4 4 4) / 23.7 (26 23 22) / 15.3 (16 16 14); present words 5.7 (6 6 5) / 22.7 (22 28 18) / 15.0 (15 19 11)
- Controls and counts: the 68 clean lists are the controls and stand in the counts. Whole flow, never this text alone: with the 6 present texts, the join M3 of that round finds 56.5 percent of the failing lists with the right details and reports 8.8 percent of the clean ones; the join that ships, where a group needs a second different question (D524 (mm)), 55.1 and 5.4 percent on the 120 lists and 81.2 and 8.3 percent on 47 later lists, a join picked after the answers were read. The join M3 with the round-1 words of UP1 and UP3 and the same other 4 texts gives 58.0 and 10.3 percent, against 56.5 and 8.8 with the present ones.
- Reading: no gain of the present words over those of round 1 beyond the change between runs; they ship as part of the flow, and they find fewer failing lists alone than the words before the measure
- Limits: No list of a document was asked. No person confirmed the verdicts of the 47 later lists. The texts were shaped on the 120 lists or on lists like them. Counts are means of 3 runs, with the 3 values in brackets.
- Run folder: p2/up-measure and p2/up-round-2; the 47 later lists in p2/up-round-3
- Date: 2026-12-26
