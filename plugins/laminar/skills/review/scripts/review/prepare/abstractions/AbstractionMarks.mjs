import { BodyAvailability, BoundaryRank, ReviewScope, TestRole } from "../../../abstractions/Abstraction.mjs";
import { Scale } from "../../../code/index.mjs";
import { FACTS_OF_A_REVIEWED_ABSTRACTION, TEST_KIND_BY_TEST_ROLE_MAP, findUnknownMeasure, omitWhatIsUnknown, readRankOfAnUnrankedAbstraction, stopOnAWordWithNoForm } from "../../abstractions/ReviewedAbstractions.mjs";

const TEST_ROLE_BY_TEST_KIND_MAP = new Map([...TEST_KIND_BY_TEST_ROLE_MAP].map(([testRole, testKind]) => [testKind, testRole]));

// A field with no mark is left out.
function createFieldWhereMarked(field, values) {
  const marks = omitWhatIsUnknown(values);
  return Object.keys(marks).length ? { [field]: marks } : {};
}

// Only a method has a test kind, and a shape gives none.
function readTestRole({ isTest, testKind, scale }) {
  if (!isTest) return undefined;
  if (testKind) return TEST_ROLE_BY_TEST_KIND_MAP.get(testKind) ?? stopOnAWordWithNoForm("test kind", testKind);
  return scale === Scale.METHOD.name ? TestRole.NOT_KNOWN : TestRole.OTHER_TEST_CODE;
}

// A rank that no script knows is left out.
function readBoundaryRankOfTheFile({ boundaryRank }, mode) {
  if (boundaryRank === undefined || boundaryRank === readRankOfAnUnrankedAbstraction(mode)) return undefined;
  return BoundaryRank[boundaryRank] ?? stopOnAWordWithNoForm("boundary rank", boundaryRank);
}

// Only a shape knows that the source holds no body of a thing: a method that is planned with none, and a class with no method body.
const readBodyAvailability = ({ holdsAMethodBody }) => (holdsAMethodBody === false ? BodyAvailability.NOT_GIVEN : undefined);

function stopOnAFactWithNoPlace(facts) {
  const unknownFact = Object.keys(facts).find(fact => !FACTS_OF_A_REVIEWED_ABSTRACTION.includes(fact));
  if (unknownFact) stopOnAWordWithNoForm("fact", unknownFact);
}

function stopOnAMeasureWithNoMark(measures) {
  const unknownMeasure = findUnknownMeasure(measures);
  if (unknownMeasure) stopOnAWordWithNoForm("measure", unknownMeasure);
}

// The steps of a method are counted on the lines below the line that opens its body, so 0 says nothing of a method of 1 line.
function readStepCountOfAMethod({ scale, measures = {}, lines }) {
  if (scale !== Scale.METHOD.name) return undefined;
  const isAnUncountedBody = measures.stepCount === 0 && lines && lines.from === lines.to;
  return isAnUncountedBody ? undefined : measures.stepCount;
}

// The marks of 1 record, from the words of the abstraction that the builder of the tree gives.
export function createMarksOfTheAbstraction(abstraction, mode) {
  const { facts = {}, measures = {}, judgedWhole } = abstraction;
  stopOnAFactWithNoPlace(facts);
  stopOnAMeasureWithNoMark(measures);
  return {
    ...createFieldWhereMarked("naming", { leftOutOuterTypeName: facts.nestedUsedBare }),
    ...createFieldWhereMarked("body", { availability: readBodyAvailability(abstraction), stepCount: readStepCountOfAMethod(abstraction), phaseMarkCount: measures.phaseMarks }),
    ...createFieldWhereMarked("applicationRole", { testRole: readTestRole(abstraction), boundaryRank: readBoundaryRankOfTheFile(abstraction, mode) }),
    ...(facts.hasNoTestRunner ? { lacksATestRunner: true } : {}),
    ...(judgedWhole ? { reviewScope: ReviewScope.WHOLE } : {}),
  };
}
