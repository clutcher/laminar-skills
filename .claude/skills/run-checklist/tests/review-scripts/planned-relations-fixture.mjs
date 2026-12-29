import path from "node:path";
import { createItem, createPlannedReview, scripts } from "./planned-review-fixture.mjs";
import { PlannedReview } from "./review-of-a-change-fixture.mjs";

const { chooseJudgeCalls } = await import(path.join(scripts, "review/judges/ChoiceOfTheJudgeCalls.mjs"));
const { numberTheJudgeCalls } = await import(path.join(scripts, "review/judges/JudgeCalls.mjs"));
const { CHANGED_LINES_OF_THE_FILES } = await import(path.join(scripts, "enrichments/declarations/ChangedLinesOfTheFiles.mjs"));
const { ENTRY_BOUNDARY } = await import(path.join(scripts, "enrichments/declarations/EntryBoundary.mjs"));
const { LOOPS_THROUGH_THE_METHOD } = await import(path.join(scripts, "enrichments/declarations/LoopsThroughTheMethod.mjs"));

const NO_RUN_FOLDER = undefined;

const createLinePlace = (source, fromLine, toLine = fromLine) => ({ source, fromLine, toLine });

const createLines = (role, source, lines = []) => lines.map(({ line, text }) => createItem(role, { place: createLinePlace(source, line), text }));

const createNames = (role, names = []) => names.map(name => createItem(role, { name }));

const createChangedLines = changedLines => ({ about: [CHANGED_LINES_OF_THE_FILES, Object.entries(changedLines).map(([source, { lines, removedAfter }]) => createItem("file", { place: { source } }, [
  ...lines.map(([from, to]) => createItem("changed", { place: createLinePlace(source, from, to) })),
  ...removedAfter.map(line => createItem("removedAfter", { place: createLinePlace(source, line) })),
]))], ids: [] });

// A review of the given abstractions and enrichments, up to the calls that the judges of the filter get.
function planTheCalls({ changes = [], ruleCache = { read: () => null }, ...review }) {
  const { contentOfTheFile, given } = createPlannedReview(review);
  const built = { abstractionsFile: { ...contentOfTheFile, changes }, enrichments: given.enrichments, runFacts: given.runFacts };
  const { judgeCalls, ...choice } = chooseJudgeCalls(built, ruleCache);
  return new PlannedReview(NO_RUN_FOLDER, { ...built, runFacts: { ...built.runFacts, ...choice, judgeCalls: numberTheJudgeCalls(judgeCalls, built.runFacts.judgedOrder) } });
}

const createFill = fill => createItem("fill", { name: fill.displayName, place: createLinePlace(fill.path, fill.from, fill.to) }, [
  ...createLines("line", fill.path, fill.lines),
  ...(fill.conditionCalls ?? []).map(call => createItem("conditionCall", { name: call.displayName, place: createLinePlace(call.path, call.from, call.to) }, [
    ...createLines("line", call.path, call.lines),
    ...createLines("declaredInTheFile", call.path, call.declaredInTheFile),
  ])),
]);

const createCallerPlace = role => place => createItem(role, { place: createLinePlace(place.path, place.line), text: place.text }, [
  ...createNames("method", [place.displayName].filter(Boolean)),
  ...(place.decision ? [createItem("mayDecide")] : []),
  ...createLines("line", place.path, place.lines),
  ...createLines("declaredLine", place.path, place.declaredAbove),
]);

const createCaller = ({ application, reached, readPlaces }) => createItem("callerApplication", { name: application }, [...reached.map(createCallerPlace("reachedAt")), ...readPlaces.map(createCallerPlace("readAt"))]);

const createComparedField = field => createItem("comparedField", { name: field.displayName, place: createLinePlace(field.path, field.line) }, [
  createItem("type", { name: field.typeText }),
  ...createLines("line", field.path, field.lines),
  createItem("declaredType", { kind: field.declaredType.kind, name: field.declaredType.name, place: createLinePlace(field.declaredType.path, field.declaredType.line, field.declaredType.to) }, createLines("line", field.declaredType.path, field.declaredType.lines)),
]);

const createEntryBoundary = ({ enclosingType, ...boundary }) => ({ about: [ENTRY_BOUNDARY, [
  createItem("application", { name: boundary.application }),
  createItem("enclosingType", { name: enclosingType.name, place: createLinePlace(enclosingType.path, enclosingType.line) }, [createItem("displayName", { name: enclosingType.displayName })]),
  ...(boundary.route === undefined ? [] : [createItem("route", { name: boundary.verb, value: boundary.route })]),
  ...createLines("line", boundary.path, boundary.lines),
  ...createNames("typeWithTheSameName", boundary.sameNameOnOtherTypes),
  ...boundary.stopped.map(text => createItem("leftOut", { name: "places", text })),
  ...boundary.fills.map(createFill),
  ...boundary.callers.map(createCaller),
  ...(boundary.comparedFields ?? []).map(createComparedField),
]], ids: [...boundary.abstractionIds] });

const createAbstractionOfTheBoundary = ({ abstractionIds: [id], name, displayName, path: source, line, to }) => ({ id, scale: "variable", name, shownName: displayName, namePlace: createLinePlace(source, line), places: [createLinePlace(source, line, to)] });

const CHANGE_KIND_BY_WORD_MAP = new Map([["CREATED", "created"], ["INTERNALS_CHANGED", "internals modified"]]);

const createChangeOfTheBoundary = ({ abstractionIds: [abstractionId], changeKind }) => ({ abstractionId, kind: CHANGE_KIND_BY_WORD_MAP.get(changeKind) });

// 1 entry boundary has its abstraction, its lines, what fills it and its callers.
export const planTheCallsOfTheEntryBoundaries = (entryBoundaries, { changedLines = {}, ...given } = {}) => planTheCalls({
  abstractions: entryBoundaries.map(createAbstractionOfTheBoundary),
  changes: entryBoundaries.map(createChangeOfTheBoundary),
  enrichments: [...entryBoundaries.map(createEntryBoundary), createChangedLines(changedLines)],
  filter: { judges: ["judge-design-entry-boundary"] },
  ...given,
});

const createHop = hop => createItem("hop", { name: hop.method, place: createLinePlace(hop.path, hop.line), text: hop.text }, createNames("call", [hop.call]));

const createEndCall = source => endCall => createItem("endCall", { place: createLinePlace(source, endCall.line), text: endCall.text }, [
  createItem("column", { value: endCall.col }),
  ...createNames("call", [endCall.call]),
  ...createNames("calledMethod", [endCall.callee].filter(Boolean)),
  ...createNames("calledOn", endCall.on),
]);

const createLoop = ({ direction, loop, ends }) => createItem("loop", { kind: loop.form, place: createLinePlace(loop.path, loop.line), text: loop.text }, [
  createItem("direction", { value: direction }),
  ...ends.map(({ hops, end, endCalls }) => createItem("endMethod", { name: end.method, place: createLinePlace(end.path, end.from, end.to) }, [...hops.map(createHop), ...endCalls.map(createEndCall(end.path))])),
]);

const readFirstLine = ({ down, up }) => [...down, ...up][0].loop.line;

const createMethodWithLoops = ({ displayName, path: source, ioReach }, index) => ({
  abstraction: { id: `A${index + 1}`, scale: "method", name: displayName.split("#")[1], shownName: displayName, namePlace: createLinePlace(source, readFirstLine(ioReach)), places: [createLinePlace(source, readFirstLine(ioReach))] },
  enrichment: { about: [LOOPS_THROUGH_THE_METHOD, [...ioReach.down, ...ioReach.up].map(createLoop)], ids: [`A${index + 1}`] },
});

function createEndMethods(ioChainAbstractions) {
  const ends = ioChainAbstractions.flatMap(({ abstraction: { ioReach } }) => [...ioReach.down, ...ioReach.up]).flatMap(({ ends: reached }) => reached.map(({ end }) => end));
  return [...new Map(ends.map(end => [`${end.path}:${end.from}`, end])).values()].map((end, index) => {
    const place = createLinePlace(end.path, end.from, end.to);
    return { id: `A${ioChainAbstractions.length + index + 1}`, scale: "method", name: end.method.split("#")[1], shownName: end.method, namePlace: createLinePlace(end.path, end.from), places: [place] };
  });
}

// 1 changed method has the loops that run through it, each with its hops down to the end methods.
export function planTheCallsOfTheLoops(ioChainAbstractions, given = {}) {
  const methods = ioChainAbstractions.map(({ abstraction }, index) => createMethodWithLoops(abstraction, index));
  return planTheCalls({
    abstractions: [...methods.map(({ abstraction }) => abstraction), ...createEndMethods(ioChainAbstractions)],
    enrichments: methods.map(({ enrichment }) => enrichment),
    filter: { judges: ["judge-performance-io-paths"] },
    ...given,
  });
}
