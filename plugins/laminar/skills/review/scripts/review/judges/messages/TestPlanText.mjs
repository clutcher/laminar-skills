import { readLanguageFamily } from "../../../code/index.mjs";
import { CHANGED_BRANCHES } from "../../../enrichments/declarations/ChangedBranches.mjs";
import { REACHING_TESTS } from "../../../enrichments/declarations/ReachingTests.mjs";
import { compareByStrength, REACH_KINDS, sortWithAMixedFirstPage } from "../../prepare/abstractions/walks/testing/TestReachWalk.mjs";
import { getJudgedTree } from "../JudgedTree.mjs";
import { listChangedMethods, listLinesOfATestPlan, listModuleKeys, listTestPlansOfTheApplication, readApplicationOf } from "../TestPlans.mjs";
import { ChangedLinesOfAMessage } from "./ChangedLinesOfAMessage.mjs";
import { fitsOnOnePage, formatListFileLine } from "./ListFile.mjs";
import { formatChangeWordOfATestPlan } from "./RelationText.mjs";
import { formatCountedWord, formatPlace, formatRootLine, holdsTheRole, joinBlocks, listNames, quote } from "./ShownLines.mjs";
import { formatSliceLine } from "./SliceSections.mjs";

const WORDS_BY_REACH_KIND_MAP = new Map([
  [REACH_KINDS.NAME, "by name"],
  [REACH_KINDS.SUPERTYPE, "by supertype"],
  [REACH_KINDS.IMPLEMENTATION, "by implementation"],
  [REACH_KINDS.FILE_NAME, "by file name"],
  [REACH_KINDS.ONLY_IN_THE_CHANGE, "no chain"],
]);

const readCount = (item, role) => item.items.findByRole(role)?.value;

// 1 test file that reaches a class, with what the order of the tests rests on.
const createReachingTest = test => ({
  path: test.place.source,
  kind: test.kind,
  steps: listNames(test, "step"),
  hops: readCount(test, "stepCount"),
  changedInTheChange: holdsTheRole(test, "isChangedToo"),
  exactFileName: holdsTheRole(test, "hasTheNameOfTheClass"),
  sharedStems: readCount(test, "sharedWordCount"),
  fileNameStems: readCount(test, "sharedFileNameWordCount"),
  methods: listNames(test, "testMethod"),
});

const isFoundByTheSearch = ({ kind }) => kind !== REACH_KINDS.ONLY_IN_THE_CHANGE;

const createClassMark = index => `B${index + 1}`;

function joinTheTests(classes) {
  const joinedByPathMap = new Map();
  classes.forEach((judged, index) => {
    for (const test of judged.listItems(REACHING_TESTS, "test").map(createReachingTest)) {
      const known = joinedByPathMap.get(test.path);
      const strongest = known === undefined || compareByStrength(test, known) < 0 ? test : known;
      joinedByPathMap.set(test.path, { ...strongest, classMarks: [...(known?.classMarks ?? []), ...(isFoundByTheSearch(test) ? [createClassMark(index)] : [])] });
    }
  });
  return sortWithAMixedFirstPage([...joinedByPathMap.values()].sort(compareByStrength));
}

const markTheTests = (tests, letter) => tests.map((test, index) => ({ ...test, mark: `${letter}${index + 1}` }));

function listMarkedTests(classes) {
  const tests = joinTheTests(classes);
  return {
    changedTests: markTheTests(tests.filter(({ changedInTheChange }) => changedInTheChange), "T"),
    walkedTests: markTheTests(tests.filter(({ changedInTheChange }) => !changedInTheChange), "W"),
  };
}

const formatStems = count => (count > 0 ? [`stems: ${count}`] : []);

const listFactsOfAChangedTest = ({ fileNameStems }) => formatStems(fileNameStems);

const listFactsOfAWalkedTest = ({ sharedStems, hops }) => [...formatStems(sharedStems), ...(hops === undefined ? [] : [`steps: ${hops}`])];

const formatTest = listFacts => test => [
  `${test.mark}. ${test.path}`,
  WORDS_BY_REACH_KIND_MAP.get(test.kind),
  ...(test.steps.length > 0 ? [test.steps.join(" → ")] : []),
  ...(test.exactFileName ? ["exact file name"] : []),
  ...listFacts(test),
  ...(test.classMarks.length > 0 ? [`for: ${test.classMarks.join(", ")}`] : []),
].join(" · ");

const createLinesUnderAHead = (head, tests, createLines) => (tests.length > 0 ? [head, ...tests.flatMap(createLines)] : []);

const createNameLines = test => [`${test.mark}. ${test.path}`, ...(test.methods.length > 0 ? test.methods.map(method => `    - ${method}`) : ["    names: none"])];

const joinLines = lines => `${lines.join("\n")}\n`;

const formatTestCount = count => formatCountedWord(count, "test", "tests");

// A list of 1 page stands in the message, and a longer one in a file beside it.
class ListsOfTheTests {
  #changedTests;
  #walkedTests;
  #changedLines;
  #walkedLines;
  #nameLines;

  constructor({ changedTests, walkedTests }) {
    this.#changedTests = changedTests;
    this.#walkedTests = walkedTests;
    this.#changedLines = createLinesUnderAHead("Tests in the change:", changedTests, formatTest(listFactsOfAChangedTest));
    this.#walkedLines = createLinesUnderAHead("Reaching tests outside the change:", walkedTests, formatTest(listFactsOfAWalkedTest));
    this.#nameLines = [...createLinesUnderAHead("Names from the change file:", changedTests, createNameLines), ...createLinesUnderAHead("Names from the tests file:", walkedTests, createNameLines)];
  }

  createFileLines(given) {
    const createFileLine = (label, lines, ...more) => formatListFileLine(label, given.writeFileBeside(joinLines(lines)), lines.length, ...more);
    return [
      ...(this.#changedLines.length === 0 ? ["Change file: none"] : []),
      ...(fitsOnOnePage(this.#changedLines) ? [] : [createFileLine("Change file", this.#changedLines, formatTestCount(this.#changedTests.length))]),
      this.#walkedLines.length === 0 ? "Tests file: none" : createFileLine("Tests file", this.#walkedLines, formatTestCount(this.#walkedTests.length)),
      ...(fitsOnOnePage(this.#nameLines) ? [] : [createFileLine("Names file", this.#nameLines)]),
    ];
  }

  listInlineBlocks() {
    return [this.#changedLines, this.#nameLines].filter(fitsOnOnePage).map(lines => lines.join("\n"));
  }
}

const MINIFIED_FILES = "minified files";

function createStopLines(classes) {
  const leftOut = classes.flatMap(judged => judged.listItems(REACHING_TESTS, "leftOut"));
  const minifiedCount = Math.max(0, ...leftOut.filter(({ name }) => name === MINIFIED_FILES).map(({ value }) => value));
  const stops = [...new Set(leftOut.filter(({ text }) => text !== undefined).map(({ text }) => text))];
  const lines = [...(minifiedCount > 0 ? [`- minified skipped: ${minifiedCount}`] : []), ...stops.map(stop => `- ${stop}`)];
  return lines.length > 0 ? ["Stops:", ...lines] : ["Stops: none"];
}

function createGroupLines(classes, judgeCall, given) {
  const testPlans = listTestPlansOfTheApplication(judgeCall, given);
  if (testPlans.length === 1) return [];
  return [`Boundary group: ${testPlans.findIndex(({ id }) => id === judgeCall.id) + 1} of ${testPlans.length} · modules: ${listModuleKeys(classes, given).map(quote).join(", ")}`];
}

const readLanguageFamilies = classes => [...new Set(classes.map(({ path }) => readLanguageFamily(path)).filter(Boolean))].sort().join(", ");

function formatHead(classes, lists, judgeCall, given) {
  const { key, isFoundByItsBuildFile } = readApplicationOf(classes[0], given);
  return [
    `### ${judgeCall.id} · application ${quote(key)}`,
    `Application: ${isFoundByItsBuildFile ? key : "none found"} · Language family: ${readLanguageFamilies(classes)}`,
    ...createGroupLines(classes, judgeCall, given),
    formatRootLine(given.runFacts),
    ...lists.createFileLines(given),
    ...createStopLines(classes),
  ].join("\n");
}

function createBranchLines(judged) {
  const branches = judged.findEnrichment(CHANGED_BRANCHES);
  if (branches === undefined) return [];
  const lines = branches.items.listByRole("changedLine").map(({ place }) => place.fromLine);
  return [`Branches on changed lines: ${readCount(branches, "changedBranchCount")} of ${readCount(branches, "branchCount")}${lines.length > 0 ? ` · lines: ${lines.join(", ")}` : ""}`];
}

function createMethodLines(judged, given) {
  const methods = listChangedMethods(judged, given);
  return methods.length > 0 ? [`Methods: ${methods.map(({ name, changeWord }) => `${quote(name)} ${formatChangeWordOfATestPlan(changeWord)}`).join(", ")}`] : [];
}

// A class that was found by its file alone has no line, and the message says null in its place.
const formatPlaceOfATopClass = ({ place: { source, fromLine = null } }) => formatPlace({ source, fromLine });

function formatTopClass(topClass) {
  const entryMethods = topClass.items.listByRole("entryMethod");
  const steps = listNames(topClass, "step");
  return [
    `- ${quote(topClass.name)}`,
    formatPlaceOfATopClass(topClass),
    ...(entryMethods.length > 0 ? [`entry methods: ${entryMethods.map(({ name, place }) => `${quote(name)}:${place.fromLine}`).join(", ")}`] : []),
    ...(steps.length > 0 ? [steps.join(" → ")] : []),
  ].join(" · ");
}

const formatNamedLine = (word, names) => (names.length > 0 ? [`${word}: ${names.map(quote).join(", ")}`] : []);

function createReachLines(judged, testMarks) {
  const reach = judged.findEnrichment(REACHING_TESTS);
  if (reach === undefined) return ["Tests: unknown · no search ran"];
  const topClasses = reach.items.listByRole("topClass");
  return [
    `Walked up from: ${quote(reach.items.findByRole("testedType").name)}`,
    ...formatNamedLine("Supertypes", listNames(reach, "supertype")),
    ...formatNamedLine("Implementations", listNames(reach, "implementation")),
    ...(topClasses.length > 0 ? ["Top classes:", ...topClasses.map(formatTopClass)] : ["Top classes: none"]),
    `Tests: ${testMarks.length > 0 ? testMarks.join(", ") : "none"}`,
  ];
}

function formatClass(judged, index, tests, given) {
  const classMark = createClassMark(index);
  const lines = listLinesOfATestPlan(judged, given);
  return [
    `#### ${classMark} · class ${quote(judged.shownName)} · ${formatChangeWordOfATestPlan(judged.changeWord)}`,
    ...createBranchLines(judged),
    ...createMethodLines(judged, given),
    ...createReachLines(judged, tests.filter(({ classMarks }) => classMarks.includes(classMark)).map(({ mark }) => mark)),
    `path: ${judged.path}`,
    "Slice:",
    "```",
    ...lines.map(line => formatSliceLine(line, "ownLines", judged.path)),
    "```",
    new ChangedLinesOfAMessage(given.enrichments).formatLine(judged.path, lines.map(({ place }) => place).filter(place => place !== undefined)),
  ].join("\n");
}

export function writeTestPlanText(target, judgeCall, given) {
  const classes = target.ids.map(id => getJudgedTree(given).find(id));
  const { changedTests, walkedTests } = listMarkedTests(classes);
  const lists = new ListsOfTheTests({ changedTests, walkedTests });
  return joinBlocks([
    formatHead(classes, lists, judgeCall, given),
    ...lists.listInlineBlocks(),
    ...classes.map((judged, index) => formatClass(judged, index, [...changedTests, ...walkedTests], given)),
  ]);
}
