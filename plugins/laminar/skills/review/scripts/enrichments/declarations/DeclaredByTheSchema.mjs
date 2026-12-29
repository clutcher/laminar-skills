import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ABOUT_1_ABSTRACTION, createSingleRole } from "./RoleForms.mjs";

// Only about code: the class is the form in code of a type of the schema, which has no record of its own.
export const DECLARED_BY_THE_SCHEMA = new EnrichmentDeclaration("declaredByTheSchema", { typeOfTheSchema: createSingleRole(["name", "place"]) }, ABOUT_1_ABSTRACTION);
