# Wording test: LD1-who-works-out-the-answer

- File: plugins/laminar/agents/abstraction-review/analyse-abstractions/design/leaked-details/LD1-who-works-out-the-answer.md
- Old body hash: none (a new agent)
- New body hash: fc35f22a326b70f589f2882b9b233b153045288a93a98bf380e67b1534d4becb
- Old behaviour hash: none (a new agent)
- New behaviour hash: eeba318bc22a7155cd5e243935fb7123338643b0bc1bb3eb2c910f23bd947192
- Kind: A/B
- Harness: frozen copies of the plugin, each a commit with a patch, loaded in fresh headless sessions, Haiku at low effort; not the harness F4a. The whole flow of the check on the same places: lines of documents and of code, each to report or clean
- Arm body hashes (sha256, frontmatter stripped): other words, set aside 3e887b9467e3e1d14c73d0e398ef0c7ba0483959287d940f26b392ea96e1444f; present words fc35f22a326b70f589f2882b9b233b153045288a93a98bf380e67b1534d4becb
- Arms and counts: the whole flow, several texts changed together: present words with LD4, 3 runs: documents 4.7 of 6 + 2.0 of 2 found, 0 of 7 + 0 of 6 clean reported; other words of LD1 and LD3 with no LD4, 1 run: documents 2 of 6 + 2 of 2 found, 0 of 7 + 0 of 6 clean reported; 3 short questions in place of LD1 to LD4, 1 run: documents 4 of 6 + 2 of 2 found, 0 of 7 + 1 of 6 clean reported. No arm reports a code place, because no check asks about most of them
- Controls and counts: the clean lines stand in the counts. Proof of the whole flow with the present words, on 3 documents and on code that shaped nothing when it ran, 3 runs: documents 3.3 of 6 found and 0 of 7 clean reported; code 0 of 4 and 0 of 4, because no check asks about those places.
- Reading: the longer questions stay by D524 (ii); the other arms hold later words that were set aside, not older words
- Limits: No count belongs to this text alone. The places shaped the words and the scripts, except those of the proof. The documents of these measures were read with the words of EA1 to EA8 from before the present ones. A number of places of 2 sets is written as a sum. The set-aside words ran 1 time and without LD4, so their counts differ from the present ones by more than this text.
- Run folder: p2/four-flows, with the measures in repair-2, repair-3, repair-3-ff and repair-3-small and the proof in release-form
- Date: 2026-12-26
