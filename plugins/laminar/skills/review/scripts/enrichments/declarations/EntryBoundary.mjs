import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ABOUT_1_ABSTRACTION, LEFT_OUT, LINES, MARK, NAMED_CALL, NAMES, addOptionalFields, createOptionalRepeatedRole, createOptionalRole, createSingleRole } from "./RoleForms.mjs";

const READ_LINES = Object.freeze({ line: LINES, declaredLine: LINES });

const CALLER_PLACE = createOptionalRepeatedRole(["place", "text"], { method: createOptionalRole(["name"]), mayDecide: MARK, ...READ_LINES });

const FILL = addOptionalFields(createOptionalRepeatedRole(["place"], {
  ...READ_LINES,
  declaredInTheFile: LINES,
  conditionCall: createOptionalRepeatedRole(["name", "place"], { ...READ_LINES, declaredInTheFile: LINES }),
}), ["name"]);

// Only about code: 1 field of a schema or 1 endpoint, with what fills it and who reads it.
export const ENTRY_BOUNDARY = new EnrichmentDeclaration("entryBoundary", {
  application: NAMED_CALL,
  enclosingType: createSingleRole(["name", "place"], { displayName: NAMED_CALL }),
  route: addOptionalFields(createOptionalRole(["value"]), ["name"]),
  line: LINES,
  typeWithTheSameName: NAMES,
  leftOut: LEFT_OUT,
  fill: FILL,
  callerApplication: createOptionalRepeatedRole(["name"], { reachedAt: CALLER_PLACE, readAt: CALLER_PLACE }),
  comparedField: createOptionalRepeatedRole(["name", "place"], { type: NAMED_CALL, line: LINES, declaredType: createOptionalRole(["kind", "name", "place"], { line: LINES }) }),
}, ABOUT_1_ABSTRACTION);
