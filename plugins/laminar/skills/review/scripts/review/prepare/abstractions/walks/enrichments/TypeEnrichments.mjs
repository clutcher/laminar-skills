import { Scale } from "../../../../../code/index.mjs";
import { CORE_OPERATION } from "../../../../../enrichments/declarations/CoreOperation.mjs";
import { MEMBER_GROUPS } from "../../../../../enrichments/declarations/MemberGroups.mjs";
import { TYPE_USED_AS_A_PARAMETER } from "../../../../../enrichments/declarations/TypeUsedAsAParameter.mjs";
import { TYPES_NAMED_BY_A_VARIANT_WORD } from "../../../../../enrichments/declarations/TypesNamedByAVariantWord.mjs";
import { createCount, createEnrichmentAbout, createItem, createLeftOutWhere, createLines, createMark, createNamedItems, createPlace, createPlaceOfSpan } from "./ItemForms.mjs";

const createVariantTypeItem = targetAbstractions => type => createItem("type", { recordId: targetAbstractions.giveIdOfTheType(type), place: createPlaceOfSpan(type) }, [
  { role: "variantWord", name: type.variantWord },
  ...type.members.map(({ name, line }) => ({ role: "member", name, place: createPlace(type.path, line) })),
  ...createLines(type.path, type.lines),
]);

function createVariantTypes(variant, targetAbstractions) {
  const items = [
    { role: "namePattern", text: variant.namePattern },
    ...variant.types.map(createVariantTypeItem(targetAbstractions)),
    ...variant.namedTogether.map(({ path, line, text }) => ({ role: "namedTogether", place: createPlace(path, line), text })),
  ];
  return createEnrichmentAbout(TYPES_NAMED_BY_A_VARIANT_WORD, [...new Set(variant.types.map(type => targetAbstractions.giveIdOfTheType(type)))], items);
}

const createFieldItem = ownPath => ({ name, line, text, typeText }) => createItem("field", { name, place: createPlace(ownPath, line), text }, typeText ? [{ role: "type", name: typeText }] : []);

const createMemberMethodItem = ownPath => method => createItem("method", { name: method.name, place: createPlace(ownPath, method.from, method.to) }, [
  { role: "displayName", name: method.displayName },
  ...createMark("isExposed", method.exposed),
  ...createNamedItems("readField", method.reads),
  ...createNamedItems("writtenField", method.writes),
  ...createNamedItems("takenType", method.takes),
  ...createNamedItems("returnedType", method.returns),
  ...createNamedItems("calledType", method.callsTypes),
  ...createNamedItems("calledMethod", method.calls),
  ...createNamedItems("callingMethod", method.calledBy),
  ...createCount("memberGroup", method.group),
]);

const createMemberGroupItem = ownPath => group => createItem("memberGroup", { value: group.number }, [
  ...createNamedItems("method", group.methods),
  ...createNamedItems("field", group.fields),
  ...createNamedItems("type", group.types),
  ...group.callsInto.map(({ from, callee, line }) => createItem("callInto", { name: callee, place: createPlace(ownPath, line) }, [{ role: "caller", name: from }])),
]);

function createMemberGroups(found) {
  const items = [
    ...found.fields.map(createFieldItem(found.path)),
    ...createNamedItems("sharedField", found.sharedFields),
    ...found.methods.map(createMemberMethodItem(found.path)),
    ...found.memberGroups.map(createMemberGroupItem(found.path)),
  ];
  return createEnrichmentAbout(MEMBER_GROUPS, found.abstractionIds, items);
}

const createOperationItem = operation => createItem("operation", { name: operation.displayName, place: createPlaceOfSpan(operation) }, [
  { role: "parameter", name: operation.parameter },
  ...createMark("hasNoBody", !operation.hasBody),
  ...createNamedItems("readMember", operation.reads),
  ...operation.passedOn.map(({ line, to }) => ({ role: "passedOn", ...(to ? { name: to } : {}), place: createPlace(operation.path, line) })),
  ...createLines(operation.path, operation.lines),
]);

const listItemsOfTheType = type => [
  ...createNamedItems("member", type.members),
  ...createLines(type.path, type.lines),
  ...type.operations.map(createOperationItem),
  ...createLeftOutWhere(type.operationsLeftOut, "operations", type.operationsLeftOut),
];

const createCarriedMemberItem = ({ member, as, path, line }) => createItem("carriedMember", { name: member, place: createPlace(path, line) }, [{ role: "nameInTheCarrier", name: as }]);

const createCarrierItem = carrier => createItem("carrier", { name: carrier.name, place: createPlaceOfSpan(carrier) },
  [...listItemsOfTheType(carrier), ...carrier.carried.map(createCarriedMemberItem), ...createNamedItems("memberReadAfterCarrying", carrier.readAfterCarrying)]);

const createFilledTogetherItem = filled => createItem("filledTogether", { ...(filled.displayName ? { name: filled.displayName } : {}), place: createPlaceOfSpan(filled) }, [
  ...filled.names.map(({ name, lines }) => createItem("filledName", { name }, lines.map(line => ({ role: "filledAt", place: createPlace(filled.path, line) })))),
  ...createLines(filled.path, filled.lines),
]);

function createParameterType(relation) {
  const items = [
    ...listItemsOfTheType(relation),
    ...createNamedItems("addedMember", relation.added),
    ...relation.carriers.map(createCarrierItem),
    ...relation.twins.map(twin => createItem("twin", { name: twin.name, place: createPlaceOfSpan(twin) }, listItemsOfTheType(twin))),
    ...relation.filledTogether.map(createFilledTogetherItem),
  ];
  return createEnrichmentAbout(TYPE_USED_AS_A_PARAMETER, [relation.abstractionId], items);
}

const createSections = (name, path, lines) => (lines.length ? [createItem("section", { name }, createLines(path, lines))] : []);

const createImplementation = implementation => (implementation ? [{ role: "implementation", name: implementation.name, place: createPlaceOfSpan(implementation) }] : []);

const createNeighbourItem = neighbour => createItem("neighbour", { name: neighbour.name, place: createPlaceOfSpan(neighbour) }, [
  ...createImplementation(neighbour.implementation),
  ...createSections("interface", neighbour.path, neighbour.interfaceLines),
  ...createSections("implementation", neighbour.implementation?.path ?? neighbour.path, neighbour.implementationLines),
]);

// A class that is judged whole gives its methods to the target, because the change names none of them.
function listTargetsOfTheCoreOperation(operation, typeId, targetAbstractions) {
  const isAClassJudgedWhole = id => {
    const judged = targetAbstractions.findJudged(id);
    return judged?.scale === Scale.CLASS.name && judged.judgedWhole && !(judged.path === operation.path && judged.name === operation.name);
  };
  const listMethodIds = () => operation.operations.map(method => targetAbstractions.giveIdOfTheMethod(method));
  return [...new Set([typeId, ...operation.abstractionIds.flatMap(id => (isAClassJudgedWhole(id) ? listMethodIds() : [id]))])];
}

function createCoreOperation(operation, targetAbstractions) {
  const typeId = targetAbstractions.giveIdOfTheType(operation);
  const implementationPath = operation.implementation?.path ?? operation.path;
  const { core } = operation;
  const leftOutNeighbourCount = operation.neighbourCount - operation.neighbours.length;
  const items = [
    createItem("type", { recordId: typeId, place: createPlaceOfSpan(operation) },
      [...createSections("interface", operation.path, operation.interfaceLines), ...createSections("implementation", implementationPath, operation.implementationLines)]),
    ...createImplementation(operation.implementation),
    createItem("core", { place: createPlace(core.level) }, [
      ...core.folders.map(folder => ({ role: "folder", place: createPlace(folder) })),
      ...core.importedBy.map(group => createItem("importingGroup", {}, group.map(folder => ({ role: "folder", place: createPlace(folder) })))),
    ]),
    ...operation.operations.map(method => ({ role: "operation", name: method.displayName, place: createPlaceOfSpan(method) })),
    ...operation.ownOutput.map(output => createItem("ownOutput", { name: output.operation }, [{ role: "parameterType", name: output.parameterType }, { role: "resultOf", name: output.resultOf }])),
    ...operation.neighbours.map(createNeighbourItem),
    ...createLeftOutWhere(leftOutNeighbourCount > 0, "neighbours", leftOutNeighbourCount),
  ];
  return createEnrichmentAbout(CORE_OPERATION, listTargetsOfTheCoreOperation(operation, typeId, targetAbstractions), items);
}

export const createEnrichmentsOfTheTypes = ({ variantTypes = [], memberGroups = [], parameterRelations = [], coreOperations = [] }, targetAbstractions) => ({
  variantTypes: variantTypes.map(variant => createVariantTypes(variant, targetAbstractions)),
  memberGroups: memberGroups.map(createMemberGroups),
  parameterRelations: parameterRelations.map(createParameterType),
  coreOperations: coreOperations.map(operation => createCoreOperation(operation, targetAbstractions)),
});
