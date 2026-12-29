// What the marks of the abstractions.json of a run say, compared with what the run folder holds beside the file: the shape model of a shape run and the code graph of a code run.
import { BodyAvailability, BoundaryRank, ReviewScope, Scale, TestRole } from "../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";
import { ReviewedAbstractionStop, ShownNames, readTheTypeOfAShownName } from "../../../../plugins/laminar/skills/review/scripts/review/abstractions/ReviewedAbstractions.mjs";
import { CHANGE_MODES } from "../../../../plugins/laminar/skills/review/scripts/code/index.mjs";

export const BesideUntruth = Object.freeze({
  BODY_UNLIKE_THE_SHAPE: "the mark of the body says another thing than the shape model",
  TEST_ROLE_UNLIKE_THE_SHAPE: "the test role is another than a shape model gives",
  TEST_ROLE_UNLIKE_THE_GRAPH: "the test role is another than the code graph holds",
  RANK_UNLIKE_THE_GRAPH: "the boundary rank is another than the code graph holds",
  TEST_RUNNER_UNLIKE_THE_GRAPH: "the mark of the test runner says another thing than the code graph",
  STEP_COUNT_UNLIKE_THE_GRAPH: "the count of steps is another than the code graph holds",
});

// The words of the code graph, which the check spells out, because the writer must not be checked by its own table.
const TEST_ROLE_BY_GRAPH_TEST_KIND_MAP = new Map([["TEST", TestRole.TEST], ["HELPER", TestRole.HELPER], ["HOOK", TestRole.HOOK]]);

const listTree = abstractions => (abstractions ?? []).flatMap(abstraction => [abstraction, ...listTree(abstraction.innerAbstractions)]);

const holdsABody = method => Boolean(method.body);

class ShapeComparison {
  constructor({ classes }, abstractions) {
    this.classesByFileMap = Map.groupBy(classes, ({ file }) => file);
    this.shownNames = new ShownNames(new Map(abstractions.map(abstraction => [abstraction.id, abstraction])));
  }

  listUntruths(abstraction) {
    return [...this.listUntruthsOfTheBody(abstraction), ...this.listUntruthsOfTheTestRole(abstraction)];
  }

  listUntruthsOfTheBody(abstraction) {
    const isWithNoBody = this.readIsWithNoBody(abstraction);
    if (isWithNoBody === undefined || isWithNoBody === (abstraction.body?.availability === BodyAvailability.NOT_GIVEN)) return [];
    return [[BesideUntruth.BODY_UNLIKE_THE_SHAPE, isWithNoBody ? "no body" : "a body"]];
  }

  // Gives no value where the model holds no thing of this name, or 2 that differ.
  readIsWithNoBody(abstraction) {
    const { scale, name, places: [{ source }] } = abstraction;
    const classes = this.classesByFileMap.get(source) ?? [];
    if (scale === Scale.CLASS) {
      const [named, ...others] = classes.filter(shapeClass => shapeClass.name === name);
      return named && !others.length ? !named.methods.some(holdsABody) : undefined;
    }
    if (scale !== Scale.METHOD) return undefined;
    const typeName = this.readTypeName(abstraction);
    const methods = classes.filter(shapeClass => !typeName || shapeClass.name === typeName).flatMap(shapeClass => shapeClass.methods).filter(method => method.name === name);
    const states = new Set(methods.map(holdsABody));
    return states.size === 1 ? !states.has(true) : undefined;
  }

  // The type has no name here where the enclosing ids run in a circle, which the check of the enclosing ids reports.
  readTypeName(abstraction) {
    if (abstraction.shownName !== undefined) return readTheTypeOfAShownName(abstraction, abstraction.shownName);
    try {
      return this.shownNames.findNameOfTheEnclosing(abstraction);
    } catch (error) {
      if (error instanceof ReviewedAbstractionStop) return null;
      throw error;
    }
  }

  // A shape gives no test kind.
  listUntruthsOfTheTestRole({ scale, applicationRole }) {
    const testRole = applicationRole?.testRole;
    const expected = scale === Scale.METHOD ? TestRole.NOT_KNOWN : TestRole.OTHER_TEST_CODE;
    return testRole === undefined || testRole === expected ? [] : [[BesideUntruth.TEST_ROLE_UNLIKE_THE_SHAPE, testRole]];
  }
}

const readTestRoleOfTheGraph = ({ isTest, testKind, scale }) => {
  if (!isTest) return undefined;
  return TEST_ROLE_BY_GRAPH_TEST_KIND_MAP.get(testKind) ?? (scale === "METHOD" ? TestRole.NOT_KNOWN : TestRole.OTHER_TEST_CODE);
};

// A count of 0 steps of a method of 1 line says nothing, and the count of a type is the number of its members.
function readStepCountsOfTheGraph({ scale, lines, measures }) {
  const stepCount = measures?.stepCount;
  if (scale === "CLASS") return { ofTheBody: undefined, ofTheMembers: stepCount || undefined };
  const isAnUncountedBody = stepCount === 0 && lines && lines.from === lines.to;
  return { ofTheBody: scale === "METHOD" && !isAnUncountedBody ? stepCount : undefined, ofTheMembers: undefined };
}

class GraphComparison {
  constructor({ extractedReview }, inputsByIdMap, mode) {
    this.extractedByIdMap = new Map(listTree(extractedReview?.abstractions).map(extracted => [extracted.id, extracted]));
    this.inputsByIdMap = inputsByIdMap;
    this.unrankedWord = mode === CHANGE_MODES.DOCUMENT ? "INTERNAL" : "UNKNOWN";
  }

  listUntruths(abstraction) {
    const extracted = this.extractedByIdMap.get(abstraction.id);
    if (extracted?.name !== abstraction.name) return [];
    const { boundaryRank } = extracted;
    const { applicationRole = {}, lacksATestRunner, body = {} } = abstraction;
    const steps = readStepCountsOfTheGraph(extracted);
    const rank = boundaryRank === this.unrankedWord ? undefined : BoundaryRank[boundaryRank];
    const comparisons = [
      [BesideUntruth.TEST_ROLE_UNLIKE_THE_GRAPH, applicationRole.testRole, readTestRoleOfTheGraph(extracted)],
      [BesideUntruth.RANK_UNLIKE_THE_GRAPH, applicationRole.boundaryRank, rank],
      [BesideUntruth.TEST_RUNNER_UNLIKE_THE_GRAPH, Boolean(lacksATestRunner), Boolean(extracted.facts?.hasNoTestRunner)],
      ...this.compareTheCountsThatTheFileHolds(body.stepCount, steps.ofTheBody),
      ...this.compareTheCountsThatTheFileHolds(this.inputsByIdMap.get(abstraction.id)?.memberCount, steps.ofTheMembers),
    ];
    return comparisons.filter(([, held, expected]) => held !== expected).map(([kind, held, expected]) => [kind, `${held} and ${expected}`]);
  }

  // The enrichments of a run hold the counts, and only a file of the former form holds them itself.
  compareTheCountsThatTheFileHolds(held, expected) {
    return held === undefined ? [] : [[BesideUntruth.STEP_COUNT_UNLIKE_THE_GRAPH, held, expected]];
  }
}

// shapeModel and codeGraph are what the run folder holds beside the file, or undefined.
export function findUntruthsBesideTheFile(file, { shapeModel, codeGraph } = {}) {
  const inputsByIdMap = new Map(file.judgedOrder.map(inputs => [inputs.judgedId, inputs]));
  const comparisons = [
    ...(shapeModel ? [new ShapeComparison(shapeModel, file.abstractions)] : []),
    ...(codeGraph ? [new GraphComparison(codeGraph, inputsByIdMap, file.mode)] : []),
  ];
  // A context type is never judged, so no script says what it is.
  return file.abstractions.filter(({ reviewScope }) => reviewScope !== ReviewScope.CONTEXT_ONLY).flatMap(abstraction => comparisons
    .flatMap(comparison => comparison.listUntruths(abstraction))
    .map(([kind, detail]) => ({ kind, abstractionId: abstraction.id, detail: `${abstraction.name} ${detail}` })));
}
