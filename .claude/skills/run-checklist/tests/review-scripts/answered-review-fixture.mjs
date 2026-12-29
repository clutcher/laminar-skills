import fs from "node:fs";
import path from "node:path";
import { readPlannedReview, runStepOfTheReview } from "./review-of-a-change-fixture.mjs";
import { scripts } from "./scratch-change.mjs";

const { readAbstractionsWithTheirEnrichments } = await import(path.join(scripts, "run-files/abstractions/AbstractionsWithTheirEnrichments.mjs"));
const { runReviewCommandLine } = await import(path.join(scripts, "cli/commands/ReviewCommandLine.mjs"));
const { readResultLine } = await import(path.join(scripts, "cli/ResultLine.mjs"));
const { SCREEN_FIELDS } = await import(path.join(scripts, "checks/CheckCatalog.mjs"));
const { groupTheFindingsOfTheRun, isSettledByTheScript } = await import(path.join(scripts, "review/findings/FindingsOfTheRun.mjs"));
const { GroupBlock } = await import(path.join(scripts, "review/findings/second-look/GroupBlock.mjs"));
const { HandOffOfTheRun } = await import(path.join(scripts, "review/findings/second-look/HandOffOfTheRun.mjs"));

const AGENT_PREFIX = "laminar:review-";

const EVERY_SCREEN_ANSWER = Object.freeze(Object.fromEntries(SCREEN_FIELDS.map(field => [field, true])));

const NOT_REFUTED = Object.freeze({ answer: "not refuted", line: "none", rule: "none", reason: "it holds" });

const REFUTED = Object.freeze({ answer: "refuted", line: "1", rule: "none", reason: "a second reading" });

const GROUPS_LEFT_OPEN = /^Groups to answer: /m;

const NUMBERS_NEEDED = /^Verdicts needed: (.*)$/m;

const JUDGE_CALL_HEAD = /^### (U\d+) · /;

const POSSIBLE_FINDING = /^Possible finding: (\d+) · (\S+) · (.*)$/gm;

const listNeededNumbers = message => NUMBERS_NEEDED.exec(message)[1].split(", ").map(Number);

const readFileOfTheCall = ({ message }) => fs.readFileSync(message.split("\n")[0], "utf8");

const listFindingsOfTheCall = call => [...readFileOfTheCall(call).matchAll(POSSIBLE_FINDING)].map(([, number, check, shownName]) => ({ number: Number(number), check, shownName }));

const readRole = ({ agentType }) => agentType.slice(AGENT_PREFIX.length);

// A verdict names its finding by the number that the verifier reads, or by the shown name and the check of the finding.
function numberTheVerdict({ shownName, check, ...verdict }, findings) {
  const { number } = findings.find(finding => finding.shownName === shownName && finding.check === check) ?? {};
  return { fact: "", possibleFinding: number, ...verdict };
}

// The answers of the agents of 1 review. A finding names its judge call by judgeCallId, the id that the planned review shows.
class AnswersOfTheAgents {
  constructor({ findings = [], coveredPaths = [], screenAnswer = {}, ioRules = [], secondIoRules = [], verdicts = [], answers = [], rulesOnTheRest = true, refutes = () => verdicts.length > 0 }) {
    this.given = { findings, coveredPaths, screenAnswer, ioRules, secondIoRules, answers, rulesOnTheRest, refutes };
    this.openVerdicts = verdicts;
  }

  // calls is every call of the stage that the answered call belongs to.
  createAnswer(call, calls) {
    const role = readRole(call);
    if (role === "screen-presence") return this.createAnswerOfTheScreen(call);
    if (role === "screen-io") return { rules: GROUPS_LEFT_OPEN.test(call.message) ? this.given.secondIoRules : this.given.ioRules };
    if (role === "answer-finder") return { answers: this.given.answers };
    if (role === "refuter") return this.given.refutes(readFileOfTheCall(call)) ? REFUTED : NOT_REFUTED;
    if (role === "verifier") return { verdicts: this.createVerdicts(call, calls.flatMap(listFindingsOfTheCall)) };
    return this.createAnswerOfTheJudge(call);
  }

  createAnswerOfTheScreen(call) {
    const { abstractions } = JSON.parse(readFileOfTheCall(call));
    return { answers: abstractions.map(({ abstractionId }) => ({ abstractionId, ...EVERY_SCREEN_ANSWER, ...this.given.screenAnswer })) };
  }

  // The verifier keeps each finding that no given verdict names, and rules on none of them where rulesOnTheRest is false. A verdict on a number of no finding goes into the answer of the first call.
  createVerdicts({ message }, findingsOfTheStage) {
    const needed = listNeededNumbers(message);
    const isOfThisCall = ({ possibleFinding }) => needed.includes(possibleFinding) || !findingsOfTheStage.some(({ number }) => number === possibleFinding);
    const numbered = this.openVerdicts.map(verdict => numberTheVerdict(verdict, findingsOfTheStage));
    const ofThisCall = numbered.filter(isOfThisCall);
    this.openVerdicts = numbered.filter(verdict => !isOfThisCall(verdict));
    const kept = needed.filter(number => this.given.rulesOnTheRest && !ofThisCall.some(({ possibleFinding }) => possibleFinding === number));
    return [...ofThisCall, ...kept.map(possibleFinding => ({ possibleFinding, decision: "keep", fact: "" }))];
  }

  createAnswerOfTheJudge(call) {
    const [, idOfTheCall] = JUDGE_CALL_HEAD.exec(readFileOfTheCall(call));
    const selectAnswersOfTheCall = answers => answers.filter(({ judgeCallId }) => judgeCallId === idOfTheCall).map(({ judgeCallId, ...answer }) => answer);
    return { findings: selectAnswersOfTheCall(this.given.findings), covered: selectAnswersOfTheCall(this.given.coveredPaths) };
  }
}

const CALL_LINE_START = "{\"callHash\"";

// The calls in the stage files of 1 stage, as the workflow would send them.
export const readCallsOfTheStage = ({ workflowArgs }) => workflowArgs.stageFiles
  .flatMap(file => fs.readFileSync(file, "utf8").split("\n"))
  .filter(line => line.startsWith(CALL_LINE_START))
  .map(line => JSON.parse(line.replace(/,$/, "")));

const EMPTY_VALUE_BY_TYPE_MAP = new Map([["string", ""], ["boolean", false], ["integer", 0], ["number", 0], ["object", {}]]);

function createEmptyValue({ type, enum: values, items, minItems = 0 }) {
  if (values !== undefined) return values[0];
  if (type === "array") return Array.from({ length: minItems }, () => createEmptyValue(items));
  return EMPTY_VALUE_BY_TYPE_MAP.get(type);
}

// An agent must give every field that its schema requires, and a test names only the fields that it is about.
function completeTheAnswer(schema, answer) {
  if (Array.isArray(answer)) return answer.map(item => completeTheAnswer(schema.items ?? {}, item));
  if (answer === null || typeof answer !== "object") return answer;

  const { properties = {}, required = [] } = schema;
  const missing = required.filter(key => answer[key] === undefined).map(key => [key, createEmptyValue(properties[key])]);
  return Object.fromEntries([...Object.entries(answer), ...missing].map(([key, value]) => [key, completeTheAnswer(properties[key] ?? {}, value)]));
}

const readResultOfTheStep = (words, runFolder) => readResultLine(runStepOfTheReview(words, runFolder, runFolder).join("\n"));

function answerEveryStage(runFolder, agents) {
  const returnFile = path.join(path.dirname(runFolder), "return-of-a-stage.json");
  const asked = [];
  let next = readResultOfTheStep(["next", "--approved"], runFolder);
  while (!next.done) {
    const calls = readCallsOfTheStage(next);
    asked.push(...calls.map(call => ({ role: readRole(call), message: call.message })));
    fs.writeFileSync(returnFile, JSON.stringify({ answers: calls.map(call => ({ callHash: call.callHash, answer: completeTheAnswer(call.schema, agents.createAnswer(call, calls)) })) }));
    next = readResultOfTheStep(["next", "--return", returnFile], runFolder);
  }
  return asked;
}

// A review whose agents all answered, with its results and its 3 reports.
class AnsweredReview {
  constructor(given, asked, results, report) {
    this.given = given;
    this.runFolder = given.runFolder;
    this.asked = asked;
    this.results = results;
    this.counts = report.counts;
    this.banner = report.banner;
    this.grouped = groupTheFindingsOfTheRun(results, given);
    this.review = this.readFile("review.md");
    this.evidence = this.readFile("review-evidence.md");
    this.sarif = JSON.parse(this.readFile("review.sarif"));
  }

  get sarifResults() {
    return this.sarif.runs[0].results;
  }

  get groups() {
    return this.grouped.groups;
  }

  get findings() {
    return this.groups.flatMap(({ findings }) => findings);
  }

  // The groups that hold a finding of a judge.
  get groupsOfTheJudges() {
    return this.groups.filter(group => !isSettledByTheScript(group));
  }

  readFile(fileName) {
    return fs.readFileSync(path.join(this.runFolder, fileName), "utf8");
  }

  // A group with the lines that it quotes, the lines around them, its callers and its changed lines, as the verifier would read them.
  findItem(shownName) {
    const handOff = new HandOffOfTheRun({ resultsOfTheRun: this.results, ...this.given, abstractionsFile: readAbstractionsWithTheirEnrichments(this.runFolder) }, () => "");
    return new GroupBlock(this.groups.find(group => group.shownName === shownName), handOff);
  }

  countCallsOf(role) {
    return this.asked.filter(each => each.role === role).length;
  }

  // The texts of the files that the messages to 1 agent of the second look name.
  listFilesOf(role) {
    return this.asked.filter(each => each.role === role).map(readFileOfTheCall);
  }
}

// Answers every question of a run whose plan is written, and writes no report of it.
export const answerTheCalls = (runFolder, given = {}) => answerEveryStage(runFolder, new AnswersOfTheAgents(given));

// Writes the results and the reports of a run whose questions are answered.
export function writeTheReports(runFolder, { decidedReviewFile, reviewedRevisions, asked = [] } = {}) {
  const decidedWords = decidedReviewFile === undefined ? [] : ["--decided-review", decidedReviewFile];
  const revisionWords = reviewedRevisions === undefined ? [] : ["--repo", reviewedRevisions.repository, "--range", reviewedRevisions.revisions];
  const report = readResultOfTheStep(["results", ...decidedWords, ...revisionWords], runFolder);
  const results = JSON.parse(fs.readFileSync(path.join(runFolder, "results.json"), "utf8"));
  return new AnsweredReview(readPlannedReview(runFolder).given, asked, results, report);
}

// Answers every question of a run whose plan is written, and writes its reports. given holds findings, coveredPaths, screenAnswer, ioRules, secondIoRules, which answer the call about the groups that the first rules leave open, verdicts and answers in the words of the agents, rulesOnTheRest, which is false where the verifier says nothing on a finding that no verdict names, and refutes, which says of a refute file whether the refuter refutes its claim. The refuter refutes every claim where a verdict is given, and none otherwise.
export function answerTheRun(runFolder, { decidedReviewFile, reviewedRevisions, ...given } = {}) {
  const asked = answerTheCalls(runFolder, given);
  return writeTheReports(runFolder, { decidedReviewFile, reviewedRevisions, asked });
}

export const answerTheReview = (planned, given) => answerTheRun(planned.runFolder, given);

// Runs 1 command as a user types it, and gives its exit code and what it prints.
export async function runReviewCommand(words, workingFolder) {
  const lines = [];
  const errorLines = [];
  const exitCode = await runReviewCommandLine(words, workingFolder, () => "", line => lines.push(line), line => errorLines.push(line));
  return { exitCode, lines, errorLines };
}

const NUMBERED_LINE = /^(\d+): (.*)$/;

const INDENT = "    ";

const countBraces = (text, brace) => text.split(brace).length - 1;

function indentByTheBraces(texts) {
  let depth = 0;
  return texts.map(text => {
    const indented = `${INDENT.repeat(text.startsWith("}") ? depth - 1 : depth)}${text}`;
    depth += countBraces(text, "{") - countBraces(text, "}");
    return indented;
  });
}

// The lines of a file that holds each given line at its number, as "20: }", indented by its braces, and an empty line everywhere else.
export function createFileWithLinesAt(...numberedLines) {
  const parsedLines = numberedLines.map(numberedLine => NUMBERED_LINE.exec(numberedLine)).map(([, line, text]) => ({ line: Number(line), text }));
  const indentedTexts = indentByTheBraces(parsedLines.map(({ text }) => text));
  const textByLineMap = new Map(parsedLines.map(({ line }, order) => [line, indentedTexts[order]]));
  return Array.from({ length: Math.max(...textByLineMap.keys()) }, (_, index) => textByLineMap.get(index + 1) ?? "");
}
