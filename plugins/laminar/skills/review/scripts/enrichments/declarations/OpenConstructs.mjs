import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ABOUT_1_ABSTRACTION, NAMED_CALL, createOptionalRole, createRepeatedRole, createSingleRole } from "./RoleForms.mjs";

// Only about code: the constructs that are open at the deepest line of a method.
export const OPEN_CONSTRUCTS = new EnrichmentDeclaration("openConstructs", {
  deepestLine: createSingleRole(["place", "text"]),
  openConstruct: createRepeatedRole(["place", "text"]),
}, ABOUT_1_ABSTRACTION);

// Only about code.
export const CALLS_INSIDE_CALL_ARGUMENTS = new EnrichmentDeclaration("callsInsideCallArguments", {
  innerCall: createRepeatedRole(["name", "place"], { outerCall: NAMED_CALL }),
}, ABOUT_1_ABSTRACTION);

// Only about code.
export const FUNCTIONS_INSIDE_CALL_ARGUMENTS = new EnrichmentDeclaration("functionsInsideCallArguments", {
  function: createRepeatedRole(["place", "text"], { depth: createSingleRole(["value"]), outerFunction: createOptionalRole(["place"]) }),
}, ABOUT_1_ABSTRACTION);
