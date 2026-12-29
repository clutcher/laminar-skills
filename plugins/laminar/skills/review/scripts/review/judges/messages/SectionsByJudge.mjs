import { Scale } from "../../../abstractions/Abstraction.mjs";

const PREVENTION_CHECKS = Object.freeze(["CP1", "CP3", "CP4", "CP5", "CP7"]);

const CHECKS_THAT_READ_THE_CALLERS = Object.freeze(["CP4", "CP7"]);

const CHECKS_THAT_READ_THE_CALLED = Object.freeze(["CP3", ...CHECKS_THAT_READ_THE_CALLERS]);

const PERFORMANCE_CHECKS = Object.freeze(["P2", "P3", "P4"]);

const SIMPLICITY_CHECKS = Object.freeze(["S2", "S4", "S5", "S6"]);

const TEST_METHOD_CHECKS = Object.freeze(["S2", "S4", "S5", "CD2"]);

const isReadOnEach = () => true;

const isReadWhere = (judgeType, checkIds, holds = isReadOnEach) => Object.freeze({ judgeType, checkIds, holds });

const isOfAClass = ({ scale }) => scale === Scale.CLASS;

const joinsAnotherApplication = (judged, section) => section?.joinsAnotherApplication === true;

const MODULE_JUDGE = "judge-simplicity-module";
const MODULE_INNER_ABSTRACTIONS_JUDGE = "judge-simplicity-module-inner-abstractions";
const CLASS_JUDGE = "judge-simplicity-class";
const CLASS_INNER_ABSTRACTIONS_JUDGE = "judge-simplicity-class-inner-abstractions";
const METHOD_JUDGE = "judge-simplicity-method";
const VARIABLE_JUDGE = "judge-simplicity-variable";
const DECISION_JUDGE = "judge-simplicity-decision";
const PREVENTION_JUDGE = "judge-correctness-prevention";
const TEST_METHOD_JUDGE = "judge-correctness-simplicity-test-method";
const PERFORMANCE_JUDGE = "judge-performance-abstraction";

const METHOD_AND_PREVENTION = Object.freeze([isReadWhere(METHOD_JUDGE, ["S2"]), isReadWhere(PREVENTION_JUDGE, PREVENTION_CHECKS)]);

const CLASS_JUDGES = Object.freeze([isReadWhere(CLASS_JUDGE, ["S2", "S5"]), isReadWhere(CLASS_INNER_ABSTRACTIONS_JUDGE, ["S5"])]);

const READERS_OF_THE_INNER_ABSTRACTIONS = Object.freeze([isReadWhere(MODULE_JUDGE, ["S5"]), isReadWhere(MODULE_INNER_ABSTRACTIONS_JUDGE, ["S5"])]);

// Every judge that a shape run allows reads its type heads, and the performance judge reads them on a class only.
const TYPE_HEADS_OF_A_SHAPE = Object.freeze([
  ...[MODULE_JUDGE, MODULE_INNER_ABSTRACTIONS_JUDGE, CLASS_JUDGE, CLASS_INNER_ABSTRACTIONS_JUDGE, METHOD_JUDGE, VARIABLE_JUDGE].map(judgeType => isReadWhere(judgeType, SIMPLICITY_CHECKS)),
  isReadWhere(DECISION_JUDGE, ["S1"]),
  isReadWhere(PREVENTION_JUDGE, PREVENTION_CHECKS),
  isReadWhere(TEST_METHOD_JUDGE, TEST_METHOD_CHECKS),
  isReadWhere(PERFORMANCE_JUDGE, PERFORMANCE_CHECKS, isOfAClass),
]);

const NAMES_IN_A_SHAPE = Object.freeze([isReadWhere(METHOD_JUDGE, ["S2"]), isReadWhere(VARIABLE_JUDGE, ["S2"])]);

// Which judges read a section or another thing that was prepared, each with the checks that need it. A section that stands not here is read by every judge.
const READERS_BY_NAME_MAP = new Map(Object.entries({
  openConstructs: [isReadWhere(METHOD_JUDGE, ["S6"])],
  functionsInsideCallArguments: [isReadWhere(METHOD_JUDGE, ["S5"])],
  callsInsideCallArguments: [isReadWhere(METHOD_JUDGE, ["S5"])],
  typeHeads: [...CLASS_JUDGES, isReadWhere(VARIABLE_JUDGE, ["S2"]), isReadWhere(PREVENTION_JUDGE, PREVENTION_CHECKS), isReadWhere(TEST_METHOD_JUDGE, ["CD2"])],
  references: [...METHOD_AND_PREVENTION, isReadWhere(VARIABLE_JUDGE, ["S2"])],
  callersInFile: METHOD_AND_PREVENTION,
  callingMethods: [isReadWhere(DECISION_JUDGE, ["S1"], joinsAnotherApplication), isReadWhere(PREVENTION_JUDGE, CHECKS_THAT_READ_THE_CALLERS)],
  hiddenDependency: [isReadWhere(PREVENTION_JUDGE, ["CP5"])],
  interactionAssertion: [isReadWhere(TEST_METHOD_JUDGE, ["CD2"])],
  calledBodies: [isReadWhere(TEST_METHOD_JUDGE, TEST_METHOD_CHECKS), isReadWhere(PREVENTION_JUDGE, CHECKS_THAT_READ_THE_CALLED)],
  fieldTypeHeads: [...CLASS_JUDGES, isReadWhere(PERFORMANCE_JUDGE, PERFORMANCE_CHECKS), isReadWhere(PREVENTION_JUDGE, PREVENTION_CHECKS)],
  sameWordTypes: CLASS_JUDGES,
  nestedUsedBare: [isReadWhere(CLASS_JUDGE, ["S2"])],
  testFriction: [...CLASS_JUDGES.map(({ judgeType }) => isReadWhere(judgeType, ["S5"])), isReadWhere(METHOD_JUDGE, ["S5"])],
  createdSubfolders: [isReadWhere(MODULE_JUDGE, ["S2", "S5"]), isReadWhere(MODULE_INNER_ABSTRACTIONS_JUDGE, ["S5"])],
  innerAbstractionCount: READERS_OF_THE_INNER_ABSTRACTIONS,
  sameName: [isReadWhere(VARIABLE_JUDGE, ["S2"]), ...CLASS_JUDGES],
  existingTypeHeads: TYPE_HEADS_OF_A_SHAPE,
  shapeTypeHeads: TYPE_HEADS_OF_A_SHAPE,
  shapeConstantValues: [isReadWhere(DECISION_JUDGE, ["S1"])],
  shapeOwnConstantValues: NAMES_IN_A_SHAPE,
  shapeConstantsWithNoValue: NAMES_IN_A_SHAPE,
  shapeConstantsNotRead: NAMES_IN_A_SHAPE,
  shapeCalledBodies: [isReadWhere(DECISION_JUDGE, ["S1"]), isReadWhere(PREVENTION_JUDGE, CHECKS_THAT_READ_THE_CALLED)],
}));

export function isReadByTheJudge(name, { judgeType, checkIds }, judged, section) {
  const readers = READERS_BY_NAME_MAP.get(name);
  if (readers === undefined) return true;
  return readers.some(reader => reader.judgeType === judgeType && reader.checkIds.some(checkId => checkIds.includes(checkId)) && reader.holds(judged, section));
}
