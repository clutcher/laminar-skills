import { Scale } from "../../abstractions/Abstraction.mjs";
import { AbstractionsFile } from "../../abstractions/file/AbstractionsFile.mjs";
import { CHECK_NAMES } from "../../checks/CheckCatalog.mjs";
import { NAMED_DECLARATIONS } from "../../enrichments/declarations/NamedDeclarations.mjs";
import { OUTSIDE_DECLARATION } from "../../enrichments/declarations/OutsideDeclaration.mjs";
import { listCallsOfTheBoundaryPaths, listCallsOfTheDesignRelations, listCallsOfTheEntryBoundaries } from "./choice/CallsOfTheRelations.mjs";
import { createFilterOfTheRun } from "./choice/FilterOfTheRun.mjs";
import { isJudgedAtItsOwnScale, listCallsOfAnAbstraction, readsTheSlice, TEST_METHOD_JUDGE } from "./choice/JudgesOfAnAbstraction.mjs";
import { IO_PATHS_JUDGE, listEndMethodsOfTheRun } from "./io/EndMethodsOfTheRun.mjs";
import { createRuleKey, IoRuleCache } from "./io/IoRuleCache.mjs";
import { numberTheJudgeCalls } from "./JudgeCalls.mjs";
import { getJudgedTree } from "./JudgedTree.mjs";
import { isAReviewOfAShape } from "./messages/ShownLines.mjs";
import { listClassesOwingATest, listTargetsOfTheTestPlans, TEST_PLAN_JUDGE } from "./TestPlans.mjs";

const MODULE_ROOT_SECTION = "moduleRoot";

const showsNothing = judged => judged.listSections().every(({ name }) => name === MODULE_ROOT_SECTION)
  && !judged.holdsAnItem(NAMED_DECLARATIONS, "declaration")
  && !judged.holdsAnItem(OUTSIDE_DECLARATION, "line");

const removeDuplicates = values => [...new Set(values)];

const formatCheckNames = calls => removeDuplicates(calls.flatMap(({ checkIds }) => checkIds)).map(checkId => `${checkId} ${CHECK_NAMES[checkId]}`).join(", ");

const createNoteOfTheNotAnswered = ({ judged, calls }) => ({
  reason: `${formatCheckNames(calls)} not scheduled, because the code under review of the abstraction below would show no line and no listed entry`,
  classes: [{ name: judged.name, path: judged.path }],
});

// Chooses for 1 run which judge is asked about what, with the filter that its facts hold.
class ChoiceOfTheRun {
  #given;
  #filter;
  #judgedAtTheirOwnScale;
  #isAnEstimate;

  constructor(given, { isAnEstimate = false } = {}) {
    this.#given = given;
    this.#isAnEstimate = isAnEstimate;
    this.#filter = createFilterOfTheRun(given);
    this.#judgedAtTheirOwnScale = getJudgedTree(given).listInOrder().filter(isJudgedAtItsOwnScale);
  }

  #listKeptCalls(judged) {
    return listCallsOfAnAbstraction(judged, this.#given.runFacts).filter(({ judgeType }) => this.#filter.keepsJudgeType(judgeType));
  }

  #listJudgedWithTheirCalls() {
    return this.#judgedAtTheirOwnScale
      .filter(judged => this.#filter.keepsPath(judged.path) && this.#filter.keepsScale(judged.scaleWord) && this.#filter.keepsMember(judged))
      .map(judged => ({ judged, calls: this.#listKeptCalls(judged) }));
  }

  // A judge that reads a slice is not asked where the slice would be empty.
  listCallsOfTheAbstractions() {
    return this.#listJudgedWithTheirCalls()
      .flatMap(({ judged, calls }) => (showsNothing(judged) ? calls.filter(call => !readsTheSlice(call)) : calls)
        .map(({ judgeType, checkIds }) => ({ judgeType, checkIds: [...checkIds], target: { ids: [...judged.target.ids] } })));
  }

  listNotesOfTheNotAnswered() {
    return this.#listJudgedWithTheirCalls()
      .filter(({ judged }) => showsNothing(judged))
      .map(({ judged, calls }) => ({ judged, calls: calls.filter(readsTheSlice) }))
      .filter(({ calls }) => calls.length > 0)
      .map(createNoteOfTheNotAnswered);
  }

  listCallsOfTheTestPlans() {
    if (!this.#filter.keepsJudgeType(TEST_PLAN_JUDGE) || !this.#filter.keepsScale("APPLICATION")) return [];

    const canBeTested = judged => getJudgedTree(this.#given).findApplication(judged)?.lacksATestRunner !== true;
    const classes = listClassesOwingATest(this.#given).filter(judged => this.#filter.keepsPath(judged.path) && canBeTested(judged));
    return listTargetsOfTheTestPlans(classes, this.#given).map(({ ids }) => ({ judgeType: TEST_PLAN_JUDGE, checkIds: ["CD4", "CD5", "CD6", "CD7"], target: { ids: [...ids] } }));
  }

  listCallsOfTheEndMethods() {
    return listEndMethodsOfTheRun(this.#given).map(endMethod => ({ judgeType: IO_PATHS_JUDGE, checkIds: ["P1", "P2"], target: this.#createTargetOfTheEndMethod(endMethod) }));
  }

  // An end method can be 1 of the changed methods itself, so 2 end methods can have the same ids.
  #createTargetOfTheEndMethod(endMethod) {
    const endMethodId = this.#findIdOfTheEndMethod(endMethod);
    if (endMethodId === undefined) return { ids: endMethod.listChangedMethodIds() };
    return { ids: removeDuplicates([...endMethod.listChangedMethodIds(), endMethodId]), aboutId: endMethodId };
  }

  // The file holds the end methods that the filter of the run keeps, so an estimate for another filter can meet one that it lacks.
  #findIdOfTheEndMethod({ name, place }) {
    const standsAtThePlace = ({ source, fromLine }) => source === place.source && fromLine === place.fromLine;
    const found = this.#given.abstractionsFile.listAbstractionsAndDecisions().find(({ scale, places }) => scale === Scale.METHOD && standsAtThePlace(places[0]));
    if (found === undefined && !this.#isAnEstimate) throw new Error(`the file of the abstractions holds no method ${name} at ${place.source}:${place.fromLine}, which a loop of the review reaches`);
    return found?.id;
  }

  // Every call of the run, in the order in which they are numbered.
  listEveryCall() {
    return [...this.listCallsOfTheAbstractions(), ...this.listCallsOfTheTestPlans(), ...this.listCallsOfTheEndMethods(), ...this.listCallsOfTheRelations()];
  }

  listCallsOfTheRelations() {
    const idsJudgedAtTheirOwnScale = new Set(this.#judgedAtTheirOwnScale.map(({ id }) => id));
    return [
      ...listCallsOfTheDesignRelations(this.#filter, this.#given),
      ...listCallsOfTheEntryBoundaries(this.#filter, this.#given),
      ...listCallsOfTheBoundaryPaths(this.#filter, idsJudgedAtTheirOwnScale, this.#given),
    ];
  }

  // A path inside a folder leaves the folder itself out, and the report says so.
  countFoldersLeftOutByThePaths() {
    return this.#judgedAtTheirOwnScale
      .filter(judged => judged.scale === Scale.MODULE && this.#filter.keepsScale(judged.scaleWord) && !this.#filter.keepsPath(judged.path) && this.#filter.namesAPathInside(judged.path))
      .filter(judged => this.#listKeptCalls(judged).length > 0)
      .length;
  }

  // A shape gives the judge of a test method no body to read.
  listTestBodiesLeftOut() {
    if (!isAReviewOfAShape(this.#given.runFacts) || this.#filter.keepsJudgeType(TEST_METHOD_JUDGE)) return [];

    return this.#judgedAtTheirOwnScale
      .filter(judged => judged.isTest && judged.scale === Scale.METHOD && this.#filter.keepsPath(judged.path) && this.#filter.keepsScale(judged.scaleWord))
      .filter(judged => listCallsOfAnAbstraction(judged, this.#given.runFacts).some(({ judgeType }) => judgeType === TEST_METHOD_JUDGE))
      .map(({ shownName }) => shownName);
  }
}

// What the run would be asked with another filter. It has the facts of the run with that filter and its calls.
export function createGivenOfAnotherFilter({ abstractionsFile, enrichments, runFacts }, filter) {
  const given = { abstractionsFile, enrichments, runFacts: { ...runFacts, filter: filter.convertToFactsOfTheRun() } };
  given.runFacts.judgeCalls = numberTheJudgeCalls(new ChoiceOfTheRun(given, { isAnEstimate: true }).listEveryCall(), runFacts.judgedOrder);
  return given;
}

// Chooses what the judges are asked about. Its facts stand in run-facts.json as they are given:
// { judgeCalls, notAnswered?, leftOutByThePaths?, testBodiesLeftOut?, ioRuleKey, ioCachedRules? }.
// A judge call has no id here: { judgeType, target: { ids, aboutId? }, checkIds, enrichment? }. The plan numbers the calls with numberTheJudgeCalls.
// The target of the fields of 1 group holds the ids of all its fields.
export function chooseJudgeCalls({ abstractionsFile, enrichments, runFacts }, ruleCache = new IoRuleCache()) {
  const choice = new ChoiceOfTheRun({ abstractionsFile: new AbstractionsFile(abstractionsFile), enrichments, runFacts });
  const notAnswered = choice.listNotesOfTheNotAnswered();
  const folderCount = choice.countFoldersLeftOutByThePaths();
  const testBodies = choice.listTestBodiesLeftOut();
  const ioRuleKey = createRuleKey(runFacts.dependencies);
  const cachedRules = ruleCache.read(ioRuleKey);
  return {
    judgeCalls: choice.listEveryCall(),
    ...(notAnswered.length > 0 ? { notAnswered } : {}),
    ...(folderCount > 0 ? { leftOutByThePaths: { MODULE: folderCount } } : {}),
    ...(testBodies.length > 0 ? { testBodiesLeftOut: { count: testBodies.length, methods: testBodies } } : {}),
    ioRuleKey,
    ...(cachedRules === null ? {} : { ioCachedRules: cachedRules }),
  };
}
