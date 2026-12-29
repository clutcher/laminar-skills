import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { LINES, createOptionalRepeatedRole, createRepeatedRole, createSingleRole } from "./RoleForms.mjs";

// Only about code. The target is each type of the pattern, also one that did not change.
export const TYPES_NAMED_BY_A_VARIANT_WORD = new EnrichmentDeclaration("typesNamedByAVariantWord", {
  namePattern: createSingleRole(["text"]),
  type: createRepeatedRole(["recordId", "place"], { variantWord: createSingleRole(["name"]), member: createOptionalRepeatedRole(["name", "place"]), line: LINES }),
  namedTogether: LINES,
});
