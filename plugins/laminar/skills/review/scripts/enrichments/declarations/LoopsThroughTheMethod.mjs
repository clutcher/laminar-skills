import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ABOUT_1_ABSTRACTION, LIMITS_OF_A_SEARCH, NAMED_CALL, NAMES, createOptionalRepeatedRole, createOptionalRole, createRepeatedRole, createSingleRole } from "./RoleForms.mjs";

const END_CALL = createRepeatedRole(["place", "text"], {
  column: createSingleRole(["value"]),
  call: NAMED_CALL,
  calledMethod: createOptionalRole(["name"]),
  calledOn: NAMES,
});

// Only about code. Each loop stands at the changed method; the judge of the loops joins them for each end method after its filter.
export const LOOPS_THROUGH_THE_METHOD = new EnrichmentDeclaration("loopsThroughTheMethod", {
  ...LIMITS_OF_A_SEARCH,
  loop: createOptionalRepeatedRole(["kind", "place", "text"], {
    direction: createSingleRole(["value"]),
    endMethod: createRepeatedRole(["name", "place"], { hop: createRepeatedRole(["name", "place", "text"], { call: NAMED_CALL }), endCall: END_CALL }),
  }),
}, ABOUT_1_ABSTRACTION);
