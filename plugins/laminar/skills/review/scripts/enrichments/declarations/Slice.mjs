import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { LEFT_OUT, LIMITS_OF_A_SEARCH, MARK, addOptionalFields, createOptionalRepeatedRole, createOptionalRole } from "./RoleForms.mjs";

// What a judge is shown of 1 record or of the fields of 1 group. A line with no place is a text that the script made, and nothing can cite it.
export const SLICE = new EnrichmentDeclaration("slice", {
  section: createOptionalRepeatedRole(["name"], {
    line: addOptionalFields(createOptionalRepeatedRole(["text"], { leftOut: LEFT_OUT }), ["place"]),
    joinsAnotherApplication: MARK,
    ...LIMITS_OF_A_SEARCH,
  }),
  sourceFolder: createOptionalRole(["place"]),
  ...LIMITS_OF_A_SEARCH,
});
