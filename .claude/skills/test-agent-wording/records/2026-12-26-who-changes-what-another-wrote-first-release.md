# Wording test: IM12-who-changes-what-another-wrote

- File: plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/incomplete-mental-model/IM12-who-changes-what-another-wrote.md
- Old body hash: none (a new agent)
- New body hash: b01fa8b69e51c67fc1658a1bff254ab496496a9a77884c4dfca39a95b3f093e4
- Old behaviour hash: none (a new agent)
- New behaviour hash: eeba318bc22a7155cd5e243935fb7123338643b0bc1bb3eb2c910f23bd947192
- Kind: no A/B: a new question, with no older words
- Harness: frozen copies of the plugin, each a commit with a patch, loaded in fresh headless sessions, Haiku at low effort; not the harness F4a. The whole flow of the incomplete mental model on documents, with its reading
- Arms and counts: 12 documents that shaped the forms, 3 runs, every other answer stored and only this question asked anew: 5 of 6 due lines found, 0 wrong findings and 1 question on a clean line in each run
- Controls and counts: the clean lines stand in the counts. Proof of the data check on 6 documents that shaped nothing when it ran, 3 runs, after the last change: 1 of 9 due results reported, 4 asked, 4 missed, at most 1 wrong finding in each run (D524 (pp)).
- Reading: the runs agree; these documents shaped the question, and no run without it on new answers was made
- Limits: No count belongs to this text alone.
- Run folder: p2/im-ea-forms, with the runs in p2/round-41
- Date: 2026-12-26
