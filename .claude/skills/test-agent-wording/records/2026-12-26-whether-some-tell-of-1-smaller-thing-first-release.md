# Wording test: UP20-whether-some-tell-of-1-smaller-thing

- File: plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/unnamed-part-failure/UP20-whether-some-tell-of-1-smaller-thing.md
- Old body hash: none (a new agent)
- New body hash: de37d9e04c332b89a147a9ee134512fae9081023d118d092267a3a5d1deb1a78
- Old behaviour hash: none (a new agent)
- New behaviour hash: eeba318bc22a7155cd5e243935fb7123338643b0bc1bb3eb2c910f23bd947192
- Kind: no A/B: this question has 1 text, and no other words of it ran
- Harness: frozen copies of the plugin, each a commit with a patch, loaded in fresh headless sessions, Haiku at low effort; not the harness F4a. 120 stored lists of code (46 must be reported, 68 are clean, the rest count neither way), 3 runs, every question asked on every list
- Arms and counts: this question alone, 1 arm: clean lists reported 5.0 of 68 (6 3 6); failing lists found 16.3 of 46 (14 18 17), with the right details 13.7 (13 14 14)
- Controls and counts: the 68 clean lists. Whole flow, never this text alone: with the 6 present texts, the join M3 of that round finds 56.5 percent of the failing lists with the right details and reports 8.8 percent of the clean ones; the join that ships, where a group needs a second different question (D524 (mm)), 55.1 and 5.4 percent on the 120 lists and 81.2 and 8.3 percent on 47 later lists, a join picked after the answers were read.
- Reading: measured alone and as part of the flow, and compared with no other words
- Limits: No list of a document was asked. No person confirmed the verdicts of the 47 later lists. The texts were shaped on the 120 lists or on lists like them. Counts are means of 3 runs, with the 3 values in brackets.
- Run folder: p2/up-measure and p2/up-round-2; the 47 later lists in p2/up-round-3
- Date: 2026-12-26
