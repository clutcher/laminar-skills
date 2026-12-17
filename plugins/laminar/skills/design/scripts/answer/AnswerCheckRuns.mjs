import fs from "node:fs";
import path from "node:path";
import { isAText, readList } from "../model/DesignModel.mjs";
import { isAnAnswer } from "./AnswerCheckItems.mjs";
import { listAcceptedIds, readOrderOfIdMap } from "./DecisionsOnItems.mjs";

export const ANSWER_CHECK_INPUT_FILE = "input.md";

export const ANSWER_CHECK_ITEMS_FILE = "items.json";

export const ANSWER_CHECK_RETURN_FILE = "return.json";

const RUNS_PER_PLAN = 3;

export const VERDICTS = Object.freeze({ HOLDS: "holds", FALSE: "false", KEPT: "kept", LOST: "lost" });

const ANSWER_CHECKS_FOLDER = "answer-checks";

const RUN_FOLDER_NAME = /^[1-9]\d*$/;

const LEFT_OUT_LINES = /^(?:\.{3}|…)?$/;

export const getAnswerCheckFolder = (resultsFolder, run) => path.join(resultsFolder, ANSWER_CHECKS_FOLDER, String(run));

const readJsonIfReadable = filePath => {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    if (error instanceof SyntaxError || error.code === "ENOENT") return null;
    throw error;
  }
};

const readAnswerCheckRun = (resultsFolder, run) => {
  const runFolder = getAnswerCheckFolder(resultsFolder, run);
  const prepared = readJsonIfReadable(path.join(runFolder, ANSWER_CHECK_ITEMS_FILE));
  return {
    run,
    plan: prepared?.plan,
    items: readList(prepared?.items),
    isReturned: fs.existsSync(path.join(runFolder, ANSWER_CHECK_RETURN_FILE)),
    verdicts: readList(readJsonIfReadable(path.join(runFolder, ANSWER_CHECK_RETURN_FILE))?.verdicts),
  };
};

export const readAnswerCheckRuns = resultsFolder => {
  const checksFolder = path.join(resultsFolder, ANSWER_CHECKS_FOLDER);
  if (!fs.existsSync(checksFolder)) return [];
  return fs.readdirSync(checksFolder).filter(name => RUN_FOLDER_NAME.test(name)).map(Number).sort((first, second) => first - second).map(run => readAnswerCheckRun(resultsFolder, run));
};

const readComparedText = text => text.replace(/\\n/g, "").replace(/[\s\\"]/g, "");

const listQuotedLines = quote => quote.split("\n").map(line => line.trim()).filter(line => !LEFT_OUT_LINES.test(line));

const holdsEveryLine = (text, quote) => {
  const quotedLines = isAText(quote) ? listQuotedLines(quote) : [];
  return quotedLines.length > 0 && quotedLines.every(line => readComparedText(text).includes(readComparedText(line)));
};

const readFileOfThePlace = place => (isAText(place) ? place.trim().replace(/(?::\d+(?:-\d+)?)+$/, "") : "");

const isProvenAnswer = (verdict, readText) => {
  const text = readText(readFileOfThePlace(verdict.at));
  return isAText(text) && isAText(verdict.says) && holdsEveryLine(text, verdict.quote);
};

const isAProvenLoss = (verdict, item) => isAText(verdict.example) && holdsEveryLine(item.oldText, verdict.old);

const isUsable = (verdict, item, readText) => {
  if (isAnAnswer(item)) return [VERDICTS.HOLDS, VERDICTS.FALSE].includes(verdict.verdict) && isProvenAnswer(verdict, readText);
  return verdict.verdict === VERDICTS.KEPT || (verdict.verdict === VERDICTS.LOST && isAProvenLoss(verdict, item));
};

const judgesTheSameCode = (checkedItem, item) => {
  const checkedHashes = new Set(readList(checkedItem.plannedHashes));
  return readList(item.plannedHashes).every(hash => checkedHashes.has(hash));
};

const listVerdictsOfTheRun = (run, item) => (run.items.some(checkedItem => checkedItem.id === item.id && judgesTheSameCode(checkedItem, item)) ? run.verdicts.filter(verdict => verdict?.id === item.id) : []);

const isAgainstTheDesign = verdict => verdict.verdict === VERDICTS.FALSE || verdict.verdict === VERDICTS.LOST;

const isRepaired = (checkedItem, item) => isAText(checkedItem?.reachHash) && checkedItem.reachHash !== item.reachHash;

const findCheckedItem = (run, { id }) => run.items.find(checkedItem => checkedItem.id === id);

const readVerdictOfTheItem = (item, runs, readText) => {
  for (const run of [...runs].reverse()) {
    const verdicts = listVerdictsOfTheRun(run, item);
    const usableVerdicts = verdicts.filter(verdict => isUsable(verdict, item, readText));
    const provenAgainst = usableVerdicts.filter(isAgainstTheDesign);
    if (provenAgainst.length) return isRepaired(findCheckedItem(run, item), item) ? null : { run: run.run, against: provenAgainst };
    if (usableVerdicts.length && usableVerdicts.length === verdicts.length) return { run: run.run, against: [] };
  }
  return null;
};

const holdsAVerdictWhoseLineIsGone = (item, runs, readText) => isAnAnswer(item) && runs.flatMap(run => listVerdictsOfTheRun(run, item))
  .some(({ at, quote }) => isAText(at) && isAText(quote) && !holdsEveryLine(readText(readFileOfThePlace(at)) ?? "", quote));

export const createReaderOfTheProofs = currentTree => file => {
  if (!file) return null;
  if (currentTree?.holdsTheFile(file)) return currentTree.readFileText(file);
  return path.isAbsolute(file) && fs.existsSync(file) && fs.statSync(file).isFile() ? fs.readFileSync(file, "utf8") : null;
};

const readCodeOfTheItem = item => (isAnAnswer(item) ? readList(item.plannedCode).join("\n") : item.newText);

const holdsTheSameCode = (orderedItem, item) => !isRepaired(orderedItem, item) && isAText(readCodeOfTheItem(orderedItem)) && readCodeOfTheItem(orderedItem) === readCodeOfTheItem(item)
  && orderedItem.kind === item.kind && orderedItem.about === item.about && orderedItem.question === item.question;

const findItemOfTheLastLoss = (id, runs) => {
  const runsOfTheItem = runs.filter(run => findCheckedItem(run, { id }));
  const lostRun = runsOfTheItem.findLast(run => run.verdicts.some(verdict => verdict?.id === id && isAgainstTheDesign(verdict)));
  const lastRun = lostRun ?? runsOfTheItem.at(-1);
  return lastRun ? findCheckedItem(lastRun, { id }) : undefined;
};

const listOrdersNotFollowed = (items, runs, model) => {
  return [...readOrderOfIdMap(model)].flatMap(([id, option]) => {
    const orderedItem = findItemOfTheLastLoss(id, runs);
    return items.filter(item => (item.id === id ? !isRepaired(orderedItem, item) : orderedItem && holdsTheSameCode(orderedItem, item))).map(item => ({ item, option }));
  });
};

export const sortItemsByVerdict = ({ items, runs, model, readText }) => {
  const acceptedIds = listAcceptedIds(model);
  const ordered = listOrdersNotFollowed(items, runs, model);
  const orderedIds = new Set(ordered.map(({ item }) => item.id));
  const unchecked = [];
  const against = [];
  for (const item of items.filter(({ id }) => !acceptedIds.has(id) && !orderedIds.has(id))) {
    const verdict = readVerdictOfTheItem(item, runs, readText);
    if (!verdict) unchecked.push(item);
    else if (verdict.against.length) against.push({ item, ...verdict });
  }
  return {
    unchecked,
    against,
    ordered: ordered.filter(({ item }) => !acceptedIds.has(item.id)),
    lapsed: unchecked.filter(item => holdsAVerdictWhoseLineIsGone(item, runs, readText)),
  };
};

export const countReturnedRunsOfThePlan = (runs, plan) => runs.filter(run => run.plan === plan && run.isReturned).length;

export const countAllowedRunsOfThePlan = (runs, plan, model) => {
  const idsOfThePlan = new Set(runs.filter(run => run.plan === plan).flatMap(run => run.items.map(({ id }) => id)));
  return RUNS_PER_PLAN + [...readOrderOfIdMap(model).keys()].filter(id => idsOfThePlan.has(id)).length;
};

export const chooseAnswerCheckRun = runs => {
  const lastRun = runs.at(-1);
  if (!lastRun) return 1;
  return lastRun.isReturned ? lastRun.run + 1 : lastRun.run;
};
