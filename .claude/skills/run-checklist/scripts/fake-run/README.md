# The workflow fake runtime

`workflow-fake-run.mjs` runs the 3 workflows under `plugins/laminar/workflows/`, `review-judge.js`, `review-verify.js` and `design-writers.js`, with no model call. It evaluates the body of each workflow with fake `agent`, `parallel`, `pipeline`, `phase` and `log`, feeds it run folders that the review scripts prepare from fixtures and canned agent returns, and prints PASS or FAIL for each property the workflows and the scripts around them must hold. It exits 1 where a property fails. The checklist runs it as its second command; run it alone with `node .claude/skills/run-checklist/scripts/fake-run/workflow-fake-run.mjs`.

The properties cover, among others:

- the prepare step: the code under review, the list files, the test plans, the I/O paths and rules, the design relations, the entry boundaries and the boundary paths, with their page limits;
- the judge workflow: its phases, its waves and batches, the schema of each judge type, the retries of a failed judge call, and the return file it writes;
- the verify workflow: the refuter and verifier calls, and the decided results;
- the render step: every section of `review.md` and `review-evidence.md`, the scope line, and the SARIF file, which `sarif-check.mjs` beside it validates against the official SARIF 2.1.0 schema;
- the writer workflow of the skill `design`: its phases, its self-check, its build mode and a stopped group;
- the agent bodies under `plugins/laminar/agents/`, which are read from disk, with the ruled sentences of `.claude/skills/run-checklist/data/ruled-sentences.md` that must stand in them byte for byte.

The property count is derived, never quoted: `grep -c '^check(' .claude/skills/run-checklist/scripts/fake-run/workflow-fake-run.mjs`. Rerun the fake run after any edit to a workflow, a review script or an agent body, and add a property when the contract of a workflow changes. `--bodies <name>=<file>,...` runs it against other copies of agent bodies, such as the arm of an A/B.

`sarif-check.mjs` downloads the schema once into `.workspace/cache/` of the main worktree, which git ignores, because the schema is the work of OASIS Open under its own licence; only the first run needs the network. `fixtures/` holds a frozen copy of the writer workflow from before its build mode, so the fake run shows that a call with the default arguments still behaves as it did.
