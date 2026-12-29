# Wording test: LI1-how-many-requests-each-call-makes

- File: plugins/laminar/agents/abstraction-review/analyse-abstractions/performance/looped-io/LI1-how-many-requests-each-call-makes.md
- Old body hash: none (a new agent)
- New body hash: 86de6012def169e05d750a4a11ea8a018cb457fd84eedb9c4425415789971ef4
- Old behaviour hash: none (a new agent)
- New behaviour hash: eeba318bc22a7155cd5e243935fb7123338643b0bc1bb3eb2c910f23bd947192
- Kind: no A/B: older words of this question ran on the same documents and code only with older scripts that asked other places, under another count, so no effect of the words is measured
- Harness: frozen copies of the plugin, each a commit with a patch, loaded in fresh headless sessions, Haiku at low effort; not the harness F4a. The whole flow of the check on the same places: lines of documents and of code, each to report or clean
- Arms and counts: 1 arm, the whole flow with the present words, 3 runs: documents 6.0 of 6 + 2.3 of 3 found, 0 of 6 + 0 of 4 clean reported; code 2.0 of 4 + 2.0 of 2 and 0 of 7 + 0.3 of 3
- Controls and counts: the clean lines stand in the counts. Proof of the whole flow with the present words, on 3 documents and on code that shaped nothing when it ran, 3 runs: documents 4.0 of 6 found and 0.7 of 7 clean reported; code 2.0 of 4 and 0 of 7.
- Reading: measured only as part of the whole flow, and compared with no other words
- Limits: No count belongs to this text alone. The places shaped the words and the scripts, except those of the proof. The documents of these measures were read with the words of EA1 to EA8 from before the present ones. A number of places of 2 sets is written as a sum.
- Run folder: p2/four-flows, with the measures in repair-2, repair-3, repair-3-ff and repair-3-small and the proof in release-form
- Date: 2026-12-26
