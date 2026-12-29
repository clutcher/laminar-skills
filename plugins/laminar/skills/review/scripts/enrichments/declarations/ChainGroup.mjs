import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { LEFT_OUT, LINES, MARK, createOptionalRepeatedRole, createOptionalRole, createRepeatedRole } from "./RoleForms.mjs";

const CALLERS_AND_LINES = Object.freeze({
  calledAt: createOptionalRepeatedRole(["name", "place"]),
  callersOutside: createOptionalRole(["value"]),
  line: LINES,
  leftOut: LEFT_OUT,
});

// Only about code. The target is each method of the group. A missing callersOutside says that there is none, and leftOut with the name "callers" that the search stopped or did not run.
export const CHAIN_GROUP = new EnrichmentDeclaration("chainGroup", {
  method: createRepeatedRole(["recordId", "name", "place"], { start: MARK, ...CALLERS_AND_LINES }),
  stop: createOptionalRepeatedRole(["name", "place"], CALLERS_AND_LINES),
  leftOut: LEFT_OUT,
});
