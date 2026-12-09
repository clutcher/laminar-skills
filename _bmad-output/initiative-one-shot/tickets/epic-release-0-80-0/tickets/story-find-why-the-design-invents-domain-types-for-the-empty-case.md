---
id: 19
type: story
title: "Find why the design invents domain types for the empty case of a field"
parent: epic-release-0-80-0
after: []
refined: false
hitl: true
risk: medium
---

# Find why the design invents domain types for the empty case of a field

## Description

A field stays empty until a later step of 1 life cycle. The design names the empty case, because of the pitfall on the empty case and section 8 of the naming rules. The prevention judge then reads those new names as 2 domain states and asks for Exclude Illegal States, a split type, and the closing rules leave a new type as the only way out. The maintainer's sharpening: 2 states of 1 field over 1 life cycle are not 2 domain states, and a set of states alone does not call for a split. Ranked causes: (1) circular evidence: the judge takes names that the change itself adds as domain facts; (2) the pitfall on the empty case and section 8 of the naming rules feed each other; (3) a new type is the only exit the closing rules leave. Proposed changes: (1) in `judge-prevention.md`, a name that the change adds never establishes a domain state, the evidence comes from the base commit, a contract or a document that the input names, and a field set at 1 stage is no state set; (2) limit Exclude Illegal States where no compiler or type checker runs, and add the Direction option to keep 1 type and refuse the read where it is needed; (3) every new domain name in a design model names its source, and a design-check code enforces it. Each is a shipped-prose or design-check change, so each needs its wording A/B (skill `test-agent-wording`) or a design case run. Lab result: with the current rules, both runs split the type and cite section 8 of the naming rules; without them, both runs kept 1 type. The report and the 6 runs stand in the local project folder.

## Requirements

Verify: Done when the root cause is ruled with the maintainer, each accepted change has passed its wording A/B or design case run, and the result stands in the decisions record.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md

## Notes

- 2026-12-09 note: the block of this ticket on the close of the team-setup initiative (D409) ends, because ticket 3.3 of that initiative removed the old maintainer tooling and closed it; the status stays as it was.
