import { KINDS, getFileOfTheInnerAbstraction, isAText, readList } from "../model/DesignModel.mjs";
import { isADocumentFile, isATestFile } from "../model/SourceLanguages.mjs";
import { DEFECT_CODES, createDefect } from "../check/DesignDefect.mjs";
import { listTestChangesAgainstThePlanBefore } from "./CutSteps.mjs";
import { FoldersOfNewImports } from "./FoldersOfNewImports.mjs";
import { isAnOldNameDocumentStep } from "./OldNameDocuments.mjs";
import { isARenamedKeyStep } from "./RenamedKeySteps.mjs";

const MIGRATION_PATH = "migration";

const isMarkedUnchanged = (model, file) => model.findInnerAbstractionOfTheFile(file)?.kind === KINDS.UNCHANGED;

const listRemovedTests = model => readList((model.decisions.tests || {}).removed)
  .map((removedTest, index) => ({ removedTest, path: `decisions.tests.removed[${index}]` }))
  .filter(({ removedTest }) => isAText(removedTest.file));

// A removed test changes its file, so the file must be listed as modified: a file the model marks unchanged, or one it does not list, is changed with no model of the change.
const findRemovedTestDefects = model => listRemovedTests(model).flatMap(({ removedTest, path }) => {
  if (isMarkedUnchanged(model, removedTest.file)) return [createDefect(DEFECT_CODES.STEP_ON_UNCHANGED_FILE, path, `the removed test ${removedTest.test} is in ${removedTest.file}, which the model marks unchanged; list the file as modified`)];
  if (model.findInnerAbstractionOfTheFile(removedTest.file)) return [];
  return [createDefect(DEFECT_CODES.REMOVED_TEST_FILE_UNLISTED, path, `the removed test ${removedTest.test} is in ${removedTest.file}, which the model does not list; list the file as modified`)];
});

// A test step that removes names of decisions.tests against the model of the plan before also changes its file, so a file the model does not list is changed with no model of the change; a model rebuilt from the tree that drops a test object reads the same way, so the fix names both.
const findPlanBeforeRemovalDefects = (model, modelBefore) => listTestChangesAgainstThePlanBefore(model, modelBefore)
  .filter(({ testObject, removed }) => removed.length && !model.findInnerAbstractionOfTheFile(testObject.file))
  .map(({ testObject, removed }) => createDefect(DEFECT_CODES.REMOVED_TEST_FILE_UNLISTED, MIGRATION_PATH, `the test step of ${testObject.testedName} removes ${removed.join(", ")} from ${testObject.file} against the model of the plan before, and the model does not list that file; list the file as modified, or put the tests back in decisions.tests.${testObject.kind} where the change keeps them`));

// A file of a removed test is reported by its removal, so a step on that file gets no second line with the same fix.
const findUnchangedFileStepDefects = (model, steps, foldersOfNewImports) => {
  const removedTestFiles = new Set(listRemovedTests(model).map(({ removedTest }) => removedTest.file));
  return steps.flatMap(step => {
    const unchangedFiles = [...new Set(step.files)].filter(file => isMarkedUnchanged(model, file) && !removedTestFiles.has(file) && !foldersOfNewImports.staysOutOfTheModel(step, file));
    if (!unchangedFiles.length) return [];
    return [createDefect(DEFECT_CODES.STEP_ON_UNCHANGED_FILE, MIGRATION_PATH, `step ${step.number} of migration group ${step.group} changes ${unchangedFiles.join(", ")}, which the model marks unchanged; list each such file as modified`)];
  });
};

// The paths the inner abstractions of the model name: each file or folder an inner abstraction names and each oldPath, so the old file of a move and a file under a folder that an inner abstraction names count as listed.
const listInnerAbstractionPaths = model => model.folders.flatMap(folder => readList(folder.innerAbstractions).flatMap(innerAbstraction => [getFileOfTheInnerAbstraction(folder, innerAbstraction), innerAbstraction.oldPath]))
  .filter(isAText)
  .map(innerAbstractionPath => innerAbstractionPath.replace(/\/+$/, ""));

const isADocumentOfARenamedKey = (step, file) => isARenamedKeyStep(step) && isADocumentFile(file);

const isListedByAnInnerAbstraction = (innerAbstractionPaths, file) => innerAbstractionPaths.some(innerAbstractionPath => file === innerAbstractionPath || file.startsWith(`${innerAbstractionPath}/`));

// A test file stays outside, because the model states its tests under decisions.tests and lists a test file as an inner abstraction only where it chooses.
const findUnlistedFileStepDefects = (model, steps, foldersOfNewImports) => {
  const innerAbstractionPaths = listInnerAbstractionPaths(model);
  return steps.filter(step => !isAnOldNameDocumentStep(step)).flatMap(step => {
    const unlistedFiles = [...new Set(step.files)].filter(file => !file.endsWith("/") && !isATestFile(file) && !isADocumentOfARenamedKey(step, file) && !isListedByAnInnerAbstraction(innerAbstractionPaths, file) && !foldersOfNewImports.staysOutOfTheModel(step, file));
    if (!unlistedFiles.length) return [];
    return [createDefect(DEFECT_CODES.STEP_ON_UNLISTED_FILE, MIGRATION_PATH, `step ${step.number} of migration group ${step.group} changes ${unlistedFiles.join(", ")}, which the model does not list; list each such file as modified`)];
  });
};

// A step that changes a file the model keeps or a production file it does not list, or a removed test on a file the model does not list, from decisions.tests.removed or from the diff against the model of the plan before, changes code that the design never shows, so a writer changes it with no model and the design check passes it.
export const findStepFileKindDefects = (model, steps, modelBefore = null, currentTree = null) => {
  const foldersOfNewImports = new FoldersOfNewImports(model, currentTree);
  return [...findRemovedTestDefects(model), ...findPlanBeforeRemovalDefects(model, modelBefore), ...findUnchangedFileStepDefects(model, steps, foldersOfNewImports), ...findUnlistedFileStepDefects(model, steps, foldersOfNewImports)];
};
