# Wording test: IM9-who-changes-it-without-the-owner

- File: plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/incomplete-mental-model/IM9-who-changes-it-without-the-owner.md
- Old body hash: none (a new agent)
- New body hash: 1553cab52bab7310ac8969a0941a515364235f32fdea1aed41b414a8cfccbd83
- Old behaviour hash: none (a new agent)
- New behaviour hash: eeba318bc22a7155cd5e243935fb7123338643b0bc1bb3eb2c910f23bd947192
- Kind: A/B
- Harness: frozen copies of the plugin, each a commit with a patch, loaded in fresh headless sessions, Haiku at low effort; not the harness F4a. The whole flow of the incomplete mental model on documents, with its reading
- Arm body hashes (sha256, frontmatter stripped): older words 2ff214303ff41d692ce599a1f9357d6fab6d9e835d930dc43385e56acc6befc1; present words 1553cab52bab7310ac8969a0941a515364235f32fdea1aed41b414a8cfccbd83
- Arms and counts: 12 documents by an author who saw no question, 1 run of each form: the form with the older words found 3 of 6 due lines with 1 wrong finding and 2 questions on clean lines; the form with the present words of IM8 and IM9 found 2 of 6, asked a question for 2, gave 0 wrong findings and 5 questions on clean lines
- Controls and counts: the clean lines stand in the counts. Proof of the data check on 6 documents that shaped nothing when it ran, 3 runs, after the last change: 1 of 9 due results reported, 4 asked, 4 missed, at most 1 wrong finding in each run (D524 (pp)).
- Reading: no gain is shown: the present form gave no wrong finding and found fewer due lines; it ships by D524 (pp)
- Limits: No count belongs to this text alone: the 2 compared forms differ in the reading, in several questions and in the scripts. The compared runs are 1 for each form. A rule decided in several places is proved on no unread document.
- Run folder: p2/im-ea-forms, with the runs in p2/round-41
- Date: 2026-12-26
