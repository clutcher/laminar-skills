import { Scale } from "../../abstractions/Abstraction.mjs";
import { TargetAbstractionIds } from "../../abstractions/TargetAbstractionIds.mjs";
import { holdsKeyTreesAt, isATypesOnlyFile, readLanguageFamily } from "../../code/index.mjs";
import { MODULE_AROUND_THE_FOLDER } from "../../enrichments/declarations/ModuleAroundTheFolder.mjs";
import { REACHING_TESTS } from "../../enrichments/declarations/ReachingTests.mjs";
import { getJudgedTree } from "./JudgedTree.mjs";
import { ChangeWord } from "./JudgedAbstraction.mjs";
import { formatSliceLine } from "./messages/SliceSections.mjs";

export const TEST_PLAN_JUDGE = "judge-correctness-test-plan";

const SLICE_LINES_OF_A_TEST_PLAN = 1000;

const compareByText = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

const isAChangedMethod = judged => judged.scale === Scale.METHOD && judged.isChangedInItsCode;

export const listChangedMethods = (judged, given) => getJudgedTree(given).listInner(judged).filter(isAChangedMethod);

const owesATest = (judged, given) => !judged.isTest
  && judged.isAClass
  && !holdsKeyTreesAt(judged.path)
  && (judged.isChangedAtItsBoundary || listChangedMethods(judged, given).length > 0);

const holdsAMember = judged => (judged.listItems(REACHING_TESTS, "memberCount")[0]?.value ?? 0) > 0;

const holdsAMethodOfItsOwn = (judged, given) => !isATypesOnlyFile(judged.path)
  && (holdsAMember(judged) || getJudgedTree(given).listInner(judged).some(({ scale }) => scale === Scale.METHOD));

// Only a class that a folder holds has a place in a test plan, not a class inside another one.
export const listClassesOwingATest = given => getJudgedTree(given).listInOrder()
  .filter(judged => getJudgedTree(given).findEnclosing(judged)?.scale === Scale.MODULE)
  .filter(judged => owesATest(judged, given) && holdsAMethodOfItsOwn(judged, given));

export function readApplicationOf(judged, given) {
  const application = getJudgedTree(given).findApplication(judged);
  if (application === undefined) return { key: readLanguageFamily(judged.path), isFoundByItsBuildFile: false };
  return { key: application.path || application.name, isFoundByItsBuildFile: true };
}

function readModuleKey(judged, given) {
  const folder = getJudgedTree(given).findEnclosing(judged);
  return folder.listItems(MODULE_AROUND_THE_FOLDER, "moduleRoot")[0]?.place.source || folder.path;
}

export const listModuleKeys = (classes, given) => [...new Set(classes.map(judged => readModuleKey(judged, given)))].sort(compareByText);

const listOwnLines = judged => judged.listSections().filter(({ name }) => name === "ownLines").flatMap(({ lines }) => lines);

function findHeadLine(judged) {
  const { fromLine } = judged.place;
  return judged.listSections().flatMap(({ name, lines }) => lines.filter(line => formatSliceLine(line, name, judged.path).startsWith(`${fromLine}: `)))[0];
}

const removeEqualLines = (lines, ownSource) => [...new Map(lines.map(line => [formatSliceLine(line, "ownLines", ownSource), line])).values()];

// A new class is shown whole, and a changed one with its head and its changed methods.
export function listLinesOfATestPlan(judged, given) {
  if (judged.changeWord === ChangeWord.CREATED) return listOwnLines(judged);
  const headLine = findHeadLine(judged);
  return removeEqualLines([...(headLine === undefined ? [] : [headLine]), ...listChangedMethods(judged, given).flatMap(listOwnLines)], judged.path);
}

const countLines = (classes, given) => classes.reduce((total, judged) => total + listLinesOfATestPlan(judged, given).length, 0);

function splitByModule(classes, given) {
  const classesByModuleMap = Map.groupBy(classes, judged => readModuleKey(judged, given));
  const groups = [];
  for (const key of [...classesByModuleMap.keys()].sort(compareByText)) {
    const classesOfTheModule = classesByModuleMap.get(key);
    const lineCount = countLines(classesOfTheModule, given);
    const current = groups.at(-1);
    if (current === undefined || (current.lineCount > 0 && current.lineCount + lineCount > SLICE_LINES_OF_A_TEST_PLAN)) {
      groups.push({ classes: [...classesOfTheModule], lineCount });
      continue;
    }
    current.classes.push(...classesOfTheModule);
    current.lineCount += lineCount;
  }
  return groups.map(group => group.classes);
}

const splitIntoGroups = (classes, given) => (countLines(classes, given) > SLICE_LINES_OF_A_TEST_PLAN ? splitByModule(classes, given) : [classes]);

// 1 test plan for each application, and several where the lines of its classes are too many for 1 judge.
export function listTargetsOfTheTestPlans(classes, given) {
  const classesByApplicationMap = Map.groupBy(classes, judged => readApplicationOf(judged, given).key);
  return [...classesByApplicationMap.keys()].sort(compareByText)
    .flatMap(key => splitIntoGroups(classesByApplicationMap.get(key), given))
    .map(group => new TargetAbstractionIds([...group].sort((left, right) => compareByText(left.path, right.path)).map(({ id }) => id)));
}

const readApplicationKeyOfTheCall = ({ target }, given) => readApplicationOf(getJudgedTree(given).find(target.ids[0]), given).key;

// The test plans of 1 application, in their order.
export function listTestPlansOfTheApplication(judgeCall, given) {
  const key = readApplicationKeyOfTheCall(judgeCall, given);
  return given.runFacts.judgeCalls.filter(({ judgeType }) => judgeType === TEST_PLAN_JUDGE).filter(each => readApplicationKeyOfTheCall(each, given) === key);
}
