import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { MARK, createRepeatedRole, createSingleRole } from "./RoleForms.mjs";

// Only about code. The fields of 1 group have their comments together, so the target may hold several ids.
export const COMMENTS_WITH_THE_CODE_BELOW = new EnrichmentDeclaration("commentsWithTheCodeBelow", {
  comment: createRepeatedRole(["place", "text"], { codeBelow: createSingleRole(["place", "text"]), namesOnlyAPhase: MARK }),
});
