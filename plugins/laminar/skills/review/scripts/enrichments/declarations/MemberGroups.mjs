import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ABOUT_1_ABSTRACTION, MARK, NAMED_CALL, NAMES, createOptionalRepeatedRole, createOptionalRole } from "./RoleForms.mjs";

const METHOD = createOptionalRepeatedRole(["name", "place"], {
  displayName: NAMED_CALL,
  isExposed: MARK,
  readField: NAMES,
  writtenField: NAMES,
  takenType: NAMES,
  returnedType: NAMES,
  calledType: NAMES,
  calledMethod: NAMES,
  callingMethod: NAMES,
  memberGroup: createOptionalRole(["value"]),
});

// Only about code: the members of a class that use nothing of each other.
export const MEMBER_GROUPS = new EnrichmentDeclaration("memberGroups", {
  field: createOptionalRepeatedRole(["name", "place", "text"], { type: createOptionalRole(["name"]) }),
  sharedField: NAMES,
  method: METHOD,
  memberGroup: createOptionalRepeatedRole(["value"], { method: NAMES, field: NAMES, type: NAMES, callInto: createOptionalRepeatedRole(["name", "place"], { caller: NAMED_CALL }) }),
}, ABOUT_1_ABSTRACTION);
