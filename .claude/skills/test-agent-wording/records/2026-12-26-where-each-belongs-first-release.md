# Wording test: UP3-where-each-belongs

- File: plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/unnamed-part-failure/UP3-where-each-belongs.md
- Old body hash: none (a new agent)
- New body hash: 63dca51deb9de807cde6e00c522195064b2de0b395707b49bb81a87d32e0219d
- Old behaviour hash: none (a new agent)
- New behaviour hash: eeba318bc22a7155cd5e243935fb7123338643b0bc1bb3eb2c910f23bd947192
- Kind: A/B
- Harness: frozen copies of the plugin, each a commit with a patch, loaded in fresh headless sessions, Haiku at low effort; not the harness F4a. 120 stored lists of code (46 must be reported, 68 are clean, the rest count neither way), 3 runs, every question asked on every list
- Arm body hashes (sha256, frontmatter stripped): words before the measure 9c0e99486f8984dd75071e25b5bc0d92e5575f6102480a3cd80db31909a70c49; words of round 1 dae9610097db2aa189e3e2c4b24312d6844d8b2248defc0da41999520dfb2e9f; present words 63dca51deb9de807cde6e00c522195064b2de0b395707b49bb81a87d32e0219d
- Arms and counts: this question alone, clean lists reported of 68 / failing lists found of 46 / with the right details: words before the measure 15.7 (12 18 17) / 25.0 (24 25 26) / 19.0 (18 19 20); words of round 1 7.0 (6 6 9) / 19.0 (18 20 19) / 10.7 (11 11 10); present words 8.7 (9 8 9) / 17.3 (17 18 17) / 13.0 (13 14 12)
- Controls and counts: the 68 clean lists are the controls and stand in the counts. Whole flow, never this text alone: with the 6 present texts, the join M3 of that round finds 56.5 percent of the failing lists with the right details and reports 8.8 percent of the clean ones; the join that ships, where a group needs a second different question (D524 (mm)), 55.1 and 5.4 percent on the 120 lists and 81.2 and 8.3 percent on 47 later lists, a join picked after the answers were read. The join M3 with the round-1 words of UP1 and UP3 and the same other 4 texts gives 58.0 and 10.3 percent, against 56.5 and 8.8 with the present ones.
- Reading: against the words of round 1 the present ones gain and lose lists that cancel out; against the words before the measure they report fewer clean lists and find fewer failing ones
- Limits: No list of a document was asked. No person confirmed the verdicts of the 47 later lists. The texts were shaped on the 120 lists or on lists like them. Counts are means of 3 runs, with the 3 values in brackets.
- Run folder: p2/up-measure and p2/up-round-2; the 47 later lists in p2/up-round-3
- Date: 2026-12-26
