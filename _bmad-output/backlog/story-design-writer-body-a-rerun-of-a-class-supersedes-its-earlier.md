---
id: 132
type: story
title: "Design-writer body: a rerun of a class supersedes its earlier test result and the result names its class"
parent: backlog
after: []
refined: false
hitl: false
risk: medium
---

# Design-writer body: a rerun of a class supersedes its earlier test result and the result names its class

## Description

The design-writers workflow now judges the last test result of each class (story 2.10, script part), but the body of the design writer does not say so. Change the body of the design writer so that it says that a rerun of a class supersedes the earlier result of that class, and so that the writer gives the class beside each test result it reports. Without the class beside the result, the workflow reads a result with no class by its command, which can pass a group whose class last failed or stop one whose class last passed. This is a change of shipped wording and goes through the writer A/B of the skill test-agent-wording; the writer A/B needs a go of the person who runs the session where its estimate is over the limit in the maintainer settings.

## Requirements

Verify: Done when the writer A/B passes for the sentence on a rerun: a writer that fixes 2 failed first runs and reruns the class reports each result with its class, the later result superseding the earlier one, and the controls keep their shape; and the checklist is clean.

## References

- parent — _bmad-output/backlog/backlog.md
- source — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/tickets/story-writer-workflow-judge-the-last-test-result-of-a-class-and-na.md, story 2.10, REQ-03
- context — plugins/laminar/agents/design/design-writer.md
- context — plugins/laminar/workflows/design-writers.js

## Notes

- 2026-12-12: filed from the ruling that closes story 2.10 with its script part; status draft. The script already judges the last result of each class, so only the body changes. A body change needs its own writer A/B and never ships on the gate of the script.
