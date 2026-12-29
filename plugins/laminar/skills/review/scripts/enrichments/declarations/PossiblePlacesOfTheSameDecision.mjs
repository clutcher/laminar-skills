import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { LEFT_OUT, LIMITS_OF_A_SEARCH, MARK, MODULE_ROOT, createOptionalRepeatedRole, createOptionalRole, createRepeatedRole } from "./RoleForms.mjs";

const PLACES_IN_A_MODULE = createOptionalRepeatedRole(["place", "text"], { moduleRoot: MODULE_ROOT });

const MAPPINGS_OF_THE_2_TYPES = createOptionalRole([], {
  leftOut: LEFT_OUT,
  typeName: createRepeatedRole(["name"]),
  mapping: createOptionalRepeatedRole(["place", "text"], { moduleRoot: MODULE_ROOT, builtAt: createOptionalRole(["place", "text"]) }),
});

// Only about code. The fields of 1 group are searched together, so the target may hold several ids.
export const POSSIBLE_PLACES_OF_THE_SAME_DECISION = new EnrichmentDeclaration("possiblePlacesOfTheSameDecision", {
  searchedLanguageFamily: createOptionalRole(["name"]),
  moduleRoot: MODULE_ROOT,
  hasNoModuleForm: MARK,
  ...LIMITS_OF_A_SEARCH,
  sameWords: createOptionalRepeatedRole(["kind", "name"], {
    foundPlace: createOptionalRepeatedRole(["place", "text"], { moduleRoot: MODULE_ROOT, usedAs: createOptionalRole(["name", "value"]) }),
    leftOut: LEFT_OUT,
    memberCount: createOptionalRole(["value"]),
    sharedMemberCount: createOptionalRole(["value"]),
    usesInOtherModules: createOptionalRepeatedRole(["name"], { foundPlace: PLACES_IN_A_MODULE, leftOut: LEFT_OUT }),
    mappingsOfThe2Types: MAPPINGS_OF_THE_2_TYPES,
  }),
});
