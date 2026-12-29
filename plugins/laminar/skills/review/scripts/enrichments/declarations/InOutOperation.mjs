import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ABOUT_1_ABSTRACTION, MARK, createOptionalRepeatedRole, createSingleRole } from "./RoleForms.mjs";

// Only about code: a method of the in or out side that may decide what the domain decides.
export const IN_OUT_OPERATION = new EnrichmentDeclaration("inOutOperation", {
  side: createSingleRole(["value", "text"]),
  line: createOptionalRepeatedRole(["place", "text"], { mayDecide: MARK }),
}, ABOUT_1_ABSTRACTION);
