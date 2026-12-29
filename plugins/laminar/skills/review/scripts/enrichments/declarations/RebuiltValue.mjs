import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { LINES, NAMED_CALL, createOptionalRepeatedRole, createSingleRole } from "./RoleForms.mjs";

const CALLS_OUTSIDE_THE_VALUE = createOptionalRepeatedRole(["name", "place"]);

// Only about code. The target is the method and the type of the value that it builds again.
export const REBUILT_VALUE = new EnrichmentDeclaration("rebuiltValue", {
  parameterType: NAMED_CALL,
  valueType: createSingleRole(["name", "place"], { line: LINES }),
  callOutsideTheValue: CALLS_OUTSIDE_THE_VALUE,
  line: LINES,
  caller: createOptionalRepeatedRole(["name", "place", "text"]),
  otherInnerAbstraction: createOptionalRepeatedRole(["name", "place"], { callOutsideTheValue: CALLS_OUTSIDE_THE_VALUE, line: LINES }),
}, { targetIdCount: 2 });
