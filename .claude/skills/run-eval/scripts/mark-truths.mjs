// What the marks of the abstractions.json of a run say of a thing: its role in an application, what stands inside it, the outer type its name leaves out and whether it is judged whole.
import { BodyAvailability, BoundaryRank, PARTS_OF_AN_ABSTRACTION, ReviewScope, Scale, TestRole } from "../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";
import { CHANGE_KINDS, CHANGE_MODES, countPhaseMarks, findDriver, isTestPath } from "../../../../plugins/laminar/skills/review/scripts/code/index.mjs";
import { SCALES_OF_A_FOLDER, findListedUnderByTheEnclosing } from "../../../../plugins/laminar/skills/review/scripts/review/abstractions/ReviewedAbstractions.mjs";

// With nothing beside the file to compare with, the check sees no fault that another true value leaves open: a test, a helper and a hook for each other, a rank of a module, a domain model, an implementation or an entry for each other or left out, a wrong count of steps, a mark of a whole folder, a lost mark of a whole type, a lost outer type, a lost mark of a test runner, a shape that lost the mark of each type with no method body, and a method with a body that says it has none where its 1 line reads as a signature.
export const MarkUntruth = Object.freeze({
  UNKNOWN_MARK: "a record holds a mark or a value that is unknown",
  EMPTY_FIELD: "a field of marks holds no mark",
  TEST_ROLE_OUTSIDE_TEST_CODE: "a thing outside test code has a test role",
  TEST_CODE_WITH_NO_TEST_ROLE: "a thing in test code has no test role",
  ROLE_OF_A_TEST_METHOD_ON_ANOTHER_THING: "a thing that is no method is a test, a helper or a hook",
  RANK_OF_A_SYSTEM_WRONG: "a system has another rank than the system boundary",
  RANK_OF_A_SYSTEM_ELSEWHERE: "a thing that is no system has the rank of a system boundary",
  ROLE_IN_A_DOCUMENT: "a thing of a document has a role in an application",
  TEST_RUNNER_MARK_ON_NO_SYSTEM: "a thing that is no system lacks a test runner",
  WHOLE_OUTSIDE_THE_WHOLE_FILES: "a thing is judged whole and its file is not judged whole",
  OUTER_TYPE_OF_A_CHANGED_TYPE: "an outer type is left out of the name of a thing that is no mentioned type",
  OUTER_TYPE_IS_THE_NAME: "the outer type that a use leaves out is the name itself",
  NO_BODY_OUTSIDE_A_SHAPE: "a body is said not given outside a shape",
  NO_BODY_ON_ANOTHER_THING: "a body is said not given on a thing that is no type and no method",
  METHOD_WITH_NO_BODY_OF_MORE_LINES: "a method with no body has more than 1 line",
  METHOD_WITH_NO_BODY_IN_THE_TREE: "a method with no body is listed under another thing",
  METHOD_OUTSIDE_THE_TREE_WITH_A_BODY: "a method that is listed under nothing is not said to have no body",
  TYPE_WITH_NO_BODY_HOLDS_A_METHOD_BODY: "a type with no method body holds a method with a body",
  TYPE_HOLDS_NO_METHOD_BODY: "a type holds no method with a body and is not said to have none",
  COUNT_OF_STEPS_WITH_NO_CODE: "a count of steps stands where no script counts steps",
  PHASE_MARKS_OUTSIDE_A_TEST_METHOD: "a count of phase marks stands on a thing that is no test method",
  OTHER_COUNT_OF_PHASE_MARKS: "the lines of the method hold another count of phase marks",
});

export const MarkException = Object.freeze({
  SHAPE_THAT_MARKS_NO_TYPE: "a type with no method body in a shape that marks no type, as an earlier release wrote its runs",
});

const LISTED_VALUES_BY_MARK_MAP = new Map([
  ["testRole", Object.values(TestRole)],
  ["boundaryRank", Object.values(BoundaryRank)],
  ["availability", Object.values(BodyAvailability)],
  ["reviewScope", Object.values(ReviewScope)],
]);

const ROLES_OF_A_TEST_METHOD = new Set([TestRole.TEST, TestRole.HELPER, TestRole.HOOK]);

const SCALES_WITH_A_BODY_OF_A_SHAPE = new Set([Scale.CLASS, Scale.METHOD]);

const isNotGiven = abstraction => abstraction.body?.availability === BodyAvailability.NOT_GIVEN;

const holdsTheLines = (outer, inner) => outer.source === inner.source && outer.fromLine <= inner.fromLine && (inner.toLine ?? inner.fromLine) <= (outer.toLine ?? outer.fromLine);

class MarkCheck {
  constructor(file, readCopy, { isComparedWithTheRun = false } = {}) {
    this.isComparedWithTheRun = isComparedWithTheRun;
    this.file = file;
    this.readCopy = readCopy;
    this.isOfADocumentRun = file.mode === CHANGE_MODES.DOCUMENT;
    this.isOfAShapeRun = file.mode === CHANGE_MODES.SHAPE;
    this.wholeFilePaths = new Set(file.wholeFiles?.paths ?? []);
    this.abstractionByIdMap = new Map(file.abstractions.map(abstraction => [abstraction.id, abstraction]));
    this.inputsByIdMap = new Map(file.judgedOrder.map(inputs => [inputs.judgedId, inputs]));
    const methods = file.abstractions.filter(({ scale }) => scale === Scale.METHOD);
    this.methodsWithABodyBySourceMap = Map.groupBy(methods.filter(method => !isNotGiven(method)), ({ places: [place] }) => place.source);
    this.marksATypeWithNoBody = file.abstractions.some(abstraction => abstraction.scale === Scale.CLASS && isNotGiven(abstraction));
    this.untruths = [];
    this.exceptions = [];
  }

  run() {
    for (const abstraction of this.file.abstractions) this.checkTheAbstraction(abstraction);
    return { untruths: this.untruths, exceptions: this.exceptions };
  }

  checkTheAbstraction(abstraction) {
    this.checkTheWords(abstraction);
    // A context type is never judged, so no script says what it is in an application.
    if (abstraction.reviewScope === ReviewScope.CONTEXT_ONLY) return;
    this.checkTheTestRole(abstraction);
    this.checkTheRank(abstraction);
    this.checkTheMarks(abstraction);
    this.checkTheBody(abstraction);
    this.checkTheCounts(abstraction);
  }

  checkTheWords(abstraction) {
    for (const [field, marks] of Object.entries(PARTS_OF_AN_ABSTRACTION)) {
      if (abstraction[field] === undefined) continue;
      const given = Object.keys(abstraction[field]);
      if (!given.length) this.tell(MarkUntruth.EMPTY_FIELD, abstraction, field);
      for (const mark of given.filter(key => !Object.hasOwn(marks, key))) this.tell(MarkUntruth.UNKNOWN_MARK, abstraction, `${field}.${mark}`);
    }
    const values = { ...abstraction.applicationRole, ...abstraction.body, reviewScope: abstraction.reviewScope };
    for (const [mark, listed] of LISTED_VALUES_BY_MARK_MAP) {
      if (values[mark] !== undefined && !listed.includes(values[mark])) this.tell(MarkUntruth.UNKNOWN_MARK, abstraction, `${mark} ${values[mark]}`);
    }
  }

  // The listing of the folders places a folder by its path, and the folder at the top by a point.
  readPathOf({ scale, places: [place] }) {
    if (!SCALES_OF_A_FOLDER.has(scale)) return place.source;
    return place.heading === "." ? "" : String(place.heading);
  }

  checkTheTestRole(abstraction) {
    const testRole = abstraction.applicationRole?.testRole;
    if (ROLES_OF_A_TEST_METHOD.has(testRole) && abstraction.scale !== Scale.METHOD) this.tell(MarkUntruth.ROLE_OF_A_TEST_METHOD_ON_ANOTHER_THING, abstraction, testRole);
    if (this.isOfADocumentRun) return;

    const filePath = this.readPathOf(abstraction);
    const isInATestPath = isTestPath(filePath);
    // Some languages hold tests inside a file of production code.
    if (testRole !== undefined && !isInATestPath && !findDriver(filePath)?.readsInlineTests) this.tell(MarkUntruth.TEST_ROLE_OUTSIDE_TEST_CODE, abstraction, filePath);
    if (testRole === undefined && isInATestPath) this.tell(MarkUntruth.TEST_CODE_WITH_NO_TEST_ROLE, abstraction, filePath);
  }

  checkTheRank(abstraction) {
    if (this.isOfADocumentRun) {
      if (abstraction.applicationRole) this.tell(MarkUntruth.ROLE_IN_A_DOCUMENT, abstraction);
      return;
    }
    const rank = abstraction.applicationRole?.boundaryRank;
    const isASystem = abstraction.scale === Scale.SYSTEM;
    if (isASystem && rank !== BoundaryRank.SYSTEM_BOUNDARY) this.tell(MarkUntruth.RANK_OF_A_SYSTEM_WRONG, abstraction, String(rank));
    if (!isASystem && rank === BoundaryRank.SYSTEM_BOUNDARY) this.tell(MarkUntruth.RANK_OF_A_SYSTEM_ELSEWHERE, abstraction);
  }

  checkTheMarks(abstraction) {
    const { scale, lacksATestRunner, reviewScope, naming, name, places: [place] } = abstraction;
    if (lacksATestRunner && scale !== Scale.SYSTEM) this.tell(MarkUntruth.TEST_RUNNER_MARK_ON_NO_SYSTEM, abstraction);
    if (reviewScope === ReviewScope.WHOLE && !SCALES_OF_A_FOLDER.has(scale) && !this.wholeFilePaths.has(place.source)) this.tell(MarkUntruth.WHOLE_OUTSIDE_THE_WHOLE_FILES, abstraction, place.source);
    const outerTypeName = naming?.leftOutOuterTypeName;
    if (outerTypeName === undefined) return;
    if (scale !== Scale.CLASS || this.inputsByIdMap.get(abstraction.id)?.changeKind !== CHANGE_KINDS.REFERENCE) this.tell(MarkUntruth.OUTER_TYPE_OF_A_CHANGED_TYPE, abstraction, outerTypeName);
    if (outerTypeName === name) this.tell(MarkUntruth.OUTER_TYPE_IS_THE_NAME, abstraction, outerTypeName);
  }

  // Only a shape plans a thing with no body, so each type and method of a shape says which of the 2 it is.
  checkTheBody(abstraction) {
    if (isNotGiven(abstraction)) {
      if (!this.isOfAShapeRun) this.tell(MarkUntruth.NO_BODY_OUTSIDE_A_SHAPE, abstraction);
      if (!SCALES_WITH_A_BODY_OF_A_SHAPE.has(abstraction.scale)) this.tell(MarkUntruth.NO_BODY_ON_ANOTHER_THING, abstraction);
    }
    if (!this.isOfAShapeRun) return;
    if (abstraction.scale === Scale.METHOD) this.checkTheBodyOfAMethod(abstraction);
    if (abstraction.scale === Scale.CLASS) this.checkTheBodyOfAType(abstraction);
  }

  // The tree of the run lists an abstraction where its entry of judgedOrder says, and else under what encloses it.
  isListedUnderAThing(abstraction) {
    const inputs = this.inputsByIdMap.get(abstraction.id);
    if (inputs && Object.hasOwn(inputs, "listedUnderAbstractionId")) return inputs.listedUnderAbstractionId !== null;
    return findListedUnderByTheEnclosing(abstraction, this.abstractionByIdMap.get(abstraction.enclosingAbstractionId)) !== undefined;
  }

  checkTheBodyOfAMethod(method) {
    const isListedUnderAThing = this.isListedUnderAThing(method);
    const [place] = method.places;
    if (!isNotGiven(method)) {
      if (!isListedUnderAThing) this.tell(MarkUntruth.METHOD_OUTSIDE_THE_TREE_WITH_A_BODY, method);
      return;
    }
    if (isListedUnderAThing) this.tell(MarkUntruth.METHOD_WITH_NO_BODY_IN_THE_TREE, method);
    if (place.toLine !== undefined && place.toLine !== place.fromLine) this.tell(MarkUntruth.METHOD_WITH_NO_BODY_OF_MORE_LINES, method, `${place.fromLine}-${place.toLine}`);
  }

  checkTheBodyOfAType(type) {
    const [place] = type.places;
    const holdsAMethodBody = (this.methodsWithABodyBySourceMap.get(place.source) ?? []).some(({ places: [inner] }) => holdsTheLines(place, inner));
    if (holdsAMethodBody && isNotGiven(type)) this.tell(MarkUntruth.TYPE_WITH_NO_BODY_HOLDS_A_METHOD_BODY, type);
    if (holdsAMethodBody || isNotGiven(type)) return;
    if (this.marksATypeWithNoBody || this.isComparedWithTheRun) this.tell(MarkUntruth.TYPE_HOLDS_NO_METHOD_BODY, type);
    else this.exceptions.push({ kind: MarkException.SHAPE_THAT_MARKS_NO_TYPE, abstractionId: type.id, detail: type.name });
  }

  checkTheCounts(abstraction) {
    const { scale, body = {}, applicationRole, places: [place] } = abstraction;
    const holdsNoCodeToCount = this.isOfADocumentRun || this.isOfAShapeRun || SCALES_OF_A_FOLDER.has(scale);
    if (body.stepCount !== undefined && holdsNoCodeToCount) this.tell(MarkUntruth.COUNT_OF_STEPS_WITH_NO_CODE, abstraction);
    if (body.phaseMarkCount === undefined) return;
    if (scale !== Scale.METHOD || applicationRole?.testRole === undefined) return this.tell(MarkUntruth.PHASE_MARKS_OUTSIDE_A_TEST_METHOD, abstraction);

    const copy = this.readCopy(place.source);
    if (!copy || place.fromLine === undefined) return;
    const lines = copy.slice(place.fromLine - 1, place.toLine ?? place.fromLine).map((text, index) => ({ line: place.fromLine + index, text }));
    const count = countPhaseMarks(lines, place.source);
    if (count !== body.phaseMarkCount) this.tell(MarkUntruth.OTHER_COUNT_OF_PHASE_MARKS, abstraction, `${body.phaseMarkCount} and ${count}`);
  }

  tell(kind, abstraction, detail = "") {
    this.untruths.push({ kind, abstractionId: abstraction.id, detail: `${abstraction.name} ${detail}`.trim() });
  }
}

// readCopy gives the lines of the copy of a source beside the file, or null where the run folder holds none.
export const findUntruthsOfTheMarks = (file, readCopy, options) => new MarkCheck(file, readCopy, options).run();
