import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ABOUT_1_ABSTRACTION, LIMITS_OF_A_SEARCH, MARK, NAMED_CALL, NAMES, createOptionalRepeatedRole, createOptionalRole, createSingleRole } from "./RoleForms.mjs";

const TEST = createOptionalRepeatedRole(["kind", "place"], {
  step: NAMES,
  stepCount: createOptionalRole(["value"]),
  testMethod: NAMES,
  isChangedToo: MARK,
  hasTheNameOfTheClass: MARK,
  sharedWordCount: createSingleRole(["value"]),
  sharedFileNameWordCount: createSingleRole(["value"]),
});

// Only about code. memberCount is the number of the members of the class; the test plan asks about no class that holds data alone.
export const REACHING_TESTS = new EnrichmentDeclaration("reachingTests", {
  testedType: NAMED_CALL,
  memberCount: createOptionalRole(["value"]),
  supertype: NAMES,
  implementation: NAMES,
  topClass: createOptionalRepeatedRole(["name", "place"], { step: NAMES, entryMethod: createOptionalRepeatedRole(["name", "place"]) }),
  test: TEST,
  ...LIMITS_OF_A_SEARCH,
}, ABOUT_1_ABSTRACTION);
