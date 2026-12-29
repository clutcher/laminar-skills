# Wording test: FF3-what-the-result-says

- File: plugins/laminar/agents/abstraction-review/analyse-abstractions/correctness/fail-fast/FF3-what-the-result-says.md
- Old body hash: none (a new agent)
- New body hash: d5ed09d120abaae297aa561ff581c91c439ba2722261a610991cc046e248770a
- Old behaviour hash: none (a new agent)
- New behaviour hash: eeba318bc22a7155cd5e243935fb7123338643b0bc1bb3eb2c910f23bd947192
- Kind: A/B
- Harness: frozen copies of the plugin, each a commit with a patch, loaded in fresh headless sessions, Haiku at low effort; not the harness F4a. The whole flow of the check on the same places: lines of documents and of code, each to report or clean
- Arm body hashes (sha256, frontmatter stripped): later words, set aside 227da5dcd8419f6903e8fa2e031ea2c5eee83e764506aa2b2096e38bfbf00550; present words d5ed09d120abaae297aa561ff581c91c439ba2722261a610991cc046e248770a
- Arms and counts: the 3 texts and their join changed together: present words of FF2 to FF4, 3 runs: documents 3.0 of 4 + 3.0 of 3 found, 0 of 5 + 0.3 of 5 clean reported; code 3.0 of 6 + 1.0 of 2 and 0 of 7 + 0.7 of 9; later words of FF2 to FF4, 1 run: documents 4 of 4 + 3 of 3 found, 2 of 5 + 0 of 5 clean reported; code 3 of 6 + 1 of 2 and 0 of 7 + 3 of 9
- Controls and counts: the clean lines stand in the counts. Proof of the whole flow with the present words, on 3 documents and on code that shaped nothing when it ran, 3 runs: documents 1.0 of 5 found and 0 of 5 clean reported; code 4.0 of 5 and 0.3 of 7.
- Reading: the present words stay by D524 (ii), because they report fewer clean lines; the other arm holds later words that asked whether somebody goes on as if nothing was missing, not older words
- Limits: No count belongs to this text alone. The places shaped the words and the scripts, except those of the proof. The documents of these measures were read with the words of EA1 to EA8 from before the present ones. A number of places of 2 sets is written as a sum. The later words ran 1 time and the present words 3 times. Older words of FF3 ran 1 time on these places with older scripts, under another count, so they are not compared.
- Run folder: p2/four-flows, with the measures in repair-2, repair-3, repair-3-ff and repair-3-small and the proof in release-form
- Date: 2026-12-26
