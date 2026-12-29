import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ABOUT_1_ABSTRACTION, MARK, MODULE_ROOT, createOptionalRepeatedRole, createOptionalRole, createRepeatedRole, createSingleRole } from "./RoleForms.mjs";

// The 5 facts below the root choose the judge of a folder, and a script reports each settled one with no judge.
export const MODULE_AROUND_THE_FOLDER = new EnrichmentDeclaration("moduleAroundTheFolder", {
  moduleRoot: MODULE_ROOT,
  hasNoModuleForm: MARK,
  searchedOnlyThePatch: MARK,
  holdsOnlyPlacedTestFiles: MARK,
  exposedDomainType: MARK,
  importOfInOrOutCode: MARK,
  spiImplementedInsideTheApp: MARK,
  hiddenCrossing: createOptionalRepeatedRole(["text"]),
  settledExposure: createOptionalRepeatedRole(["name", "place", "text"], { moduleRoot: createSingleRole(["place"]), opening: createSingleRole(["place", "text"]), userFile: createOptionalRepeatedRole(["place"]) }),
  settledImport: createOptionalRepeatedRole(["name", "place", "text"], { importedFile: createSingleRole(["place"]) }),
  settledSpi: createOptionalRepeatedRole(["name", "place", "text"], { implementation: createRepeatedRole(["name", "place", "text"]) }),
  settledTestFileName: createOptionalRepeatedRole(["place", "text"], { namedFile: createOptionalRole(["name", "place"]) }),
}, ABOUT_1_ABSTRACTION);
