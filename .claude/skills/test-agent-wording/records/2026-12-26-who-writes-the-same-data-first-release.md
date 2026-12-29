# Wording test: IM8-who-writes-the-same-data

- File: plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/incomplete-mental-model/IM8-who-writes-the-same-data.md
- Old body hash: none (a new agent)
- New body hash: b12f61df379e8ea27c7a1048501f381544797a6bd5d5fb138d170c6d226a9517
- Old behaviour hash: none (a new agent)
- New behaviour hash: eeba318bc22a7155cd5e243935fb7123338643b0bc1bb3eb2c910f23bd947192
- Kind: A/B
- Harness: frozen copies of the plugin, each a commit with a patch, loaded in fresh headless sessions, Haiku at low effort; not the harness F4a. The whole flow of the incomplete mental model on documents, with its reading
- Arm body hashes (sha256, frontmatter stripped): older words a7342e5d385273368e2a46f6792ecee9a66c8cc355f4443a5b9b30d2a92c75bb; present words b12f61df379e8ea27c7a1048501f381544797a6bd5d5fb138d170c6d226a9517
- Arms and counts: 12 documents by an author who saw no question, 1 run of each form: the form with the older words found 3 of 6 due lines with 1 wrong finding and 2 questions on clean lines; the form with the present words of IM8 and IM9 found 2 of 6, asked a question for 2, gave 0 wrong findings and 5 questions on clean lines
- Controls and counts: the clean lines stand in the counts. Proof of the data check on 6 documents that shaped nothing when it ran, 3 runs, after the last change: 1 of 9 due results reported, 4 asked, 4 missed, at most 1 wrong finding in each run (D524 (pp)).
- Reading: no gain is shown: the present form gave no wrong finding and found fewer due lines; it ships by D524 (pp) after further changes of other questions
- Limits: No count belongs to this text alone: the 2 compared forms differ in the reading, in several questions and in the scripts. The compared runs are 1 for each form. A rule decided in several places is proved on no unread document.
- Run folder: p2/im-ea-forms, with the runs in p2/round-41
- Date: 2026-12-26
