# Wording test: UP2-whether-each-is-a-direct-part

- File: plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/unnamed-part-failure/UP2-whether-each-is-a-direct-part.md
- Old body hash: none (a new agent)
- New body hash: e739e8b570558cf204006d12634adde45bd7556c7ca5ed3b409da44ec27fa744
- Old behaviour hash: none (a new agent)
- New behaviour hash: eeba318bc22a7155cd5e243935fb7123338643b0bc1bb3eb2c910f23bd947192
- Kind: A/B
- Harness: frozen copies of the plugin, each a commit with a patch, loaded in fresh headless sessions, Haiku at low effort; not the harness F4a. 120 stored lists of code (46 must be reported, 68 are clean, the rest count neither way), 3 runs, every question asked on every list
- Arm body hashes (sha256, frontmatter stripped): older words 1b6842682ff3630711b2a7880837db2bc6f0054bf1a7bb6b1b7372c79379c895; present words e739e8b570558cf204006d12634adde45bd7556c7ca5ed3b409da44ec27fa744
- Arms and counts: this question alone, clean lists reported of 68 / failing lists found of 46 / with the right details: older words 1.0 (2 1 0) / 13.7 (15 13 13) / 7.7 (10 7 6); present words 0.7 (0 1 1) / 10.7 (10 11 11) / 5.3 (3 7 6)
- Controls and counts: the 68 clean lists are the controls and stand in the counts. Whole flow, never this text alone: with the 6 present texts, the join M3 of that round finds 56.5 percent of the failing lists with the right details and reports 8.8 percent of the clean ones; the join that ships, where a group needs a second different question (D524 (mm)), 55.1 and 5.4 percent on the 120 lists and 81.2 and 8.3 percent on 47 later lists, a join picked after the answers were read.
- Reading: alone the present words report no more clean lists and find fewer failing ones; they ship as part of the flow
- Limits: No list of a document was asked. No person confirmed the verdicts of the 47 later lists. The texts were shaped on the 120 lists or on lists like them. Counts are means of 3 runs, with the 3 values in brackets.
- Run folder: p2/up-measure and p2/up-round-2; the 47 later lists in p2/up-round-3
- Date: 2026-12-26
