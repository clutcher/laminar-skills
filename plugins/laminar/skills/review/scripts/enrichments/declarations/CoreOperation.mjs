import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { LEFT_OUT, LINES, NAMED_CALL, createOptionalRepeatedRole, createOptionalRole, createSingleRole } from "./RoleForms.mjs";

const FOLDERS = createOptionalRepeatedRole(["place"]);

const SECTIONS = createOptionalRepeatedRole(["name"], { line: LINES });

const IMPLEMENTATION = createOptionalRole(["name", "place"]);

// Only about code. The target is the type at the boundary of the domain, with its methods where they are judged.
export const CORE_OPERATION = new EnrichmentDeclaration("coreOperation", {
  type: createSingleRole(["recordId", "place"], { section: SECTIONS }),
  implementation: IMPLEMENTATION,
  core: createSingleRole(["place"], { folder: FOLDERS, importingGroup: createOptionalRepeatedRole([], { folder: FOLDERS }) }),
  operation: createOptionalRepeatedRole(["name", "place"]),
  ownOutput: createOptionalRepeatedRole(["name"], { parameterType: NAMED_CALL, resultOf: NAMED_CALL }),
  neighbour: createOptionalRepeatedRole(["name", "place"], { implementation: IMPLEMENTATION, section: SECTIONS }),
  leftOut: LEFT_OUT,
});
