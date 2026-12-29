# Wording test: FF1-which-texts-tell-of-a-failure

- File: plugins/laminar/agents/abstraction-review/analyse-abstractions/correctness/fail-fast/FF1-which-texts-tell-of-a-failure.md
- Old body hash: none (a new agent)
- New body hash: bda43d1e6c52dfa73f8fb58976e608631f3fcb89c5d147a54d5e4cded5bf5e13
- Old behaviour hash: none (a new agent)
- New behaviour hash: eeba318bc22a7155cd5e243935fb7123338643b0bc1bb3eb2c910f23bd947192
- Kind: no A/B: FF1 has the same text in every compared form
- Harness: frozen copies of the plugin, each a commit with a patch, loaded in fresh headless sessions, Haiku at low effort; not the harness F4a. The whole flow of the check on the same places: lines of documents and of code, each to report or clean
- Arms and counts: the whole flow: present words of FF2 to FF4, 3 runs: documents 3.0 of 4 + 3.0 of 3 found, 0 of 5 + 0.3 of 5 clean reported; code 3.0 of 6 + 1.0 of 2 and 0 of 7 + 0.7 of 9. A flow with later words of FF2 to FF4 and this same text: later words of FF2 to FF4, 1 run: documents 4 of 4 + 3 of 3 found, 2 of 5 + 0 of 5 clean reported; code 3 of 6 + 1 of 2 and 0 of 7 + 3 of 9
- Controls and counts: the clean lines stand in the counts. Proof of the whole flow with the present words, on 3 documents and on code that shaped nothing when it ran, 3 runs: documents 1.0 of 5 found and 0 of 5 clean reported; code 4.0 of 5 and 0.3 of 7.
- Reading: measured only as part of the whole flow, and compared with no other words
- Limits: No count belongs to this text alone. The places shaped the words and the scripts, except those of the proof. The documents of these measures were read with the words of EA1 to EA8 from before the present ones. A number of places of 2 sets is written as a sum.
- Run folder: p2/four-flows, with the measures in repair-2, repair-3, repair-3-ff and repair-3-small and the proof in release-form
- Date: 2026-12-26
