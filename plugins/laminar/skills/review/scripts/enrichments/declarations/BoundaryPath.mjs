import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ABOUT_1_ABSTRACTION, LEFT_OUT, LINES, MARK, NAMED_CALL, NAMES, createOptionalRepeatedRole, createRepeatedRole, createSingleRole } from "./RoleForms.mjs";

const SINK = createOptionalRepeatedRole(["name", "place", "text"], { call: NAMED_CALL, calledOn: NAMES, leftOut: LEFT_OUT });

// Only about code: the way from an entry to the record.
export const PATH_FROM_THE_ENTRY_METHOD = new EnrichmentDeclaration("pathFromTheEntry", {
  line: LINES,
  sink: SINK,
  entryMethod: createRepeatedRole(["name", "place"], { showsOnlyTheSignatureAndTheCall: MARK, line: LINES, callBelow: createOptionalRepeatedRole(["name", "place", "text"]) }),
  leftOut: LEFT_OUT,
}, ABOUT_1_ABSTRACTION);

// Only about code: the record is the entry, and the way goes on behind it.
export const PATH_BEHIND_THE_ENTRY_METHOD = new EnrichmentDeclaration("pathBehindTheEntry", {
  line: LINES,
  sink: SINK,
  passedTo: createRepeatedRole(["name", "place"], { calledAt: createSingleRole(["place"]), line: LINES }),
  leftOut: LEFT_OUT,
}, ABOUT_1_ABSTRACTION);
