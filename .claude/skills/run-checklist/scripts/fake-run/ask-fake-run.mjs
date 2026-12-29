import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { findRepositoryRoot, readMaintainerSettings } from "../settings/MaintainerSettings.mjs";
import { answerPredictionAndComparison, answerTheShopCall, SHOP_LINES, SHOP_SOURCE } from "./ask-fake-shop.mjs";
import { runFakeWorkflow } from "./workflow-runtime.mjs";

const repositoryRoot = findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url)));
const pluginManifest = path.join(repositoryRoot, readMaintainerSettings({ repositoryRoot }).scopes.manifests.plugin);
const pluginRoot = path.dirname(path.dirname(pluginManifest));
const engineScripts = path.join(pluginRoot, "skills/review/scripts");
const REVIEW_SCRIPT = path.join(pluginRoot, "skills/review/scripts/runReview.mjs");
const ASK_WORKFLOW_FILE = path.join(pluginRoot, "workflows/abstraction-review-ask.js");
const SETUP_FIXTURES = path.join(repositoryRoot, ".claude/skills/run-checklist/tests/abstraction-review/fixtures");
const { readResultLine } = await import(path.join(engineScripts, "cli/ResultLine.mjs"));
const { writeStageFile } = await import(path.join(engineScripts, "ask/StageFiles.mjs"));

// A tree may have any number of stages; this count only ends a run whose stages never close.
const MAXIMUM_STAGE_RUNS = 100;

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "laminar-ask-fake-run-"));
process.on("exit", () => fs.rmSync(scratch, { recursive: true, force: true }));

const readAgentName = listed => /^name: (\S+)$/m.exec(fs.readFileSync(path.resolve(pluginRoot, listed), "utf8"))[1];
const LISTED_AGENT_FILES = JSON.parse(fs.readFileSync(pluginManifest, "utf8")).agents;
const createAgentTypes = agentFiles => new Set(agentFiles.map(listed => `laminar:${readAgentName(listed)}`));
const AGENT_TYPES = createAgentTypes(LISTED_AGENT_FILES);
const TEXT_AGENT_TYPES = createAgentTypes(LISTED_AGENT_FILES.filter(listed => listed.includes("/abstraction-review/find-abstractions/")));
const CHECK_AGENT_TYPES = createAgentTypes(LISTED_AGENT_FILES.filter(listed => listed.includes("/abstraction-review/analyse-abstractions/")));

let taskOutputCount = 0;

function check(name, ok, detail) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) process.exitCode = 1;
}

function runTheReview(...argv) {
  try {
    const printed = execFileSync(process.execPath, [REVIEW_SCRIPT, ...argv], { cwd: scratch, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { exitCode: 0, printed, result: readResultLine(printed) };
  } catch (error) {
    return { exitCode: error.status, printed: `${error.stdout}${error.stderr}`, result: undefined };
  }
}

function writeTaskOutput(returned) {
  taskOutputCount += 1;
  const taskOutputFile = path.join(scratch, `task-${taskOutputCount}.output`);
  fs.writeFileSync(taskOutputFile, JSON.stringify({ result: returned }));
  return taskOutputFile;
}

const askTheStage = (workflowArgs, answerTheCall) => runFakeWorkflow(ASK_WORKFLOW_FILE, workflowArgs, { agentTypes: AGENT_TYPES, answerTheCall });

async function runTheStages(runFolder, firstOpened, answerTheCall) {
  const stageRuns = [];
  let opened = firstOpened;
  while (opened.result?.done === false && stageRuns.length < MAXIMUM_STAGE_RUNS) {
    const asked = await askTheStage(opened.result.workflowArgs, answerTheCall);
    const next = runTheReview("next", "--run", runFolder, "--return", writeTaskOutput(asked.returned));
    stageRuns.push({ stage: opened.result.stage, asked, next });
    opened = next;
  }
  if (opened.result?.done === false) check(`the stages of ${runFolder} close`, false, `still open after ${MAXIMUM_STAGE_RUNS} stage runs`);
  return { stageRuns, last: opened };
}

const readRunFile = (runFolder, file) => JSON.parse(fs.readFileSync(path.join(runFolder, file), "utf8"));

const listLabels = asked => asked.agentCalls.map(call => call.options.label);

const listLabelsOfTheRuns = stageRuns => stageRuns.flatMap(stageRun => listLabels(stageRun.asked));

const countLabels = (labels, questionId, tail) => labels.filter(label => label.startsWith(`${questionId} `) && label.endsWith(tail)).length;

const formatShortId = ({ checkId, abstractionId, target }) => {
  const id = abstractionId ?? target.ids[0];
  return `${checkId} ${id.slice(id.lastIndexOf("/") + 1)}`;
};

const listShortIds = entries => entries.map(formatShortId).sort().join(", ");

const findResult = (results, shortId) => results.checkResults.find(result => formatShortId(result) === shortId);

const sourceFolder = path.join(scratch, "source");
fs.mkdirSync(sourceFolder);
const sourceFile = path.join(sourceFolder, SHOP_SOURCE);
fs.writeFileSync(sourceFile, `${SHOP_LINES.join("\n")}\n`);
const runFolder = path.join(scratch, "run");

const outlined = runTheReview("extract", "--by-failure", "--document", sourceFile, "--run", runFolder);

const SILENT_ASKS_OF_THE_NAMES_QUESTION = 2;
let namesCallCount = 0;

function answerTheTextCall(prompt, options) {
  if (options.label.startsWith("EA3 ")) {
    namesCallCount += 1;
    if (namesCallCount <= SILENT_ASKS_OF_THE_NAMES_QUESTION) return null;
  }
  return answerTheShopCall(prompt, options);
}

async function runTheTextStages(firstOpened) {
  const textStageRuns = [];
  let opened = firstOpened;
  while (opened.result?.workflow !== undefined && textStageRuns.length < MAXIMUM_STAGE_RUNS) {
    const asked = await askTheStage(opened.result.workflowArgs, answerTheTextCall);
    textStageRuns.push({ stage: opened.result.stage, asked });
    opened = runTheReview("extract", "--by-failure", "--run", runFolder, "--return", writeTaskOutput(asked.returned));
  }
  return { textStageRuns, last: opened };
}

const { textStageRuns, last: abstracted } = await runTheTextStages(outlined);
const textCalls = textStageRuns.flatMap(stageRun => stageRun.asked.agentCalls);
const found = fs.existsSync(path.join(runFolder, "found.md")) ? fs.readFileSync(path.join(runFolder, "found.md"), "utf8") : "";
check("the ask workflow runs the 3 text stages on the agents of the text questions, asks a call with no answer once more, and the returns build the abstractions file and the found file",
  outlined.exitCode === 0 && outlined.result.workflow === "abstraction-review-ask"
  && textStageRuns.map(stageRun => stageRun.stage).join() === "1,1,2,3"
  && textCalls.every(call => TEXT_AGENT_TYPES.has(call.options.agentType))
  && abstracted.exitCode === 0 && fs.existsSync(path.join(runFolder, "abstractions.json"))
  && ["Cold room", "cheese wheels", "Printer", "receipts"].every(name => found.includes(name))
  && ["CHECKS OF A RULE", "Courier app (line", "Warehouse: the name does not stand in its sentence"].every(line => found.includes(line)),
  abstracted.printed.trim().split("\n")[0]);

const coverage = fs.existsSync(path.join(runFolder, "coverage.md")) ? fs.readFileSync(path.join(runFolder, "coverage.md"), "utf8") : "";
check("the coverage report lists the table of contents as left out with its reason, and no text question sees it",
  coverage.includes("the list is navigation") && !textCalls.some(call => call.prompt.includes("who does what")),
  coverage.split("\n").find(line => line.includes("navigation")));

const [, namesWithNothingSaid = ""] = found.split("NAMED, BUT NOTHING SAID OF THEM");
check("a thing that the text only mentions is asked about once, and keeps no statement in the found file",
  textCalls.filter(call => call.options.label.startsWith("EA7 ")).length === 1 && namesWithNothingSaid.includes("Courier app (line"),
  namesWithNothingSaid.trim());

const planned = runTheReview("plan", "--run", runFolder);
const unapproved = runTheReview("next", "--run", runFolder);
check("plan starts nothing, and next opens no stage before the yes of the user",
  planned.exitCode === 0 && planned.result.approved === false && !fs.existsSync(path.join(runFolder, "stages/1.1.workflow.js"))
  && unapproved.exitCode === 1 && unapproved.printed.includes("has not approved"),
  unapproved.printed.trim());

const approved = runTheReview("next", "--run", runFolder, "--approved");
const resumed = runTheReview("next", "--run", runFolder);
const withNoStageFile = await askTheStage({}, answerTheShopCall);
const refusedReturn = runTheReview("next", "--run", runFolder, "--return", writeTaskOutput(withNoStageFile.returned));
check("a run that stopped with an open stage goes on with next, which names the same stage files; a workflow that did not run saves nothing and leaves the stage open",
  approved.result.stage === 1 && resumed.exitCode === 0 && resumed.result.stage === 1
  && resumed.result.workflowArgs.stageFiles.join() === approved.result.workflowArgs.stageFiles.join()
  && withNoStageFile.agentCalls.length === 0 && refusedReturn.exitCode === 1 && refusedReturn.printed.includes("the workflow did not run")
  && runTheReview("next", "--run", runFolder).result.stage === 1,
  refusedReturn.printed.trim());

const isTheSilentCall = label => label.startsWith("PF1 ") && label.endsWith("/cancel-order");
const isTheRefusedCall = label => label.startsWith("UP1 ") && label.endsWith("/services");

function answerWithTheFailedCalls(prompt, options) {
  if (isTheSilentCall(options.label)) return null;
  const answer = answerTheShopCall(prompt, options);
  return isTheRefusedCall(options.label) ? { ...answer, anyGroup: "some", groups: [{ thing: "work", members: [99] }] } : answer;
}

const reviewed = await runTheStages(runFolder, resumed, answerWithTheFailedCalls);
const [firstStage, askedAgain] = reviewed.stageRuns;
const askedLabels = listLabelsOfTheRuns(reviewed.stageRuns);
check("the 3 question stages run through the ask workflow on the agents of the questions, and next says that all stages are done",
  reviewed.stageRuns.map(stageRun => stageRun.stage).join() === "1,1,2,3" && reviewed.last.result.done === true
  && reviewed.stageRuns.every(stageRun => stageRun.asked.agentCalls.every(call => CHECK_AGENT_TYPES.has(call.options.agentType)))
  && countLabels(listLabels(reviewed.stageRuns[2].asked), "PF2", "/find-order") === 1,
  reviewed.stageRuns.map(stageRun => `stage ${stageRun.stage}: ${stageRun.asked.agentCalls.length} call(s)`).join(" · "));
const secondStageLabels = listLabels(reviewed.stageRuns[2].asked);
check("the later question of each IM check is asked in the second stage, about the pairs whose first step found 2 places or writers together",
  countLabels(secondStageLabels, "IM3", "-euros") === 1 && countLabels(secondStageLabels, "IM3", "-delivery-cost") === 1
  && countLabels(secondStageLabels, "IM9", "/order-table") === 1,
  secondStageLabels.filter(label => label.startsWith("IM")).join(" · "));
const thirdStageLabels = listLabels(reviewed.stageRuns[3].asked);
check("IM/decisionInSeveralPlaces looks a second time only at the check that its first answer calls different, and asks of 2 decisions that repeat each other what each tells and who decides, and never whether both can hold",
  countLabels(secondStageLabels, "IM4", "-delivery-cost") === 1 && countLabels(secondStageLabels, "IM4", "-euros") === 0
  && countLabels(secondStageLabels, "IM5", "-delivery-cost") === 1 && countLabels(thirdStageLabels, "IM5", "-euros") === 1
  && ["-euros", "-delivery-cost"].every(ending => countLabels(thirdStageLabels, "IM7", ending) === 1)
  && !thirdStageLabels.some(label => label.startsWith("IM6 ")),
  [...secondStageLabels, ...thirdStageLabels].filter(label => /^IM[1-7] /.test(label)).join(" · "));
check("PF/misleadingName asks in the third stage whether a name misleads only where a statement is wrong, and whether it leads to its statements only where every statement of a heading is new",
  thirdStageLabels.filter(label => label.startsWith("PF3 ")).every(label => ["/find-order", "/nightly-import"].some(ending => label.endsWith(ending)))
  && countLabels(thirdStageLabels, "PF3", "/find-order") === 1 && countLabels(thirdStageLabels, "PF3", "/nightly-import") === 1
  && thirdStageLabels.filter(label => label.startsWith("PF4 ")).every(label => label.endsWith("/helpers"))
  && countLabels(thirdStageLabels, "PF4", "/helpers") === 1,
  thirdStageLabels.filter(label => label.startsWith("PF")).join(" · "));
check("IM/changeInSeveralPlaces asks about a piece of data with 1 named owner in the first stage, and never for the writers of the same data",
  countLabels(listLabels(firstStage.asked), "IM9", "/cheese-wheels") === 1
  && countLabels(askedLabels, "IM8", "/cheese-wheels") === 0,
  askedLabels.filter(label => /^IM[89] /.test(label)).join(" · "));
check("a call that returns nothing is asked 2 times by the workflow and not again by next, a refused answer is asked once more, and then both are left",
  countLabels(listLabels(firstStage.asked), "PF1", "/cancel-order") === 2
  && countLabels(listLabels(firstStage.asked), "UP1", "/services") === 1
  && askedAgain.asked.agentCalls.length === 1 && countLabels(askedLabels, "PF1", "/cancel-order") === 2
  && countLabels(askedLabels, "UP1", "/services") === 2
  && firstStage.next.result.answers.refused === 1 && firstStage.next.result.answers.withNoAnswer === 1,
  JSON.stringify(askedAgain.next.result?.answers));

const reported = runTheReview("results", "--run", runFolder);
const results = readRunFile(runFolder, "results.json");
const { findings } = readRunFile(runFolder, "findings.json");
const notJudged = results.checkResults.filter(result => result.state === "not judged");
check("the pairs with a step with no answer are not judged, never a pass",
  listShortIds(notJudged) === "PF/misleadingName cancel-order, UP/detailsAmongParts services"
  && findResult(results, "UP/detailsAmongParts services").notCheckedReason.unansweredStepNames.join() === "innerAbstractionsWhichAreTogether"
  && ["UP2", "UP3", "UP4", "UP5", "UP20"].every(questionId => countLabels(askedLabels, questionId, "/services") === 1)
  && findResult(results, "PF/misleadingName cancel-order").notCheckedReason.unansweredStepNames.join() === "whatTheNamePredicts",
  listShortIds(notJudged));
const report = fs.readFileSync(path.join(runFolder, "report.md"), "utf8");
check("results reports 1 finding per problem, and the report quotes the source lines",
  reported.exitCode === 0
  && listShortIds(findings) === "IM/changeInSeveralPlaces cheese-wheels, IM/changeInSeveralPlaces order-table, PF/misleadingName find-order, PF/misleadingName nightly-import, PF/misplacedInnerPart stock, UP/detailsAmongParts party-order"
  && report.includes("returns the order and marks it paid") && report.includes("Its details: "),
  listShortIds(findings));

const labelsOfTheInnerPartCheck = askedLabels.filter(label => /^PF[56] /.test(label));
check("PF/misplacedInnerPart asks only about the names directly under the title, and looks for another name only for the inner part that the name does not describe",
  labelsOfTheInnerPartCheck.filter(label => label.startsWith("PF5 ")).every(label => /^PF5 document:\/[^/ ]+$/.test(label))
  && countLabels(labelsOfTheInnerPartCheck, "PF5", "document:/stock") === 1
  && labelsOfTheInnerPartCheck.filter(label => label.startsWith("PF6 ")).join() === "PF6 document:/stock inner part 1"
  && findResult(results, "PF/misplacedInnerPart order-service").notCheckedReason.cause === "not an outermost name",
  labelsOfTheInnerPartCheck.join(" · "));

const foundAfterTheResults = fs.readFileSync(path.join(runFolder, "found.md"), "utf8");
check("the report puts what is changed in 2 places before the names that mislead and the details, and the coverage and the stage costs stand in the found file",
  report.indexOf("### What is decided or changed in more than 1 place") < report.indexOf("### Names that mislead")
  && report.indexOf("### Names that mislead") < report.indexOf("### Details that stand outside their part")
  && !report.includes("It promises: ") && !report.includes("What you can do")
  && !report.includes("## Coverage") && !report.includes("## Stage costs")
  && foundAfterTheResults.startsWith(found) && ["COVERAGE", "STAGE COSTS"].every(title => foundAfterTheResults.includes(`\n${title}\n`)),
  report.split("\n").filter(line => line.startsWith("### ")).join(", "));

check("the report ends with the checks that ran, and no section is empty",
  /\n\d+ checks ran: [A-Za-z\/, ]+\.(?: \d+ places? (?:was|were) not read; `found\.md` lists (?:it|them)\.)?\n$/.test(report) && !report.includes("None."),
  report.trimEnd().split("\n").at(-1));

const isTheSamePair = (left, right) => formatShortId(left) === formatShortId(right);
const questionResults = results.checkResults.filter(result => result.state === "to consider");
const isJoinedIntoAQuestion = question => question.findings.every(finding => results.joinedFindings.some(joined => joined.id === finding.joinedInto && joined.state === "to consider"));
const reviewResult = readRunFile(runFolder, "findings.json");
check("results keeps the questions to the writer apart from the findings, in both files and in the report, and IM/decisionInSeveralPlaces has none where 2 places agree and nobody is named who decides",
  results.version === 5 && reviewResult.version === 5 && Array.isArray(reviewResult.considerations)
  && report.indexOf("## To consider") > report.indexOf("## Findings") && !report.includes("## Decided findings")
  && questionResults.every(question => isJoinedIntoAQuestion(question) || reviewResult.considerations.some(consideration => isTheSamePair(consideration, question)))
  && !findings.some(finding => questionResults.some(question => isTheSamePair(finding, question)))
  && listShortIds(reviewResult.considerations) === "PF/misleadingName helpers"
  && findResult(results, "IM/decisionInSeveralPlaces an-order-ships-free-above-50-euros").state === "pass"
  && report.includes("Does the name Helpers tell a reader what stands behind it?"),
  listShortIds(reviewResult.considerations ?? []));

async function reviewWithTheSetup(setupName, answerTheCall) {
  const setupRunFolder = path.join(scratch, setupName);
  const setupAgentsFolder = path.join(SETUP_FIXTURES, setupName, "agents");
  fs.cpSync(setupAgentsFolder, path.join(scratch, ".claude", "agents"), { recursive: true });
  for (const fileName of fs.readdirSync(setupAgentsFolder)) AGENT_TYPES.add(readAgentName(path.join(setupAgentsFolder, fileName)));
  runTheReview("extract", "--by-failure", "--abstractions", path.join(runFolder, "abstractions.json"), "--run", setupRunFolder);
  runTheReview("plan", "--run", setupRunFolder, "--checks-folder", path.join(SETUP_FIXTURES, setupName));
  const opened = runTheReview("next", "--run", setupRunFolder, "--approved");
  const { stageRuns, last } = await runTheStages(setupRunFolder, opened, answerTheCall);
  const setupReported = runTheReview("results", "--run", setupRunFolder);
  const isDone = last.result?.done === true && setupReported.exitCode === 0;
  return {
    isDone,
    stages: stageRuns.map(stageRun => stageRun.stage).join(),
    labels: listLabelsOfTheRuns(stageRuns),
    findings: isDone ? listShortIds(readRunFile(setupRunFolder, "findings.json").findings) : setupReported.printed.trim(),
  };
}

const pfAsOneQuestion = await reviewWithTheSetup("setup-pf-as-1-question", answerPredictionAndComparison);
check("a checks folder with PF/misleadingName as 1 question runs in 1 stage through the same modules",
  pfAsOneQuestion.isDone && pfAsOneQuestion.stages === "1" && pfAsOneQuestion.labels.every(label => label.startsWith("PF1 "))
  && pfAsOneQuestion.findings === "PF/misleadingName find-order, PF/misleadingName nightly-import",
  `${pfAsOneQuestion.stages} · ${pfAsOneQuestion.findings}`);

fs.appendFileSync(sourceFile, "- A line that came after the run.\n");
const changedResults = runTheReview("results", "--run", runFolder);
const changedNext = runTheReview("next", "--run", runFolder);
check("a source that changed after the abstractions step stops results and next",
  [changedResults, changedNext].every(stopped => stopped.exitCode === 1 && stopped.printed.includes("changed after the run read it")),
  changedResults.printed.trim());

const callsOverTheLimit = Array.from({ length: 12 }, (_, index) => ({
  callHash: `hash-${index}`, label: `PF1 large ${index}`, agentType: [...CHECK_AGENT_TYPES][0], model: "haiku", effort: "low", message: "x".repeat(50_000), createSchema: () => ({ type: "object", properties: {} }),
}));
const { args: argsOfTheLargeStage } = writeStageFile(path.join(scratch, "large-run"), 1, callsOverTheLimit);
const askedLargeStage = await askTheStage(argsOfTheLargeStage, () => ({}));
const [firstLargeFile] = argsOfTheLargeStage.stageFiles;
const missingStageFile = `${firstLargeFile}.missing`;
const askedWithAMissingFile = await askTheStage({ stageFiles: [firstLargeFile, missingStageFile] }, () => ({}));
check("the ask workflow loads a stage of several files and asks every call in its order, and a file that cannot be loaded stops the stage before a call is asked",
  argsOfTheLargeStage.stageFiles.length > 1
  && listLabels(askedLargeStage).join() === callsOverTheLimit.map(call => call.label).join()
  && askedLargeStage.returned.answers.length === callsOverTheLimit.length
  && askedWithAMissingFile.agentCalls.length === 0 && askedWithAMissingFile.returned.stopped.includes(missingStageFile),
  `${argsOfTheLargeStage.stageFiles.length} files · ${askedWithAMissingFile.returned.stopped}`);

let refusalCount = 0;

function writeScript(body) {
  refusalCount += 1;
  const scriptFile = path.join(scratch, `refusal-${refusalCount}.js`);
  fs.writeFileSync(scriptFile, `export const meta = {\n  name: "refusal",\n  description: "a script of the fake run",\n}\n${body}\n`);
  return scriptFile;
}

async function readRefusal(body) {
  try {
    const run = await runFakeWorkflow(writeScript(body), {}, { agentTypes: AGENT_TYPES, answerTheCall: () => ({ concrete: "yes" }) });
    return `returned ${JSON.stringify(run.returned)}`;
  } catch (error) {
    return error.message;
  }
}

const QUESTION_AGENT_OPTIONS = 'agentType: "laminar:abstraction-review-pf1-what-the-name-predicts"';
const scriptThatNestsTwice = writeScript(`return await workflow({ scriptPath: ${JSON.stringify(writeScript("return 1"))} })`);
const REFUSALS = [
  [`return await workflow({ scriptPath: ${JSON.stringify(scriptThatNestsTwice)} })`, "nesting is 1 level only"],
  ["return Date.now()", "Date.now() is not available"],
  ["return new Date()", "new Date() is not available"],
  ["return Math.random()", "Math.random() is not available"],
  ["return process.cwd()", "process is not defined"],
  ['return require("node:fs")', "require is not defined"],
  ['return await agent("ask", { agentType: "laminar:no-such-agent" })', "knows no agent type"],
  [`return await agent("ask", { ${QUESTION_AGENT_OPTIONS}, schema: { type: "array" } })`, "type object with properties"],
  [`return await agent("ask", { ${QUESTION_AGENT_OPTIONS}, schema: { type: "object", properties: {}, required: ["a"] } })`, "does not declare"],
  [`return await agent("ask", { ${QUESTION_AGENT_OPTIONS}, schema: { type: "object", properties: { concrete: { type: "boolean" } } } })`, "returned null"],
  ["return await parallel([Promise.resolve()])", "takes a list of functions"],
];
const refusals = [];
for (const [body, expected] of REFUSALS) {
  const refusal = await readRefusal(body);
  if (!refusal.includes(expected)) refusals.push(`${body}: ${refusal}`);
}
check("the fake of workflow(), agent() and parallel() refuses what the Workflow tool refuses", refusals.length === 0, refusals.join(" | "));
