# Wording test: new agent, the answer finder

- File: plugins/laminar/agents/review/answer-finder.md
- Old body hash: none (a new agent)
- New body hash: 174f16f3da6ead11693560bf7b5cf5fcbfdbeb700bf1822c479a5f594492f32a
- Old behaviour hash: none (a new agent)
- New behaviour hash: 77da666cd6bb9c15060c559bdc2dc5f241e8d82f39be801d03a13c3f1b7204a9
- Kind: no A/B: the agent is new, so no older body stands beside it, and no stored suite holds a call of it. The full suite after all changes of the engine is its first measure on code
- Change: a new agent looks for the answer to a question of a judge in everything that the review was given, before the refuter runs.
- Why: D524 (vv). A judge reads 1 abstraction, so a question to the author says only that this abstraction does not hold the answer.
- Harness: headless sessions with the agent as the main agent of the session, from a copy of the plugin, Sonnet at low, the schema of the verify workflow and no MCP server. This is not F4a.
- Arms and counts: 1 arm on the 16 questions of 1 whole run on 2 design documents, with the verdicts of a reader as the right outcomes. The 12 questions of the larger document ran 3 times with the same outcomes, the last time on this exact text; the first 2 runs and the 1 run of the other 4 questions had 1 clause on another owner in other words. Of 8 questions that the document answers with nothing wrong, 6 are cleared and 2 stay. Of 7 real ones, 7 stay. 1 question whose answer proves the defect stays a question.
- Earlier wording: it asked for 1 outcome for each question in place of a list of cases. On the same 16 questions it cleared 10, of which 3 were real, because it took a sentence that states a rule for the answer to what enforces the rule.
- Controls and counts: 1 made question whose defect a line of the document states became a finding, was not refuted, and was kept by the verifier after a refutation that was written by hand. It ran with the earlier wording only.
- Reading: no real result is lost any more, at the price of 1 answered question more that stays. The 2 documents shaped the wording, so the counts are no proof for other documents.
- Not measured: a folder of documents, a repository and a patch.
- Output cost: $0.69 for this wording and $0.65 for the earlier one.
- Run folder: p2/stage-1-render/ (sessions/, messages/)
- Date: 2026-12-26
