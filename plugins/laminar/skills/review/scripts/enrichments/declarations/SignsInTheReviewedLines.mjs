import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { MARK } from "./RoleForms.mjs";

// Only about code. The signs are read from the lines under review: the changed lines, or the whole file where files are named.
export const SIGNS_IN_THE_REVIEWED_LINES = new EnrichmentDeclaration("signsInTheReviewedLines", { hiddenDependency: MARK, interactionAssertion: MARK });
