# Wording test: IM10-how-long-each-writer-writes

- File: plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/incomplete-mental-model/IM10-how-long-each-writer-writes.md
- Old body hash: none (a new agent)
- New body hash: 538bca79251808522aa8de555255be6e325de4a028ccf372854d129a004b9744
- Old behaviour hash: none (a new agent)
- New behaviour hash: eeba318bc22a7155cd5e243935fb7123338643b0bc1bb3eb2c910f23bd947192
- Kind: A/B
- Harness: frozen copies of the plugin, each a commit with a patch, loaded in fresh headless sessions, Haiku at low effort; not the harness F4a. The whole flow of the incomplete mental model on documents, with its reading
- Arm body hashes (sha256, frontmatter stripped): older words d59c39213b53a2960a3067246243e13a65c3c9abc5d764fcc686489c446c2e5e; present words 538bca79251808522aa8de555255be6e325de4a028ccf372854d129a004b9744
- Arms and counts: 6 documents on how long each writer writes, 1 run for each form: with the older words 1 of 3 due findings, 1 wrong finding and 1 question on a clean line; with the present words 3 of 3, 0 questions on clean lines and 1 wrong finding, and 0 wrong after 2 calls of this question were asked again with 1 more fact in the message
- Controls and counts: the clean lines stand in the counts. Proof of the data check on 6 documents that shaped nothing when it ran, 3 runs, after the last change: 1 of 9 due results reported, 4 asked, 4 missed, at most 1 wrong finding in each run (D524 (pp)).
- Reading: the present form finds the due lines of these documents, which shaped it, so this stops no form and proves none
- Limits: No count belongs to this text alone: IM9, IM11 and the scripts changed in the same step.
- Run folder: p2/im-ea-forms, with the runs in p2/round-41
- Date: 2026-12-26
