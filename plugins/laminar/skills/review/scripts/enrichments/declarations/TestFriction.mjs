import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ABOUT_1_ABSTRACTION, LIMITS_OF_A_SEARCH, createOptionalRepeatedRole } from "./RoleForms.mjs";

// Only about code: what a test of the record must set up or cannot reach.
export const TEST_FRICTION = new EnrichmentDeclaration("testFriction", {
  friction: createOptionalRepeatedRole(["kind", "place", "text"]),
  ...LIMITS_OF_A_SEARCH,
}, ABOUT_1_ABSTRACTION);
