---
id: 25
type: story
title: "Settled-form check: a constructor of a test fake is no method with a relating name"
parent: epic-release-0-80-0
after: []
refined: false
hitl: false
risk: low
---

# Settled-form check: a constructor of a test fake is no method with a relating name

## Description

The settled-form script of the review judges the constructor of a test fake, such as an in-memory store of a catalogue, as a method whose name starts with a relating word, because its constructor test requires that the abstraction is not test code (`ScriptSettledForms.mjs`, near line 108). No design can remove that finding, so a fix cycle on code with test fakes keeps a false finding.

## Requirements

Verify: Done when a script test at $0 holds that a constructor of a test fake raises no finding of the settled-form check, the same constructor in production code is judged as before, and the checklist is clean.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T1-4

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T1-4; its sources: rep A8, rechecked on the branch head 43954a8e; size S).
- It runs before story 2.22, because a false finding on a test fake would be a finding that no design can fix. It adds no rule of the plugin: the settled form already reads a constructor as no method in production code, and this story reads test code the same way.
- 2026-12-12: done: commit 3513b3e4 (fix(review): leave a test fake's constructor to the method judge) on the epic branch release-0-80-0.
