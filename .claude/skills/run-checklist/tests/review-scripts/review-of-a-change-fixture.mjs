import fs from "node:fs";
import path from "node:path";
import { scratchChange, scripts } from "./scratch-change.mjs";
import { runReviewCommandAndWait } from "./synchronous-command-line.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { readAbstractionsWithTheirEnrichments } = await import(path.join(scripts, "run-files/abstractions/AbstractionsWithTheirEnrichments.mjs"));
const { AbstractionsFile } = await import(path.join(scripts, "abstractions/file/AbstractionsFile.mjs"));
const { TargetAbstractionIds } = await import(path.join(scripts, "abstractions/TargetAbstractionIds.mjs"));
const { asksForTheIoRules, writeTextOfTheIoSummary } = await import(path.join(scripts, "review/judges/IoRuleScreen.mjs"));
const { JudgedAbstraction } = await import(path.join(scripts, "review/judges/JudgedAbstraction.mjs"));
const { writeTextOfTheJudge } = await import(path.join(scripts, "review/judges/messages/TextOfTheJudge.mjs"));
const { listTextsOfTheScreenBatches } = await import(path.join(scripts, "review/judges/PresenceScreen.mjs"));
const { listFoundByTheScript, listJudgedForTheScript } = await import(path.join(scripts, "review/judges/settled/ScriptFindings.mjs"));
const { getScriptCheck } = await import(path.join(scripts, "review/findings/ScriptChecks.mjs"));
const { readRunFacts } = await import(path.join(scripts, "run-files/RunFactsFile.mjs"));

export const REVISIONS_OF_THE_SCRATCH_CHANGE = "main...change";

const PATH_OF_THE_SECOND_FILE = "a file beside this one";

// 1 call of a judge with what the judge reads. filesBeside holds the texts of the further files that the file of the judge names.
class PlannedJudgeCall {
  constructor(judgeCall, given) {
    this.id = judgeCall.id;
    this.judgeType = judgeCall.judgeType;
    this.checkIds = judgeCall.checkIds;
    this.enrichment = judgeCall.enrichment;
    this.target = new TargetAbstractionIds(judgeCall.target.ids);
    this.judged = new JudgedAbstraction(this.target, given);
    this.filesBeside = [];
    this.judgeCall = judgeCall;
    this.given = given;
  }

  get name() {
    return this.judged.name;
  }

  get shownName() {
    return this.judged.shownName;
  }

  get path() {
    return this.judged.path;
  }

  // The text of the file that the message of the judge names.
  get text() {
    this.writtenText ??= writeTextOfTheJudge(this.target, this.judgeCall, { ...this.given, target: this.target, writeFileBeside: text => {
      this.filesBeside.push(text);
      return PATH_OF_THE_SECOND_FILE;
    } });
    return this.writtenText;
  }

  // The lines of 1 section of the text, from its title to the next empty line.
  readSection(title) {
    const lines = this.text.split("\n");
    const start = lines.findIndex(line => line === title || line.startsWith(title));
    if (start < 0) return undefined;
    const end = lines.findIndex((line, index) => index > start && line === "");
    return lines.slice(start, end < 0 ? undefined : end);
  }
}

// A review up to the moment before its first question: the 3 files of its plan and the calls that the judges get.
export class PlannedReview {
  constructor(runFolder, built) {
    this.runFolder = runFolder;
    this.built = built;
    this.runFacts = { ...built.runFacts };
    this.abstractionsFile = new AbstractionsFile({ changes: [], ...built.abstractionsFile });
    this.enrichments = built.enrichments;
    this.given = { abstractionsFile: this.abstractionsFile, enrichments: this.enrichments, runFacts: this.runFacts, runFolder };
    this.judgeCalls = this.runFacts.judgeCalls.map(judgeCall => new PlannedJudgeCall(judgeCall, this.given));
  }

  // about is the shown name, the path of a folder or the id of what the judge is asked about.
  findJudgeCall(judgeType, about) {
    return this.judgeCalls.find(call => call.judgeType === judgeType && [call.shownName, call.path, ...call.target.ids].includes(about));
  }

  listJudgeCalls(judgeType) {
    return this.judgeCalls.filter(call => call.judgeType === judgeType);
  }

  listJudgeTypesAbout(about) {
    return this.judgeCalls.filter(call => [call.shownName, call.path].includes(about)).map(({ judgeType }) => judgeType);
  }

  // Each judged abstraction with the words of its change, its rank and its marks.
  listJudgedAbstractions() {
    const fieldGroups = (this.runFacts.fieldGroups ?? []).map(({ ids }) => ids);
    const targets = this.runFacts.judgedOrder.map(({ id }) => fieldGroups.find(ids => ids.includes(id)) ?? [id]);
    return [...new Map(targets.map(ids => [ids[0], ids])).values()].map(ids => new JudgedAbstraction(new TargetAbstractionIds(ids), this.given));
  }

  findJudgedAbstraction(shownName) {
    return this.listJudgedAbstractions().find(judged => judged.shownName === shownName || judged.path === shownName);
  }

  // What a script finds with no judge, by the name of its check.
  listFoundByTheScript(name) {
    return listJudgedForTheScript(name, this.given)
      .flatMap(({ target }) => listFoundByTheScript(name, getScriptCheck(name).checkId, new JudgedAbstraction(new TargetAbstractionIds(target.ids), this.given), this.given))
      .map(found => ({ ...found, shownName: new JudgedAbstraction(new TargetAbstractionIds([found.recordId]), this.given).shownName }));
  }

  listTextsOfTheScreenBatches() {
    return listTextsOfTheScreenBatches(this.given);
  }

  asksForTheIoRules() {
    return asksForTheIoRules(this.given);
  }

  writeTextOfTheIoSummary() {
    return writeTextOfTheIoSummary(this.given);
  }
}

const createRunFolder = () => path.join(createTemporaryFolder("review-of-a-change-"), "run");

const readCacheFolder = runFolder => path.join(path.dirname(runFolder), "cache");

// Runs 1 command of a review in the run folder as a user types it. A stop of the command is an error with its words.
export function runStepOfTheReview([command, ...words], runFolder, workingFolder, standardInputText) {
  const { exitCode, lines, errorLines } = runReviewCommandAndWait([command, "--run", runFolder, ...words], workingFolder, { cacheFolder: readCacheFolder(runFolder), standardInputText });
  if (exitCode !== 0) throw new Error(errorLines.join("\n"));
  return lines;
}

// The planned review of a run folder that the commands wrote.
export function readPlannedReview(runFolder) {
  const { enrichments, ...abstractionsFile } = readAbstractionsWithTheirEnrichments(runFolder);
  return new PlannedReview(runFolder, { runFacts: readRunFacts(runFolder), abstractionsFile, enrichments });
}

const createWordsOfAnOption = ([name, value]) => (value === undefined ? [] : [name, ...[value].flat()]);

const joinTheList = list => (list === undefined || list.length === 0 ? undefined : list.join(","));

const createWords = valueByOptionMap => Object.entries(valueByOptionMap).flatMap(createWordsOfAnOption);

function planTheRun(runFolder, { judges, paths, scales, shape, repository }, workingFolder) {
  runStepOfTheReview(["plan", ...createWords({ "--shape": shape, "--repo": repository, "--judges": joinTheList(judges), "--paths": joinTheList(paths), "--scales": joinTheList(scales) })], runFolder, workingFolder);
  return readPlannedReview(runFolder);
}

// source holds the values of the options of extract: revisions, files, wholeFiles, kindBase, uncommitted and exclude. options holds those of plan as lists: judges, paths and scales.
export function planTheReviewOfTheRepository(repository, { source: { revisions, files, wholeFiles, kindBase, uncommitted, exclude } = { revisions: REVISIONS_OF_THE_SCRATCH_CHANGE }, ...options } = {}) {
  const runFolder = createRunFolder();
  const words = createWords({ "--repo": repository, "--range": revisions, "--files": files, "--whole-files": joinTheList(wholeFiles), "--kind-base": kindBase, "--uncommitted": joinTheList(uncommitted), "--exclude": joinTheList(exclude) });
  runStepOfTheReview(["extract", ...words], runFolder, repository);
  return planTheRun(runFolder, options, repository);
}

export const planTheReviewOfAChange = (base, change, options) => planTheReviewOfTheRepository(scratchChange(base, change).repository, options);

// diff is the text of a patch or the path of a file that holds it.
export function planTheReviewOfAPatch(diff, { repository, ...options } = {}) {
  const runFolder = createRunFolder();
  const workingFolder = path.dirname(runFolder);
  const patchFile = fs.existsSync(diff) ? diff : path.join(workingFolder, "change.diff");
  if (patchFile !== diff) fs.writeFileSync(patchFile, diff);
  runStepOfTheReview(["extract", ...createWords({ "--diff": patchFile, "--repo": repository })], runFolder, workingFolder);
  return planTheRun(runFolder, options, workingFolder);
}

export function planTheReviewOfAShape(shapeModel, { repository = createTemporaryFolder("shape-repository-"), ...options } = {}) {
  const runFolder = createRunFolder();
  const shape = path.join(path.dirname(runFolder), "design-model.json");
  fs.writeFileSync(shape, JSON.stringify(shapeModel));
  return planTheRun(runFolder, { ...options, shape, repository }, repository);
}

export const planTheReviewOfADocument = (document, options) => planTheReviewOfTheDocuments({ document }, { workingFolder: path.dirname(document), ...options });

// source holds the values of the options of extract for documents: document, documents or text, title and exclude. input is what stands on the standard input.
export function planTheReviewOfTheDocuments({ document, documents, text, title, exclude }, { input, workingFolder, ...options } = {}) {
  const runFolder = createRunFolder();
  const folder = workingFolder ?? path.dirname(runFolder);
  const words = createWords({ "--document": document, "--documents": documents, "--text": text, "--title": title, "--exclude": joinTheList(exclude) });
  runStepOfTheReview(["extract", "--by-judges", ...words], runFolder, folder, input);
  return planTheRun(runFolder, options, folder);
}
