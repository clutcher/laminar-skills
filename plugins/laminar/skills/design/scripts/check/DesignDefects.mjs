import { readList } from "../model/DesignModel.mjs";
import { readCurrentTree } from "../migration/CurrentTree.mjs";
import { findAndNameThatJoinsActionsDefects } from "./AndNamesThatJoinActions.mjs";
import { findCodeStyleNameDefects } from "./CodeStyleNames.mjs";
import { findCollectionNameDefects } from "./CollectionNames.mjs";
import { findCompletenessDefects } from "./CompletenessCheck.mjs";
import { findClassLeftWithoutCallerDefects } from "./ClassesLeftWithoutCaller.mjs";
import { findCheckLeftTheConstructorDefects } from "./ChecksLeftTheConstructor.mjs";
import { findCurrentTreeDefects } from "./CurrentTreeCheck.mjs";
import { findDomainObjectCopyDefects } from "./DomainObjectCopies.mjs";
import { findConventionOverrideDefects } from "./ConventionOverrides.mjs";
import { findCycleCheckDefects, findFolderPairOutsideTheBase } from "./CycleCheck.mjs";
import { DEFECT_CODES, createDefect } from "./DesignDefect.mjs";
import { findChangingCollectionDefects } from "./ChangingCollections.mjs";
import { findConfigApiCallDefects } from "./ConfigApiCalls.mjs";
import { findConstantInstanceDefects } from "./ConstantInstances.mjs";
import { findDataFlowDefects } from "./DataFlowCheck.mjs";
import { findDecidedVisibilityDefects, findSharedMemberDefects } from "./DecidedSymbols.mjs";
import { findNameOfThePath } from "./DefectNames.mjs";
import { findEventListenerDefects } from "./EventListeners.mjs";
import { findIoBodyTextDefects } from "./IoBodyTexts.mjs";
import { findKeptTestOfReplacedFailureDefects } from "./KeptTestsOfReplacedFailures.mjs";
import { findFieldTypedByTheClassDefects } from "./FieldsTypedByTheClass.mjs";
import { findValidatorOutsideTheEntryDefects } from "./ValidatorsOutsideTheEntry.mjs";
import { findInputCheckBehindTheApiDefects } from "./InputChecksBehindTheApi.mjs";
import { findLostTextOfBodyDefects } from "./LostTextsOfBodies.mjs";
import { findLoosePieceDefects } from "./LoosePieces.mjs";
import { findNameOfRenamedClassDefects } from "./NamesOfRenamedClasses.mjs";
import { findExitListResult } from "./ExitList.mjs";
import { findAddedIoExecutionDefects } from "./AddedIoExecutions.mjs";
import { findExitReachDefects } from "./ExitReach.mjs";
import { findAbsentResult, findExitFailureResult, findFailureHandlingDefects } from "./FailureHandling.mjs";
import { findFieldListResult } from "./FieldListCheck.mjs";
import { findFieldNotInConstructorDefects } from "./FieldsNotInTheConstructor.mjs";
import { findMethodListResult } from "./MethodListCheck.mjs";
import { findMethodOrderDefects } from "./MethodOrder.mjs";
import { findMethodWiderThanItsCallersDefects } from "./MethodVisibilities.mjs";
import { findNameFindingOnKeptNameDefects } from "./NameFindingsOnKeptNames.mjs";
import { findNewFactInTwoTypesDefects } from "./NewFactsInTwoTypes.mjs";
import { findNullableMarkDroppedDefects } from "./NullableMarks.mjs";
import { findOpenQuestionDefects } from "./OpenQuestions.mjs";
import { listMigrationSteps } from "../migration/MigrationSteps.mjs";
import { findGroupOrderDefects } from "../migration/GroupOrder.mjs";
import { findOwnerValueDefects } from "./OwnerValues.mjs";
import { findOwnerWithoutPartsDefects } from "./OwnersWithoutParts.mjs";
import { findParameterCountDefects } from "./ParameterCounts.mjs";
import { findStaticFunctionOwnerDefects } from "./StaticFunctionOwners.mjs";
import { findStoredNameDefects } from "./StoredNames.mjs";
import { findPartialRenameDefects } from "./PartialRenames.mjs";
import { findPassedOnCallDefects } from "./PassedOnCalls.mjs";
import { findFindingsDefects } from "./FindingsCheck.mjs";
import { findShownByTheCodeDefects } from "./ShownByTheCode.mjs";
import { findRenamesWithoutFindingDefects } from "./RenamesWithoutFinding.mjs";
import { findReferencesReadDefects } from "./ReferencesRead.mjs";
import { findRegistryNameDefects } from "./RegistryNames.mjs";
import { findRemovedBodilessMethodDefects } from "./RemovedBodilessMethods.mjs";
import { findRepeatedConditionDefects } from "./RepeatedConditions.mjs";
import { findRepeatedDecisionDefects } from "./RepeatedDecisions.mjs";
import { findRepeatedQueryConditionDefects } from "./RepeatedQueryConditions.mjs";
import { findOldKeyNotInTreeDefects } from "./RenamedKeysInTheTree.mjs";
import { findRepresentedKindDefects } from "./RepresentedKinds.mjs";
import { findRequestAndResultTypeDefects } from "./RequestAndResultTypes.mjs";
import { findSimplestFormDefects, isAnAnswerOfTheCollectionCase, namesAMethodWithARule } from "./SimplestForm.mjs";
import { findTestFileBehaviorDefects } from "./TestFileBehaviors.mjs";
import { findCreatedClassWithoutTestDefects, findTestOfChangedClassDefects } from "./TestsOfChangedClasses.mjs";
import { findTriedNameDefects } from "./TriedNames.mjs";
import { findUnchangedCallerOfANewAnswerDefects } from "./UnchangedCallersOfANewAnswer.mjs";
import { findMemberOutOfReachDefects } from "./MembersOutOfReach.mjs";
import { findUnchangedCopyDefects } from "./UnchangedCopies.mjs";
import { findUnknownKeyDefects } from "./UnknownKeys.mjs";
import { findValueComputedInAQueryTooDefects } from "./ValuesComputedInAQueryToo.mjs";
import { readZoneOrder } from "./ZoneOrder.mjs";

const describeCurrentTree = currentTree => (currentTree
  ? `current tree: read from ${currentTree.describe()}`
  : "current tree: not read, no --repo given, so old paths, old names, removed names, current classes, current members, the fields and the public methods of modified classes, the methods marked unchanged and the private parts that copy their lines, the removed tests, the test files of the changed classes, the kept tests of a removed failure, the order of the methods of a modified Java class, the nullable marks of the methods of a modified Java class, the readers of a field in another folder, the conventions files, the project files of the convention overrides, the closed sets and the tables of the files the model names, the new facts in 2 types, the classes the change leaves with no caller and each shape-run item left outside the change, the new fields that a constructor does not take, the unchanged callers of a new answer and the old keys of the configuration are not checked");

const describeResponseTypes = libraryTypeNames => (libraryTypeNames.length
  ? `response types: library type, not checked: ${libraryTypeNames.join(", ")}`
  : "response types: each a class of the model");

const describeReview = reviewText => (reviewText === null
  ? "review: not read, no --review given, so the items of review.md are not matched with decisions.findings"
  : "review: read, each item at the application, module and class scales matched with decisions.findings");

const describeShapeReviews = shapeReviews => (shapeReviews.length
  ? `shape reviews: read for shape runs ${shapeReviews.map(shapeReview => shapeReview.run).join(", ")}, each item matched with decisions.findings of its run`
  : "shape reviews: not read, no --shape-review given, so the items of the shape runs are not matched with decisions.findings");

const joinScriptCaseKey = (code, name, text) => JSON.stringify([code, name, text]);

const OUTSIDE_THE_CHANGE = "outside the change";

// A folder cycle whose object of scriptCases holds the reason outside the change is cleared only where the current tree, the base commit, makes every edge of the cycle, so the cycle predates the change.
const findWhyTheCycleIsNotOutside = (defect, currentTree) => {
  if (!currentTree) return "no --repo given, so its edges are not read in the base commit";
  const folderPair = findFolderPairOutsideTheBase(defect.folderPairs, currentTree);
  return folderPair ? `no relation of the base commit makes its edge ${folderPair.fromFolder} -> ${folderPair.toFolder}` : "";
};

// A collection case is answered by a reason that names a public method of a type marked work, or a method with a rule outside construction on every other mark; a class of only constants and a domain object of 1 collection are answered only by a reason that names a method of the type with a rule outside construction; a case whose check gives it its own answerTest, such as a class that only passes the call on, is answered by the reasons that test takes; every other recheck takes any reason.
const isAnAnswerTheCaseTakes = (model, defect, answerTest, name, scriptCase) => {
  if (!answerTest && defect.code !== DEFECT_CODES.TYPE_HOLDS_ONLY_A_COLLECTION && !defect.closedOnlyByARule) return true;

  const theClass = model.findClass(name);
  if (theClass === null) return false;
  if (answerTest) return answerTest(model, theClass, scriptCase.reason, scriptCase);
  return defect.code === DEFECT_CODES.TYPE_HOLDS_ONLY_A_COLLECTION ? isAnAnswerOfTheCollectionCase(model, theClass, scriptCase.reason) : namesAMethodWithARule(model, theClass, scriptCase.reason);
};

const markTheScriptCases = (model, defects, currentTree) => {
  const scriptCaseOfKeyMap = new Map(readList(model.decisions.scriptCases).map(scriptCase => [joinScriptCaseKey(scriptCase.code, scriptCase.name, scriptCase.text), scriptCase]));
  const outsideDefects = [];
  const markedDefects = defects.map(({ folderPairs, answerTest, ...defect }) => {
    const name = findNameOfThePath(model, defect.path) || defect.path;
    const scriptCase = defect.recheck ? scriptCaseOfKeyMap.get(joinScriptCaseKey(defect.code, name, defect.sentence)) : undefined;
    if (!scriptCase || !isAnAnswerTheCaseTakes(model, defect, answerTest, name, scriptCase)) return { ...defect, name, foundWrong: false, matched: false };
    if (defect.code !== DEFECT_CODES.FOLDER_CYCLE || scriptCase.reason !== OUTSIDE_THE_CHANGE) return { ...defect, name, foundWrong: true, matched: true };

    const why = findWhyTheCycleIsNotOutside({ ...defect, folderPairs }, currentTree);
    if (why) outsideDefects.push({ ...createDefect(DEFECT_CODES.OUTSIDE_THE_CHANGE_BUT_CHANGED, defect.path, `the folder cycle is left as ${OUTSIDE_THE_CHANGE}, and ${why}`), name, foundWrong: false, matched: false });
    return { ...defect, name, foundWrong: !why, matched: true };
  });
  return [...markedDefects, ...outsideDefects];
};

const listUnmatchedScriptCases = (model, markedDefects) => {
  const matchedKeys = new Set(markedDefects.filter(defect => defect.matched).map(defect => joinScriptCaseKey(defect.code, defect.name, defect.sentence)));
  return readList(model.decisions.scriptCases).filter(scriptCase => !matchedKeys.has(joinScriptCaseKey(scriptCase.code, scriptCase.name, scriptCase.text)));
};

// The base tree, where a line older than the change stands, is the base commit where it differs from the commit of the current tree.
const readBaseTree = (repositoryRoot, commits, currentTree) => {
  if (!repositoryRoot || !commits.baseCommit || commits.baseCommit === commits.treeCommit) return currentTree;
  return readCurrentTree(repositoryRoot, commits.baseCommit);
};

// With a tree commit, the current tree is that commit, never the working folder, which may hold the files of a writer. Each shape review may hold the classes and the shape model of its run, the round models are the copies of the model of each round in order, the decided list is the list of the input as given, the ceiling is the ceiling of shape runs that the input states, else null, the plan models are the models of the plans of the results folder beside the model, and the finding entries are the entries of the findings.json that the finish command writes from the run folder of the input, else none.
export const checkDesignModel = (model, repositoryRoot = null, reviewText = null, shapeReviews = [], commits = { treeCommit: null, baseCommit: null }, roundModels = [], decidedList = [], ceiling = null, planModels = [], findingEntries = []) => {
  const currentTree = repositoryRoot ? readCurrentTree(repositoryRoot, commits.treeCommit) : null;
  const baseTree = readBaseTree(repositoryRoot, commits, currentTree);
  const zoneOrder = readZoneOrder(model.decisions.conventions?.zoneOrder, currentTree, model.listScopeFolderPaths());
  const completeness = findCompletenessDefects(model, zoneOrder);
  const cycleCheck = findCycleCheckDefects(model, zoneOrder);
  const dataFlow = findDataFlowDefects(model);
  const exitList = findExitListResult(model);
  const fieldList = currentTree ? findFieldListResult(model, currentTree) : null;
  const methodList = currentTree ? findMethodListResult(model, currentTree) : null;
  const exitFailure = findExitFailureResult(model);
  const exitAbsent = findAbsentResult(model);
  const defects = [
    ...findUnknownKeyDefects(model),
    ...completeness.defects,
    ...findTestFileBehaviorDefects(model),
    ...findFindingsDefects(model, reviewText, shapeReviews, baseTree, ceiling),
    ...findShownByTheCodeDefects(model, currentTree),
    ...findTriedNameDefects(model, shapeReviews, roundModels),
    ...findSimplestFormDefects(model),
    ...findPassedOnCallDefects(model),
    ...findCollectionNameDefects(model, currentTree),
    ...findCodeStyleNameDefects(model, currentTree),
    ...findAndNameThatJoinsActionsDefects(model, currentTree),
    ...findParameterCountDefects(model, currentTree),
    ...(currentTree ? findStoredNameDefects(model, currentTree) : []),
    ...findRegistryNameDefects(model),
    ...findRepresentedKindDefects(model, zoneOrder),
    ...findRequestAndResultTypeDefects(model, zoneOrder, currentTree),
    ...findLoosePieceDefects(model, currentTree),
    ...findDomainObjectCopyDefects(model),
    ...(currentTree ? findNewFactInTwoTypesDefects(model, currentTree) : []),
    ...findEventListenerDefects(model),
    ...findChangingCollectionDefects(model, currentTree),
    ...findFieldTypedByTheClassDefects(model),
    ...findConfigApiCallDefects(model, zoneOrder),
    ...findConstantInstanceDefects(model),
    ...findOwnerValueDefects(model, currentTree),
    ...findOwnerWithoutPartsDefects(model),
    ...findValidatorOutsideTheEntryDefects(model, currentTree),
    ...findInputCheckBehindTheApiDefects(model, zoneOrder),
    ...findStaticFunctionOwnerDefects(model),
    ...findRepeatedDecisionDefects(model, currentTree),
    ...findValueComputedInAQueryTooDefects(model, currentTree),
    ...findUnchangedCopyDefects(model, currentTree),
    ...findRepeatedConditionDefects(model),
    ...findRepeatedQueryConditionDefects(model),
    ...findIoBodyTextDefects(model),
    ...findRenamesWithoutFindingDefects(model, { shapeRuns: shapeReviews, roundModels, reviewText, decidedList }),
    ...findNameOfRenamedClassDefects(model, planModels, currentTree),
    ...findPartialRenameDefects(model, zoneOrder, roundModels, currentTree),
    ...(currentTree ? findCurrentTreeDefects(model, currentTree) : []),
    ...(currentTree ? findRemovedBodilessMethodDefects(model, currentTree) : []),
    ...(currentTree ? findClassLeftWithoutCallerDefects(model, currentTree) : []),
    ...(currentTree ? findCheckLeftTheConstructorDefects(model, currentTree) : []),
    ...(currentTree ? findTestOfChangedClassDefects(model, currentTree) : []),
    ...(currentTree ? findKeptTestOfReplacedFailureDefects(model, currentTree) : []),
    ...(currentTree ? findLostTextOfBodyDefects(model, currentTree) : []),
    ...(currentTree ? findFieldNotInConstructorDefects(model, currentTree) : []),
    ...(currentTree ? findUnchangedCallerOfANewAnswerDefects(model, currentTree) : []),
    ...(currentTree ? findOldKeyNotInTreeDefects(model, currentTree) : []),
    ...(currentTree ? findMemberOutOfReachDefects(model, currentTree) : []),
    ...findCreatedClassWithoutTestDefects(model),
    ...findNameFindingOnKeptNameDefects(model, findingEntries),
    ...findDecidedVisibilityDefects(model, decidedList),
    ...findSharedMemberDefects(model, currentTree),
    ...findMethodWiderThanItsCallersDefects(model, currentTree),
    ...findMethodOrderDefects(model, currentTree),
    ...(currentTree ? findNullableMarkDroppedDefects(model, currentTree) : []),
    ...findConventionOverrideDefects(model, currentTree),
    ...(fieldList ? fieldList.defects : []),
    ...(methodList ? methodList.defects : []),
    ...cycleCheck.defects,
    ...findExitReachDefects(model, zoneOrder),
    ...findFailureHandlingDefects(model),
    ...findOpenQuestionDefects(model),
    ...exitAbsent.defects,
    ...exitFailure.defects,
    ...findGroupOrderDefects(model, listMigrationSteps(model, currentTree), currentTree),
    ...dataFlow.defects,
    ...exitList.defects,
    ...findAddedIoExecutionDefects(model, currentTree, reviewText),
    ...findReferencesReadDefects(model),
  ];
  const markedDefects = markTheScriptCases(model, defects, baseTree);
  return {
    headLines: [...cycleCheck.headLines, dataFlow.headLine, describeCurrentTree(currentTree), ...(fieldList ? [fieldList.headLine, methodList.headLine] : []), exitList.headLine, exitFailure.headLine, ...exitAbsent.headLines, describeResponseTypes(completeness.libraryTypeNames), describeReview(reviewText), describeShapeReviews(shapeReviews)],
    defects: markedDefects,
    unmatchedScriptCases: listUnmatchedScriptCases(model, markedDefects),
    keyCountMap: completeness.keyCountMap,
  };
};
