# The workflow fake runtime

`workflow-fake-run.mjs` runs the workflows under `plugins/laminar/workflows/` and the commands around them with no model call, and prints PASS or FAIL for each property that they must hold. It exits 1 where a property fails. The checklist runs it as its second command; run it alone with `node .claude/skills/run-checklist/scripts/fake-run/workflow-fake-run.mjs`. It checks that the manifests name 1 version, and loads the 4 scripts below, each of which also runs alone.

- `agent-bodies-check.mjs` reads the agent bodies under `plugins/laminar/agents/` from disk. It checks the list of the manifest, the model and the effort of each agent of the code review against `agents-of-the-review.json`, the tools, and the ruled sentences of `.claude/skills/run-checklist/data/ruled-sentences.md` that must stand in the bodies byte for byte. It also checks that each constant that a body states is the one of the script, and that each label that a body quotes stands in the scripts that write what an agent reads.
- `code-review-fake-run.mjs` runs the 4 commands of the code review and `abstraction-review-ask.js` on 1 small repository with canned answers. It covers the yes of the user, the stages around the screen, the agent of each call, the refuter and the verifier, the 3 report files, a judge that gives no answer, a review with no finding, a second `next` and a document. `sarif-check.mjs` beside it validates the SARIF file against the official SARIF 2.1.0 schema.
- `writers-fake-run.mjs` runs `design-writers.js`: its phases, its self-check, its build mode and a stopped group.
- `ask-fake-run.mjs` runs the 4 commands of the review by failure on a shop document with canned answers: the text stages, the question stages, the report, the failed calls, a resumed run, a changed source and the other setup of `tests/abstraction-review/fixtures/`.

`fake-run-setup.mjs` holds what the scripts share. `workflow-runtime.mjs` runs the ask workflow in a sandbox whose `workflow`, `agent` and `parallel` refuse what the Workflow tool refuses.

The messages and the reports of the code review on every kind of code are no property of the fake run: the command of the proof compares them with the stored runs, by `.claude/skills/run-eval/references/stored-run-comparisons.md`, section 3.

The property count is derived, never quoted: `grep -c '^check(' .claude/skills/run-checklist/scripts/fake-run/*.mjs`. Rerun the fake run after any edit to a workflow, a review script or an agent body, and add a property when the contract of a workflow changes. `--bodies <name>=<file>,...` runs it against other copies of agent bodies, such as the arm of an A/B.

`sarif-check.mjs` downloads the schema once into `.workspace/cache/` of the main worktree, which git ignores, because the schema is the work of OASIS Open under its own licence; only the first run needs the network. `fixtures/` holds a frozen copy of the writer workflow from before its build mode, so the fake run shows that a call with the default arguments and no self-check still behaves as it did.
