import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ABOUT_1_ABSTRACTION, LEFT_OUT, LINES, MARK, NAMED_CALL, NAMES, addOptionalFields, createOptionalRepeatedRole } from "./RoleForms.mjs";

const OPERATION = createOptionalRepeatedRole(["name", "place"], {
  parameter: NAMED_CALL,
  hasNoBody: MARK,
  readMember: NAMES,
  passedOn: addOptionalFields(createOptionalRepeatedRole(["place"]), ["name"]),
  line: LINES,
});

const MEMBERS_AND_OPERATIONS = Object.freeze({ member: NAMES, line: LINES, operation: OPERATION, leftOut: LEFT_OUT });

const FILLED_NAME = createOptionalRepeatedRole(["name"], { filledAt: createOptionalRepeatedRole(["place"]) });

// Only about code.
export const TYPE_USED_AS_A_PARAMETER = new EnrichmentDeclaration("typeUsedAsAParameter", {
  ...MEMBERS_AND_OPERATIONS,
  addedMember: NAMES,
  carrier: createOptionalRepeatedRole(["name", "place"], { ...MEMBERS_AND_OPERATIONS, carriedMember: createOptionalRepeatedRole(["name", "place"], { nameInTheCarrier: NAMED_CALL }), memberReadAfterCarrying: NAMES }),
  twin: createOptionalRepeatedRole(["name", "place"], MEMBERS_AND_OPERATIONS),
  filledTogether: addOptionalFields(createOptionalRepeatedRole(["place"], { filledName: FILLED_NAME, line: LINES }), ["name"]),
}, ABOUT_1_ABSTRACTION);
