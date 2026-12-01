import { isATestFileOfTheModel } from "../model/DesignModel.mjs";
import { DEFECT_CODES, createDefect } from "../check/DesignDefect.mjs";
import { MIGRATION_STAGES } from "./MigrationSteps.mjs";

const STAGES_THAT_WRITE_A_TEST = new Set([MIGRATION_STAGES.CREATED_CLASSES, MIGRATION_STAGES.BODIES, MIGRATION_STAGES.TESTS]);

const WRITTEN_TESTS = /^writes the (?:unit|integration) tests of \S+: ([^;]+)/;

const WRITTEN_BODIES = /the bodies of ([^\s,#]+#[^\s,;]+(?:, [^\s,#]+#[^\s,;]+)*)/;

const METHOD_MARK = "#";

const NAME_SEPARATOR = ", ";

// The test names a step writes: the tests of a unit or an integration test step, or the method names of a step that writes bodies; a step that runs or changes tests written earlier writes none.
const listWrittenTestNames = step => {
  const writtenTests = WRITTEN_TESTS.exec(step.says);
  if (writtenTests) return writtenTests[1].split(NAME_SEPARATOR);

  const writtenBodies = WRITTEN_BODIES.exec(step.says);
  return writtenBodies ? writtenBodies[1].split(NAME_SEPARATOR).map(displayName => displayName.slice(displayName.lastIndexOf(METHOD_MARK) + 1)) : [];
};

// Each test method that a step writes, by its test file and its name, with the steps that write it in the order of the steps.
const listWrittenTestMethods = (model, steps) => {
  const testMethodByKeyMap = new Map();
  for (const step of steps.filter(listed => STAGES_THAT_WRITE_A_TEST.has(listed.stage) && isATestFileOfTheModel(model, listed.files[0] || ""))) {
    for (const testName of new Set(listWrittenTestNames(step))) {
      const testKey = `${step.files[0]}${METHOD_MARK}${testName}`;
      const testMethod = testMethodByKeyMap.get(testKey) || { file: step.files[0], testName, writingSteps: [] };
      testMethod.writingSteps.push(step);
      testMethodByKeyMap.set(testKey, testMethod);
    }
  }
  return [...testMethodByKeyMap.values()];
};

const createTestMethodDefect = ({ file, testName }, earlierStep, laterStep) => {
  const sentence = `step ${earlierStep.number} of migration group ${earlierStep.group} and step ${laterStep.number} of the later group ${laterStep.group} both write the test ${testName} of ${file}, so group ${earlierStep.group} runs it before group ${laterStep.group} writes what it reads; give the class of the test file and the class the test runs 1 group, group ${laterStep.group} or later, so 1 group writes the test`;
  return createDefect(DEFECT_CODES.TEST_METHOD_IN_2_GROUPS, file, sentence);
};

// A test method that steps of 2 migration groups write is written twice, and the earlier group runs it against code that only the later group finishes.
export const findTestMethodIn2GroupsDefects = (model, steps) => {
  const defects = [];
  for (const testMethod of listWrittenTestMethods(model, steps)) {
    const [earlierStep] = testMethod.writingSteps;
    const laterStep = testMethod.writingSteps.find(step => step.group !== earlierStep.group);
    if (laterStep) defects.push(createTestMethodDefect(testMethod, earlierStep, laterStep));
  }
  return defects;
};
