import { PATH_BEHIND_THE_ENTRY_METHOD, PATH_FROM_THE_ENTRY_METHOD } from "../../../../../enrichments/declarations/BoundaryPath.mjs";
import { CHAIN_GROUP } from "../../../../../enrichments/declarations/ChainGroup.mjs";
import { IN_OUT_OPERATION } from "../../../../../enrichments/declarations/InOutOperation.mjs";
import { REBUILT_VALUE } from "../../../../../enrichments/declarations/RebuiltValue.mjs";
import { BOUNDARY_PATH_KINDS } from "../BoundaryPathsWalk.mjs";
import { createCount, createEnrichmentAbout, createItem, createLeftOut, createLeftOutWhere, createLines, createMark, createNamedItems, createPlace, createPlaceOfSpan } from "./ItemForms.mjs";

const createCalledAt = calledAt => calledAt.map(({ displayName, path, line }) => ({ role: "calledAt", name: displayName, place: createPlace(path, line) }));

const createChainMethod = (role, extraFields) => method => createItem(role, { ...extraFields(method), name: method.displayName, place: createPlaceOfSpan(method) }, [
  ...createMark("start", method.start),
  ...createCalledAt(method.calledAt),
  ...createCount("callersOutside", method.callersOutside),
  ...createLeftOutWhere(method.stopped, "callers"),
  ...createLines(method.path, method.lines),
]);

function createChainGroup(group, targetAbstractions) {
  const idByMethodMap = new Map(group.methods.map(method => [method, targetAbstractions.giveIdOfTheMethod(method)]));
  const items = [
    ...group.methods.map(createChainMethod("method", method => ({ recordId: idByMethodMap.get(method) }))),
    ...group.stops.map(createChainMethod("stop", () => ({}))),
  ];
  return createEnrichmentAbout(CHAIN_GROUP, [...new Set(idByMethodMap.values())], items);
}

const createSinkItem = sink => createItem("sink", { name: sink.displayName, place: createPlace(sink.path, sink.line), text: sink.text }, [
  { role: "call", name: sink.call },
  ...createNamedItems("calledOn", sink.on),
  ...createLeftOutWhere(sink.leftOutReceiverCount, "receivers", sink.leftOutReceiverCount),
]);

const createCallBelow = ({ displayName, path, line, text }) => ({ role: "callBelow", name: displayName, place: createPlace(path, line), text });

const createEntryMethodItem = method => createItem("entryMethod", { name: method.displayName, place: createPlaceOfSpan(method) }, [
  ...createMark("showsOnlyTheSignatureAndTheCall", method.shown === "signature and call lines"),
  ...createLines(method.path, method.lines),
  ...method.calls.map(createCallBelow),
]);

const createPassedToItem = ownPath => method => createItem("passedTo", { name: method.displayName, place: createPlaceOfSpan(method) },
  [{ role: "calledAt", place: createPlace(ownPath, method.calledAt) }, ...createLines(method.path, method.lines)]);

function createBoundaryPath(path) {
  const isInner = path.kind === BOUNDARY_PATH_KINDS.INNER;
  const items = [
    ...createLines(path.path, path.lines),
    ...path.sinks.map(createSinkItem),
    ...(isInner ? path.entryMethods.map(createEntryMethodItem) : path.passedTo.map(createPassedToItem(path.path))),
    ...(path.leftOut ?? []).map(({ name, value }) => createLeftOut(name, value)),
  ];
  return createEnrichmentAbout(isInner ? PATH_FROM_THE_ENTRY_METHOD : PATH_BEHIND_THE_ENTRY_METHOD, [path.abstractionId], items);
}

function createInOutOperation(operation, targetAbstractions) {
  const lines = operation.lines.map(({ line, text }) => createItem("line", { place: createPlace(operation.path, line), text }, createMark("mayDecide", operation.decisionLines.includes(line))));
  return createEnrichmentAbout(IN_OUT_OPERATION, [targetAbstractions.giveIdOfTheMethod(operation)], [{ role: "side", value: operation.side, text: operation.shape }, ...lines]);
}

const createCallsOutside = (path, calls) => calls.map(({ callee, line }) => ({ role: "callOutsideTheValue", name: callee, place: createPlace(path, line) }));

const createOtherInnerAbstraction = other => createItem("otherInnerAbstraction", { name: other.displayName, place: createPlaceOfSpan(other) },
  [...createCallsOutside(other.path, other.callsOutside), ...createLines(other.path, other.lines)]);

function createRebuiltValue(rebuilt, targetAbstractions) {
  const { value } = rebuilt;
  const items = [
    { role: "parameterType", name: rebuilt.parameterType },
    createItem("valueType", { name: value.name, place: createPlaceOfSpan(value) }, createLines(value.path, value.lines)),
    ...createCallsOutside(rebuilt.path, rebuilt.callsOutside),
    ...createLines(rebuilt.path, rebuilt.lines),
    ...rebuilt.callers.map(({ displayName, path, line, text }) => ({ role: "caller", name: displayName, place: createPlace(path, line), text })),
    ...rebuilt.otherInnerAbstractions.map(createOtherInnerAbstraction),
  ];
  return createEnrichmentAbout(REBUILT_VALUE, [...new Set([targetAbstractions.giveIdOfTheMethod(rebuilt), targetAbstractions.giveIdOfTheType(value)])], items);
}

const compareByKind = (left, right) => Number(left.kind !== BOUNDARY_PATH_KINDS.INNER) - Number(right.kind !== BOUNDARY_PATH_KINDS.INNER);

export const createEnrichmentsOfTheCalls = ({ inOutOperations = [], rebuiltValues = [], chainGroups = [], boundaryPaths = [] }, targetAbstractions) => [
  ...inOutOperations.map(operation => createInOutOperation(operation, targetAbstractions)),
  ...rebuiltValues.map(rebuilt => createRebuiltValue(rebuilt, targetAbstractions)),
  ...chainGroups.map(group => createChainGroup(group, targetAbstractions)),
  ...[...boundaryPaths].sort(compareByKind).map(createBoundaryPath),
];
