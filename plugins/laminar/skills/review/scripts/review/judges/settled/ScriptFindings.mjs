import { Scale } from "../../../abstractions/Abstraction.mjs";
import { chooseRepositoryToRead } from "../../../code/index.mjs";
import { MODULE_AROUND_THE_FOLDER } from "../../../enrichments/declarations/ModuleAroundTheFolder.mjs";
import { readFileName } from "../../../files/paths.mjs";
import { createFilterOfTheRun } from "../choice/FilterOfTheRun.mjs";
import { isJudgedAtItsOwnScale } from "../choice/JudgesOfAnAbstraction.mjs";
import { getJudgedTree } from "../JudgedTree.mjs";
import { ChangedLinesOfAMessage } from "../messages/ChangedLinesOfAMessage.mjs";
import { isAReviewOfDocuments } from "../messages/ShownLines.mjs";
import { TEST_PLAN_JUDGE } from "../TestPlans.mjs";
import { findTheProjectOverride, readProjectOverrides } from "./ProjectConventions.mjs";
import {
  findTheMethodNameWithARelatingWord, findTheSingleLetterName, findTheTestNameWithNoShould, listNotesOfWorkWithNoTicket, listPhaseCommentsInProductionCode, RELATING_WORD_POSITIONS,
} from "./ScriptSettledForms.mjs";

const readFolderName = filePath => readFileName(String(filePath).split("/").slice(0, -1).join("/"));

const quoteCode = name => `\`${name}\``;

const quoteFileName = path => quoteCode(readFileName(path));

const describeTheUsers = users => (users.length === 1 ? "1 file of another module uses it" : `${users.length} files of other modules use it`);

function writeTextsOfAnExposure({ item }) {
  const opening = item.items.findByRole("opening");
  const users = item.items.listByRole("userFile");
  const moduleName = quoteFileName(item.items.findByRole("moduleRoot").place.source);
  const typeName = quoteCode(item.name);
  return {
    claim: `${typeName} is hidden behind the boundary of ${moduleName}, yet a declaration opens it to other modules`,
    prediction: `The classes hidden behind the boundary of ${moduleName} are the ones the module keeps for itself.`,
    found: `${quoteFileName(opening.place.source)} opens ${typeName} to other modules, and ${users.length > 0 ? describeTheUsers(users) : "no other module uses it yet"}.`,
    boundary: opening.text,
  };
}

function writeTextsOfAnImport({ item }) {
  const importingFileName = quoteFileName(item.place.source);
  const importedFile = item.items.findByRole("importedFile").place.source;
  const imported = `imports ${quoteFileName(importedFile)} ${item.name}`;
  return {
    claim: `${importingFileName} of the app ${imported} of its own module, so the app reaches the outside without an interface`,
    prediction: "The app predicts business logic that calls nothing outside the module except through the interfaces it declares.",
    found: `${importingFileName} ${imported}, in the folder ${quoteCode(readFolderName(importedFile))}.`,
  };
}

function writeTextsOfAnSpi({ item }) {
  const spiName = quoteCode(item.name);
  const implementationNames = item.items.listByRole("implementation").map(({ name }) => quoteCode(name)).join(" and ");
  return {
    claim: `${implementationNames} implements the spi interface ${spiName} inside the app, where the spi predicts an implementation at the edge`,
    prediction: `The spi interface ${spiName} predicts an implementation at the edge of the module, outside the app.`,
    found: `${implementationNames} implements ${spiName} inside the app.`,
  };
}

const PREDICTION_OF_A_TEST_FILE_NAME = "A test file name starts with the name of the file it tests, and the behavior it verifies follows that name.";

function writeTextsOfATestFileName({ item }) {
  const testName = quoteFileName(item.place.source);
  const namedFile = item.items.findByRole("namedFile");
  if (namedFile === undefined) {
    return {
      claim: `${testName} names no file of its folder or of the folder it mirrors: start the test name with the name of the file it tests, so the reader can tell which file its tests verify`,
      prediction: PREDICTION_OF_A_TEST_FILE_NAME,
      found: `The name of ${testName} opens with the name of no file of its folder or of the folder it mirrors, and holds none after its start.`,
    };
  }
  const nameInTheTest = quoteCode(namedFile.name);
  return {
    claim: `${testName} names ${nameInTheTest} after its start: put ${nameInTheTest} first and the behavior after it, so its tests stand together with the other tests of ${quoteFileName(namedFile.place.source)}`,
    prediction: PREDICTION_OF_A_TEST_FILE_NAME,
    found: `The name of ${testName} opens with other words, and ${nameInTheTest} follows them.`,
  };
}

function writeTextsOfATestName({ judged }) {
  const testName = quoteCode(judged.name);
  return {
    claim: `${testName} states no outcome in the should form, so the reader cannot tell which requirement the test verifies`,
    prediction: "A test name states the outcome the test verifies and the condition that produces it.",
    found: `${testName} holds no word should and no outcome.`,
  };
}

function writeTextsOfASingleLetter({ judged }) {
  const valueName = quoteCode(judged.name);
  return {
    claim: `${valueName} is a single letter, an abbreviated name that gives the reader little to predict from`,
    prediction: `${valueName} alone predicts no particular value.`,
    found: `${valueName} is declared with a single letter that is not the index of a loop.`,
  };
}

const VERB_BY_THE_POSITION_OF_THE_WORD_MAP = new Map([
  [RELATING_WORD_POSITIONS.FIRST, "starts with"],
  [RELATING_WORD_POSITIONS.LAST, "ends with"],
]);

function writeTextsOfARelatingWord({ judged, places: [{ word, position }] }) {
  const standsAt = `${quoteCode(judged.name)} ${VERB_BY_THE_POSITION_OF_THE_WORD_MAP.get(position)} ${quoteCode(word)}`;
  return {
    claim: `${standsAt}, a word that relates instead of acting, so the name does not say what the method does`,
    prediction: "A method name starts with a verb that states the work the method does, and does not end in a preposition.",
    found: `${standsAt}.`,
  };
}

const readThePhaseWord = comment => comment.trim().replace(/:$/, "").toLowerCase();

const describeThePhaseComments = places => (places.length === 1 ? `The comment at line ${places[0].line} names only the phase` : `The comments at lines ${places.map(({ line }) => line).join(", ")} name only the phases`);

const writeTextsOfThePhaseComments = ({ judged, places }) => ({
  claim: `${quoteCode(judged.name)} names the phases of production code in comments, which the operations of each group already show`,
  found: `${describeThePhaseComments(places)} ${places.map(({ comment }) => quoteCode(readThePhaseWord(comment))).join(", ")}.`,
});

const LONGEST_QUOTE = 60;

const quoteTheComment = text => (text.length > LONGEST_QUOTE ? `${text.slice(0, LONGEST_QUOTE).trimEnd()} ...` : text);

const writeTextsOfANote = ({ judged, places: [{ line, comment }] }) => ({
  claim: `${quoteCode(judged.name)} holds a note of work left undone that names no ticket`,
  prediction: "Production code holds finished work, and work still to do lives in a task tracker.",
  found: `The comment at line ${line} says ${quoteCode(quoteTheComment(comment))} and names no ticket.`,
});

function writeTextsOfAnApplication({ judged }) {
  const applicationName = quoteCode(judged.shownName);
  return {
    claim: `${applicationName} has no test runner and no test, so no test can show that its main paths work`,
    prediction: "Integration tests are the starting point for every application, regardless of what kind of users it serves.",
    found: `The build files of ${applicationName} declare no test runner, and ${applicationName} holds no test file.`,
  };
}

const convertToPlace = ({ place, text }) => ({ path: place.source, line: place.fromLine, text });

const createFormOfAFolder = ({ role, judgeType = undefined, listCited = item => [item], listFurtherFiles = () => [], writeTexts }) => ({
  isAboutAFolder: true,
  judgeType,
  listFound: judged => judged.listItems(MODULE_AROUND_THE_FOLDER, role).map(item => ({ item, places: listCited(item).map(convertToPlace), files: [...listCited(item), ...listFurtherFiles(item)].map(({ place }) => place.source) })),
  writeTexts,
});

const createFormOfAnAbstraction = ({ listFound, ...form }) => ({ ...form, listFound: judged => listFound(judged).map(places => ({ places })) });

const listAsPlaces = found => (found === null ? [] : [[found]]);

const FORM_WORDS_OF_A_TEST_NAME = /\bshould\s+(?:form|pattern|prefix)|[`"']should\b|\bshould<|\b(?:no|without)\s+(?:the\s+)?(?:word\s+)?should\b/.source;

const createFormWordsOfARelatingWord = word => `\\brelat(?:es|ing)\\b|\\bpreposition|[\`"']${word}[\`"']`;

const APPLICATION_WITH_NO_TEST_RUNNER = "applicationRoot";

// What a script finds with no judge, by its name in ScriptChecks.mjs:
// - judgeType: the judge that would find it. Where a filter leaves that judge out, nothing is looked for;
// - rule: the rule of the skill code-style that the form rests on, where it is narrower than the book, so a project may override it;
// - readFormWords: the words by which a judge names an overridden form.
// A single letter is an abbreviated name of the book, so no project overrides it.
const FORM_BY_NAME_MAP = new Map(Object.entries({
  exposedDomainTypes: createFormOfAFolder({ role: "settledExposure", listCited: item => [item, item.items.findByRole("opening")], listFurtherFiles: item => item.items.listByRole("userFile"), writeTexts: writeTextsOfAnExposure }),
  appImportsInOut: createFormOfAFolder({ role: "settledImport", listFurtherFiles: item => [item.items.findByRole("importedFile")], writeTexts: writeTextsOfAnImport }),
  spiImplementedInsideApp: createFormOfAFolder({ role: "settledSpi", listCited: item => [item, ...item.items.listByRole("implementation")], writeTexts: writeTextsOfAnSpi }),
  testFileName: createFormOfAFolder({ role: "settledTestFileName", judgeType: "judge-simplicity-module", writeTexts: writeTextsOfATestFileName }),
  testNameWithNoShould: createFormOfAnAbstraction({
    judgeType: "judge-correctness-simplicity-test-method",
    rule: "code-style tests.md §9",
    readFormWords: () => FORM_WORDS_OF_A_TEST_NAME,
    listFound: judged => listAsPlaces(findTheTestNameWithNoShould(judged)),
    writeTexts: writeTextsOfATestName,
  }),
  singleLetterName: createFormOfAnAbstraction({ judgeType: "judge-simplicity-variable", listFound: judged => listAsPlaces(findTheSingleLetterName(judged)), writeTexts: writeTextsOfASingleLetter }),
  methodNameWithARelatingWord: createFormOfAnAbstraction({
    judgeType: "judge-simplicity-method",
    rule: "code-style naming.md §3",
    readFormWords: ([{ word }]) => createFormWordsOfARelatingWord(word),
    listFound: judged => listAsPlaces(findTheMethodNameWithARelatingWord(judged)),
    writeTexts: writeTextsOfARelatingWord,
  }),
  phaseCommentInProductionCode: createFormOfAnAbstraction({ judgeType: "judge-simplicity-comment", listFound: judged => [listPhaseCommentsInProductionCode(judged)].filter(places => places.length > 0), writeTexts: writeTextsOfThePhaseComments }),
  noteOfWorkWithNoTicket: createFormOfAnAbstraction({ judgeType: "judge-simplicity-comment", listFound: judged => listNotesOfWorkWithNoTicket(judged).map(place => [place]), writeTexts: writeTextsOfANote }),
  [APPLICATION_WITH_NO_TEST_RUNNER]: {
    judgeType: TEST_PLAN_JUDGE,
    listFound: judged => (judged.lacksATestRunner ? [{ places: [{ path: judged.path || ".", text: `${judged.path || "."}/` }], files: [] }] : []),
    writeTexts: writeTextsOfAnApplication,
  },
}));

const listFolders = ({ tree, filter }) => tree.listInOrder().filter(({ scale, path }) => scale === Scale.MODULE && filter.keepsPath(path));

// An application is reported where it holds code under the filter.
const listApplications = ({ tree, filter }) => tree.listInOrder().filter(({ scale }) => scale === Scale.SYSTEM)
  .filter(application => tree.listEveryInner(application).some(({ scale, path }) => scale !== Scale.MODULE && filter.keepsPath(path)));

const listSelected = ({ tree, filter }) => [...tree.listInOrder().filter(isJudgedAtItsOwnScale), ...tree.listMethodsWithNoBody()].filter(({ path }) => filter.keepsPath(path));

function listLookedAt(name, form, looked) {
  if (form.isAboutAFolder) return listFolders(looked);
  return name === APPLICATION_WITH_NO_TEST_RUNNER ? listApplications(looked) : listSelected(looked);
}

// The abstractions in which the script looks for the form of the given name, in the order of the review.
export function listJudgedForTheScript(name, given) {
  const form = FORM_BY_NAME_MAP.get(name);
  const filter = createFilterOfTheRun(given);
  if (isAReviewOfDocuments(given.runFacts) || (form.judgeType !== undefined && !filter.keepsJudgeType(form.judgeType))) return [];
  return listLookedAt(name, form, { tree: getJudgedTree(given), filter }).filter(judged => filter.keepsScale(judged.scaleWord) && form.listFound(judged).length > 0);
}

const overridesByRepositoryMap = new Map();

function readOverridesOfTheRepository({ mode, target }) {
  const repository = chooseRepositoryToRead(mode, target);
  if (!overridesByRepositoryMap.has(repository)) overridesByRepositoryMap.set(repository, readProjectOverrides(repository));
  return overridesByRepositoryMap.get(repository);
}

function createMarkOfTheProject({ rule, readFormWords }, judged, places, runFacts) {
  if (rule === undefined) return {};
  const override = findTheProjectOverride(readOverridesOfTheRepository(runFacts), rule, judged.path);
  return override === null ? {} : { leftOutByTheProject: { rule: override.project, overrides: override.codeStyle, formWords: readFormWords(places) } };
}

const createCitation = ({ path, line, text }) => ({ field: "evidence", place: line === undefined ? { source: path } : { source: path, fromLine: line }, text });

function createChangeMark(files, enrichments) {
  if (files === undefined) return {};
  const changedLines = new ChangedLinesOfAMessage(enrichments);
  return { inChange: files.some(file => changedLines.isAChangedFile(file)) };
}

// What the script finds in 1 abstraction, 1 for each place or group of places, in the form that createDecisionOfAScript takes.
export function listFoundByTheScript(name, checkId, judged, given) {
  const form = FORM_BY_NAME_MAP.get(name);
  return form.listFound(judged).map(({ item, places, files }) => {
    const { claim, ...lines } = form.writeTexts({ judged, item, places });
    return {
      scriptCheck: name,
      recordId: judged.id,
      checkId,
      claim,
      lines: Object.entries(lines).map(([lineName, text]) => ({ name: lineName, text })),
      citations: places.map(createCitation),
      confidence: "high",
      ...createChangeMark(files, given.enrichments),
      ...createMarkOfTheProject(form, judged, places, given.runFacts),
    };
  });
}
