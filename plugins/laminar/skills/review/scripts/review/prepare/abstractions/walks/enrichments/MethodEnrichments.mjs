import { ABSTRACTION_KINDS, CHANGE_KINDS, CHANGE_MODES, findDriver, Scale } from "../../../../../code/index.mjs";
import { CHANGED_BRANCHES } from "../../../../../enrichments/declarations/ChangedBranches.mjs";
import { COMMENTS_WITH_THE_CODE_BELOW } from "../../../../../enrichments/declarations/CommentsWithTheCodeBelow.mjs";
import { LOOPS_THROUGH_THE_METHOD } from "../../../../../enrichments/declarations/LoopsThroughTheMethod.mjs";
import { CALLS_INSIDE_CALL_ARGUMENTS, FUNCTIONS_INSIDE_CALL_ARGUMENTS, OPEN_CONSTRUCTS } from "../../../../../enrichments/declarations/OpenConstructs.mjs";
import { SIGNS_IN_THE_REVIEWED_LINES } from "../../../../../enrichments/declarations/SignsInTheReviewedLines.mjs";
import { createEnrichmentAbout, createItem, createMark, createNamedItems, createPlace, createPlaceOfSpan, createSearchedOnlyThePatch, listIdsOfTheTarget } from "./ItemForms.mjs";

const SCALES_THAT_MAY_HOLD_COMMENTS = new Set([Scale.CLASS.name, Scale.METHOD.name, Scale.VARIABLE.name]);

const mayHoldComments = abstraction => SCALES_THAT_MAY_HOLD_COMMENTS.has(abstraction.scale) && abstraction.kind !== ABSTRACTION_KINDS.DOCUMENT_SECTION
  && Boolean(abstraction.lines) && abstraction.changeKind !== CHANGE_KINDS.REFERENCE;

const isInALanguageWithComments = filePath => {
  const driver = findDriver(filePath);
  return Boolean(driver) && !driver.holdsProse && !driver.holdsKeyTrees;
};

// A class that stands for its file and a key of a key tree have no lines that a script reads for signs.
function hasLinesThatAreRead(abstraction, enclosingAbstraction) {
  const driver = findDriver(abstraction.path);
  if (driver?.holdsKeyTrees) return false;
  if (abstraction.scale !== Scale.CLASS.name) return true;
  return abstraction.kind !== ABSTRACTION_KINDS.FILE && (Boolean(driver?.fileHoldsTypesOnly) || enclosingAbstraction?.scale === Scale.CLASS.name);
}

function createSigns(abstraction, enclosingAbstraction) {
  const facts = abstraction.facts ?? {};
  const isAsked = facts.hiddenDependency !== undefined || facts.interactionAssertion !== undefined;
  if (!isAsked || !hasLinesThatAreRead(abstraction, enclosingAbstraction)) return [];
  const items = [...createMark("hiddenDependency", facts.hiddenDependency), ...createMark("interactionAssertion", facts.interactionAssertion)];
  return [createEnrichmentAbout(SIGNS_IN_THE_REVIEWED_LINES, listIdsOfTheTarget(abstraction), items)];
}

function createOpenConstructs(abstraction) {
  const { openConstructs, callArgumentCalls = [], callArgumentFunctions = [], path } = abstraction;
  if (!openConstructs) return [];
  const constructs = openConstructs.constructs.length === 0 ? [] : [
    { role: "deepestLine", place: createPlace(path, openConstructs.deepestLine.line), text: openConstructs.deepestLine.text },
    ...openConstructs.constructs.map(({ line, text }) => ({ role: "openConstruct", place: createPlace(path, line), text })),
  ];
  const calls = callArgumentCalls.map(({ line, outer, inner }) => createItem("innerCall", { name: inner, place: createPlace(path, line) }, [{ role: "outerCall", name: outer }]));
  const functions = callArgumentFunctions.map(({ line, text, depth, outerLine }) => createItem("function", { place: createPlace(path, line), text },
    [{ role: "depth", value: depth }, ...(outerLine === null ? [] : [{ role: "outerFunction", place: createPlace(path, outerLine) }])]));
  const ids = listIdsOfTheTarget(abstraction);
  return [
    createEnrichmentAbout(OPEN_CONSTRUCTS, ids, constructs),
    createEnrichmentAbout(CALLS_INSIDE_CALL_ARGUMENTS, ids, calls),
    createEnrichmentAbout(FUNCTIONS_INSIDE_CALL_ARGUMENTS, ids, functions),
  ];
}

function createChangedBranches(abstraction) {
  const { changedBranches, path } = abstraction;
  if (!changedBranches) return [];
  const items = [
    { role: "branchCount", value: changedBranches.counted },
    { role: "changedBranchCount", value: changedBranches.onChangedLines },
    ...changedBranches.lines.map(line => ({ role: "changedLine", place: createPlace(path, line) })),
  ];
  return [createEnrichmentAbout(CHANGED_BRANCHES, listIdsOfTheTarget(abstraction), items)];
}

// An empty list says that nobody found a comment, so a thing where nobody could look, such as a folder, gets no enrichment.
function createComments(abstraction, mode) {
  const { comments, path } = abstraction;
  const wasLookedAt = Boolean(comments) && mode !== CHANGE_MODES.SHAPE && mayHoldComments(abstraction) && isInALanguageWithComments(path);
  if (!comments?.length && !wasLookedAt) return [];
  const items = (comments ?? []).map(comment => createItem("comment", { place: createPlace(path, comment.from, comment.to), text: comment.text },
    [{ role: "codeBelow", place: createPlace(path, comment.codeBelow.line), text: comment.codeBelow.text }, ...createMark("namesOnlyAPhase", comment.isPhaseComment)]));
  return [createEnrichmentAbout(COMMENTS_WITH_THE_CODE_BELOW, listIdsOfTheTarget(abstraction), items)];
}

const createEndCallItem = (endPath, { line, col, call, callee, on, text }) => createItem("endCall", { place: createPlace(endPath, line), text },
  [{ role: "column", value: col }, { role: "call", name: call }, ...createNamedItems("calledMethod", callee ? [callee] : []), ...createNamedItems("calledOn", on)]);

const createEndMethodItem = ({ hops, end, endCalls }) => createItem("endMethod", { name: end.method, place: createPlaceOfSpan(end) }, [
  ...hops.map(hop => createItem("hop", { name: hop.method, place: createPlace(hop.path, hop.line), text: hop.text }, [{ role: "call", name: hop.call }])),
  ...endCalls.map(endCall => createEndCallItem(end.path, endCall)),
]);

function createLoops(abstraction, isAPatch) {
  const { ioReach } = abstraction;
  if (!ioReach) return [];
  const loops = [...ioReach.down, ...ioReach.up].map(({ direction, loop, ends }) => createItem("loop", { kind: loop.form, place: createPlace(loop.path, loop.line), text: loop.text },
    [{ role: "direction", value: direction }, ...ends.map(createEndMethodItem)]));
  return [createEnrichmentAbout(LOOPS_THROUGH_THE_METHOD, listIdsOfTheTarget(abstraction), [...createSearchedOnlyThePatch(isAPatch), ...loops])];
}

export function createEnrichmentsOfTheMethodLines(abstraction, { mode, enclosingAbstraction }) {
  return [
    ...createSigns(abstraction, enclosingAbstraction),
    ...createOpenConstructs(abstraction),
    ...createChangedBranches(abstraction),
    ...createComments(abstraction, mode),
    ...createLoops(abstraction, mode === CHANGE_MODES.PATCH),
  ];
}
