import { DECLARED_BY_THE_SCHEMA } from "../../../../../enrichments/declarations/DeclaredByTheSchema.mjs";
import { ENTRY_BOUNDARY } from "../../../../../enrichments/declarations/EntryBoundary.mjs";
import { createEnrichmentAbout, createItem, createLeftOut, createLines, createMark, createNamedItems, createPlace, createPlaceOfSpan } from "./ItemForms.mjs";

const createDeclaredElsewhere = found => (found.declaredInAnotherFile ?? []).flatMap(({ path, lines }) => createLines(path, lines, "declaredLine"));

const createCallerPlaceItem = role => place => createItem(role, { place: createPlace(place.path, place.line), text: place.text }, [
  ...(place.displayName ? [{ role: "method", name: place.displayName }] : []),
  ...createMark("mayDecide", place.decision),
  ...createLines(place.path, place.lines),
  ...createLines(place.path, place.declaredAbove, "declaredLine"),
  ...createDeclaredElsewhere(place),
]);

const listLinesOfAFill = fill => [
  ...createLines(fill.path, fill.lines),
  ...createDeclaredElsewhere(fill),
  ...createLines(fill.path, fill.declaredInTheFile, "declaredInTheFile"),
];

const createConditionCallItem = call => createItem("conditionCall", { name: call.displayName, place: createPlaceOfSpan(call) }, listLinesOfAFill(call));

const createFillItem = fill => createItem("fill", { ...(fill.displayName ? { name: fill.displayName } : {}), place: createPlaceOfSpan(fill) },
  [...listLinesOfAFill(fill), ...(fill.conditionCalls ?? []).map(createConditionCallItem)]);

const createDeclaredTypeItem = declared => createItem("declaredType", { kind: declared.kind, name: declared.name, place: createPlace(declared.path, declared.line, declared.to) },
  createLines(declared.path, declared.lines));

const createComparedFieldItem = field => createItem("comparedField", { name: field.displayName, place: createPlace(field.path, field.line) }, [
  { role: "type", name: field.typeText },
  ...createLines(field.path, field.lines),
  ...(field.declaredType ? [createDeclaredTypeItem(field.declaredType)] : []),
]);

const createCallerApplicationItem = caller => createItem("callerApplication", { name: caller.application },
  [...caller.reached.map(createCallerPlaceItem("reachedAt")), ...caller.readPlaces.map(createCallerPlaceItem("readAt"))]);

function createEntryBoundary(entry, targetAbstractions) {
  const { enclosingType } = entry;
  const items = [
    { role: "application", name: entry.application },
    createItem("enclosingType", { name: enclosingType.name, place: createPlace(enclosingType.path, enclosingType.line) }, [{ role: "displayName", name: enclosingType.displayName }]),
    ...(entry.route ? [{ role: "route", ...(entry.verb ? { name: entry.verb } : {}), value: entry.route }] : []),
    ...createLines(entry.path, entry.lines),
    ...createNamedItems("typeWithTheSameName", entry.sameNameOnOtherTypes),
    ...(entry.notSearched ? [createLeftOut("callers", undefined, entry.notSearched)] : []),
    ...entry.stopped.map(text => createLeftOut("places", undefined, text)),
    ...(entry.leftOut ?? []).map(({ name, value }) => createLeftOut(name, value)),
    ...entry.fills.map(createFillItem),
    ...entry.callers.map(createCallerApplicationItem),
    ...entry.comparedFields.map(createComparedFieldItem),
  ];
  return createEnrichmentAbout(ENTRY_BOUNDARY, [targetAbstractions.giveIdOfTheBoundary(entry)], items);
}

function createDeclaredByTheSchema(form, targetAbstractions) {
  const classId = targetAbstractions.giveIdOfTheType({ path: form.file, from: form.line, to: form.to, name: form.name });
  const { file, line, displayName } = form.declaredBySchema;
  return createEnrichmentAbout(DECLARED_BY_THE_SCHEMA, [classId], [{ role: "typeOfTheSchema", name: displayName, place: createPlace(file, line) }]);
}

export const createEnrichmentsOfTheBoundaries = ({ entryBoundaries = [], codeForms = [] }, targetAbstractions) => ({
  entryBoundaries: entryBoundaries.map(entry => createEntryBoundary(entry, targetAbstractions)),
  codeForms: codeForms.map(form => createDeclaredByTheSchema(form, targetAbstractions)),
});
