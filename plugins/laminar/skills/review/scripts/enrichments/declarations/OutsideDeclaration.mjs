import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ABOUT_1_ABSTRACTION, LIMITS_OF_A_SEARCH, LINES } from "./RoleForms.mjs";

// Only about code: the declaration of a type that changed code only uses.
export const OUTSIDE_DECLARATION = new EnrichmentDeclaration("outsideDeclaration", { line: LINES, ...LIMITS_OF_A_SEARCH }, ABOUT_1_ABSTRACTION);
