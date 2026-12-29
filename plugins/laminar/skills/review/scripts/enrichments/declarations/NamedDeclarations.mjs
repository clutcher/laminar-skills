import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ABOUT_1_ABSTRACTION, LIMITS_OF_A_SEARCH, LINES, MARK, MODULE_ROOT, createOptionalRepeatedRole } from "./RoleForms.mjs";

// Only about code: what stands outside a test method and is named in it.
export const NAMED_DECLARATIONS = new EnrichmentDeclaration("namedDeclarations", {
  declaration: createOptionalRepeatedRole(["name", "place", "text"], {
    readAt: createOptionalRepeatedRole(["place", "text"], { moduleRoot: MODULE_ROOT, lineBelow: LINES }),
    isReadByNoProductionCode: MARK,
  }),
  moduleRoot: MODULE_ROOT,
  ...LIMITS_OF_A_SEARCH,
}, ABOUT_1_ABSTRACTION);
