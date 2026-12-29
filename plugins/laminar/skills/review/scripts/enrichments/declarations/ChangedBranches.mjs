import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ABOUT_1_ABSTRACTION, createOptionalRepeatedRole, createSingleRole } from "./RoleForms.mjs";

// Only about code: a method has it also where none of its branches changed.
export const CHANGED_BRANCHES = new EnrichmentDeclaration("changedBranches", {
  branchCount: createSingleRole(["value"]),
  changedBranchCount: createSingleRole(["value"]),
  changedLine: createOptionalRepeatedRole(["place"]),
}, ABOUT_1_ABSTRACTION);
