# Wording test: LD3-what-the-decision-settles

- File: plugins/laminar/agents/abstraction-review/analyse-abstractions/design/leaked-details/LD3-what-the-decision-settles.md
- Old body hash: none (a new agent)
- New body hash: 200cdbcb4bac029832bdeb9b96b3b05e4cdc9ff9a19ecd49f0f3ae4e557d1c99
- Old behaviour hash: none (a new agent)
- New behaviour hash: eeba318bc22a7155cd5e243935fb7123338643b0bc1bb3eb2c910f23bd947192
- Kind: A/B
- Harness: frozen copies of the plugin, each a commit with a patch, loaded in fresh headless sessions, Haiku at low effort; not the harness F4a. The whole flow of the check on the same places: lines of documents and of code, each to report or clean
- Arm body hashes (sha256, frontmatter stripped): other words, set aside 05eeb26aca5b72835213d2c997f0adcd48b4bb07a1f068d65ebfbb96dfc77c99; present words 200cdbcb4bac029832bdeb9b96b3b05e4cdc9ff9a19ecd49f0f3ae4e557d1c99
- Arms and counts: the whole flow, several texts changed together: present words with LD4, 3 runs: documents 4.7 of 6 + 2.0 of 2 found, 0 of 7 + 0 of 6 clean reported; other words of LD1 and LD3 with no LD4, 1 run: documents 2 of 6 + 2 of 2 found, 0 of 7 + 0 of 6 clean reported; 3 short questions in place of LD1 to LD4, 1 run: documents 4 of 6 + 2 of 2 found, 0 of 7 + 1 of 6 clean reported. No arm reports a code place, because no check asks about most of them
- Controls and counts: the clean lines stand in the counts. Proof of the whole flow with the present words, on 3 documents and on code that shaped nothing when it ran, 3 runs: documents 3.3 of 6 found and 0 of 7 clean reported; code 0 of 4 and 0 of 4, because no check asks about those places.
- Reading: the longer questions stay by D524 (ii); the other arms hold later words that were set aside, not older words
- Limits: No count belongs to this text alone. The places shaped the words and the scripts, except those of the proof. The documents of these measures were read with the words of EA1 to EA8 from before the present ones. A number of places of 2 sets is written as a sum. The set-aside words ran 1 time and without LD4, so their counts differ from the present ones by more than this text.
- Run folder: p2/four-flows, with the measures in repair-2, repair-3, repair-3-ff and repair-3-small and the proof in release-form
- Date: 2026-12-26
