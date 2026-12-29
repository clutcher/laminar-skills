import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { check, createScratchFolder, listListedAgentNames, SKILL, WORKFLOWS } from "./fake-run-setup.mjs";
import { runFakeWorkflow } from "./workflow-runtime.mjs";

const REVIEW_SCRIPT = path.join(SKILL, "scripts/runReview.mjs");
const ASK_WORKFLOW_FILE = path.join(WORKFLOWS, "abstraction-review-ask.js");
const SARIF_CHECK = path.join(path.dirname(fileURLToPath(import.meta.url)), "sarif-check.mjs");
const AGENT_PREFIX = "laminar:review-";
const MAXIMUM_STAGE_COUNT = 20;

const scratch = createScratchFolder("code-review-fake-run");
const agentTypes = new Set([...listListedAgentNames()].map(name => `laminar:${name}`));
const agentsOfTheReview = JSON.parse(fs.readFileSync(path.join(SKILL, "scripts/review/judges/agents-of-the-review.json"), "utf8"));
const { readResultLine } = await import(path.join(SKILL, "scripts/cli/ResultLine.mjs"));

const TOTALS_FILE = "shop/src/orders/orderTotals.js";
const TOTALS_LINES = [
  "export function calculate(order) {",
  "  let total = 0;",
  "  for (const line of order.lines) {",
  "    total += line.price * line.count;",
  "  }",
  "  if (order.customer.kind === \"gold\") total = total * 0.9;",
  "  return total;",
  "}",
];
const repository = path.join(scratch, "repository");
fs.mkdirSync(path.join(repository, path.dirname(TOTALS_FILE)), { recursive: true });
fs.writeFileSync(path.join(repository, TOTALS_FILE), `${TOTALS_LINES.join("\n")}\n`);

function runTheReview(...argv) {
  try {
    const printed = execFileSync(process.execPath, [REVIEW_SCRIPT, ...argv], { cwd: repository, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { exitCode: 0, printed, result: readResultLine(printed) };
  } catch (error) {
    return { exitCode: error.status, printed: `${error.stdout}${error.stderr}`, result: undefined };
  }
}

const getRole = agentType => agentType.slice(AGENT_PREFIX.length);

// The smallest answer that a schema takes, such as a list with no finding.
function createSmallestAnswer({ type, enum: values, properties = {}, required = [], items, minItems = 0 }) {
  if (values !== undefined) return values[0];
  if (type === "array") return Array.from({ length: minItems }, () => createSmallestAnswer(items));
  if (type === "object") return Object.fromEntries(required.map(key => [key, createSmallestAnswer(properties[key])]));
  if (type === "boolean") return false;
  return type === "string" ? "canned" : 0;
}

const NAME_FINDING = Object.freeze({ check: "S2", evidence: [{ file: TOTALS_FILE, lines: [1] }], summary: "The name calculate does not say that the total holds the discount of a gold customer.", confidence: "high", inChange: true });
const LEVEL_FINDING = Object.freeze({ check: "S5", evidence: [{ file: TOTALS_FILE, lines: [6] }], summary: "The discount rate stands among the steps of the total.", confidence: "high", inChange: true });
const THE_FACT = "Line 6 names the kind gold, so the reader sees the rule";

const readTheNamedFile = prompt => fs.readFileSync(prompt.split("\n")[0].trim(), "utf8");

const answerTheScreen = prompt => ({
  answers: JSON.parse(readTheNamedFile(prompt)).abstractions.map(({ abstractionId }) => ({
    abstractionId, repeatsWork: true, callsOutsideProcess: false, createsReusableResource: false, changesStateBeyondTheCall: false, encodesCaseAsPrimitiveOrFallback: true, signalsFailureAsValueOrError: false, recoversFromFailureInPlace: false, namesMechanism: false, decidesBusinessRule: true,
  })),
});

const answerTheRefuter = prompt => (readTheNamedFile(prompt).includes(LEVEL_FINDING.summary)
  ? { answer: "refuted", line: TOTALS_LINES[5].trim(), rule: "", reason: "The line names the case it decides." }
  : { answer: "not refuted", line: TOTALS_LINES[0], rule: "", reason: "The line shows what the claim says." });

const answerTheVerifier = (prompt, options) => {
  const verdict = createSmallestAnswer(options.schema.properties.verdicts.items);
  const numbers = [.../^Verdicts needed: (.+)$/m.exec(prompt)[1].matchAll(/\d+/g)].map(([number]) => Number(number));
  return { verdicts: numbers.map(number => ({ ...verdict, possibleFinding: number, decision: "reject", fact: THE_FACT })) };
};

function answerTheReview(prompt, options) {
  const role = getRole(options.agentType);
  if (role === "screen-presence") return answerTheScreen(prompt);
  if (role === "refuter") return answerTheRefuter(prompt);
  if (role === "verifier") return answerTheVerifier(prompt, options);
  const answer = createSmallestAnswer(options.schema);
  return role === "judge-simplicity-method" ? { ...answer, findings: [NAME_FINDING, LEVEL_FINDING] } : answer;
}

const SETTLED_BY_NOTHING = (prompt, options) => (getRole(options.agentType) === "judge-simplicity-method" ? createSmallestAnswer(options.schema) : answerTheReview(prompt, options));

const WITH_1_SILENT_JUDGE = (prompt, options) => (getRole(options.agentType) === "judge-simplicity-variable" ? null : answerTheReview(prompt, options));

function writeReturn(runFolder, stage, returned) {
  const returnFile = path.join(runFolder, "returns", `${stage}.json`);
  fs.mkdirSync(path.dirname(returnFile), { recursive: true });
  fs.writeFileSync(returnFile, JSON.stringify(returned));
  return returnFile;
}

async function review(name, answerTheCall, files = [TOTALS_FILE]) {
  const runFolder = path.join(scratch, name);
  const extracted = runTheReview("extract", "--run", runFolder, "--repo", repository, "--files", ...files);
  const planned = runTheReview("plan", "--run", runFolder);
  const unapproved = runTheReview("next", "--run", runFolder);
  const stages = [];
  let opened = runTheReview("next", "--run", runFolder, "--approved");
  while (opened.result?.done === false && stages.length < MAXIMUM_STAGE_COUNT) {
    const { returned, agentCalls } = await runFakeWorkflow(ASK_WORKFLOW_FILE, opened.result.workflowArgs, { agentTypes, answerTheCall });
    stages.push({ stage: opened.result.stage, agentCalls });
    opened = runTheReview("next", "--run", runFolder, "--return", writeReturn(runFolder, stages.length, returned));
  }
  const results = runTheReview("results", "--run", runFolder);
  const readRunFile = file => (fs.existsSync(path.join(runFolder, file)) ? fs.readFileSync(path.join(runFolder, file), "utf8") : "");
  return { runFolder, extracted, planned, unapproved, stages, last: opened, results, report: readRunFile("review.md"), evidence: readRunFile("review-evidence.md"), sarif: readRunFile("review.sarif") };
}

const listCalls = run => run.stages.flatMap(({ stage, agentCalls }) => agentCalls.map(call => ({ stage, role: getRole(call.options.agentType), ...call })));
const listStagesOf = (run, role) => listCalls(run).filter(call => call.role === role).map(call => call.stage);
const listRolesInOrder = run => [...new Set(listCalls(run).map(call => call.role))];
const readLastLine = run => run.results.printed.trim().split("\n").at(-1).slice(0, 200);

const run = await review("run", answerTheReview);
check("extract and plan print the cost line of the review and start nothing, and next opens no stage before the yes of the user",
  run.extracted.exitCode === 0 && run.planned.exitCode === 0 && /cost plan: judge calls \d+ up to .* above the threshold of [^:]+: no/.test(run.planned.result.costPlan)
  && run.planned.result.approved === false && run.unapproved.exitCode === 1 && run.unapproved.printed.includes("has not approved"),
  run.planned.result?.costPlan?.slice(0, 120));

const INSTRUCTION_WORDS = /\bRead (it|with|the)\b|\byou\b|\bmust\b|\bpage by page\b|\bbecause\b|\bopen it\b/i;
const removeQuotedCode = text => text.replace(/```[\s\S]*?```/g, "");

const calls = listCalls(run);
const callsToAJudgeOrAScreen = calls.filter(({ role }) => /^(judge|screen)-/.test(role));
const callsAstray = calls.filter(({ role, options }) => {
  const { model, effort } = agentsOfTheReview.find(agent => agent.role === role) ?? {};
  return options.model !== model || options.effort !== effort || !agentTypes.has(options.agentType);
});
check("the ask workflow asks each stage until next gives none, and every call names a listed agent of the code review with the model and the effort of that agent",
  run.last.result?.done === true && calls.length > 0 && callsAstray.length === 0 && calls.every(({ options }) => options.agentType.startsWith(AGENT_PREFIX)),
  listRolesInOrder(run).join(", "));

check("the first line of every message names a file of the run folder, and what a judge or a screen reads gives no instruction, outside the code it quotes",
  calls.every(({ prompt }) => fs.existsSync(prompt.split("\n")[0].trim()) && prompt.startsWith(run.runFolder.replace(/\\/g, "/"))) && callsToAJudgeOrAScreen.every(({ prompt }) => !INSTRUCTION_WORDS.test(removeQuotedCode(`${prompt}\n${readTheNamedFile(prompt)}`))),
  calls[0]?.prompt.split("\n")[0]);

const [stageOfTheScreen] = listStagesOf(run, "screen-presence");
check("a judge with a check that the screen gates waits for the answer of the screen, and every other judge starts beside the screen",
  stageOfTheScreen === 1 && listStagesOf(run, "judge-correctness-prevention").every(stage => stage === 2) && listStagesOf(run, "judge-correctness-prevention").length > 0
  && listStagesOf(run, "judge-simplicity-variable").every(stage => stage === 1) && listStagesOf(run, "judge-simplicity-class").every(stage => stage === 1),
  run.stages.map(({ stage, agentCalls }) => `${stage}: ${agentCalls.length}`).join(", "));

check("each possible finding gets 1 refuter call, and only the refuted one gets the verifier",
  listStagesOf(run, "refuter").length === 2 && listStagesOf(run, "verifier").length === 1
  && calls.find(({ role }) => role === "verifier").prompt.includes("Verdicts needed: "),
  `${listStagesOf(run, "refuter").length} refuter, ${listStagesOf(run, "verifier").length} verifier`);

check("results writes the report, the evidence and the SARIF file, the finding that nothing refuted stands in the report, and the rejected one stands with its fact in the evidence alone",
  run.results.exitCode === 0 && run.report.includes(NAME_FINDING.summary) && !run.report.includes(LEVEL_FINDING.summary)
  && run.evidence.includes(THE_FACT)
  && JSON.parse(run.sarif).runs[0].results.some(({ message }) => message.text.includes(NAME_FINDING.summary)),
  readLastLine(run));

const { stdout: sarifOutput, stderr: sarifError } = spawnSync(process.execPath, [SARIF_CHECK, path.join(run.runFolder, "review.sarif")], { encoding: "utf8" });
check("the SARIF file is valid against the official SARIF 2.1.0 schema", /^PASS/m.test(sarifOutput), sarifOutput.split("\n").find(line => line.startsWith("PASS")) || sarifError.split("\n").find(line => line.startsWith("Error")));

const clean = await review("clean", SETTLED_BY_NOTHING);
check("a review with no finding asks no refuter and no verifier, and still writes its report",
  clean.last.result?.done === true && listStagesOf(clean, "refuter").length + listStagesOf(clean, "verifier").length === 0 && clean.results.exitCode === 0 && clean.report.length > 0,
  readLastLine(clean));

const silent = await review("silent", WITH_1_SILENT_JUDGE);
const countAsks = (reviewed, role) => listStagesOf(reviewed, role).length;
check("a judge that gives no answer is asked again, its checks are named as not finished, and the findings of the other judges still print",
  silent.last.result?.done === true && countAsks(silent, "judge-simplicity-variable") > countAsks(run, "judge-simplicity-variable")
  && silent.results.exitCode === 0 && silent.report.includes(NAME_FINDING.summary) && /not finished|did not finish|failed/.test(silent.report),
  silent.report.split("\n").find(line => /not finished|did not finish|failed/.test(line)));

const COUNTS_OF_THE_CHECKS = /(\d+) check\(s\), (\d+) finished with a finding, (\d+) finished with no finding \((\d+) by a judge, (\d+) by the screen\), (\d+) failed/;
const readCountsOfTheChecks = reviewed => COUNTS_OF_THE_CHECKS.exec(reviewed.report)?.slice(1).map(Number) ?? [];
const countPlannedChecks = ({ runFolder }) => JSON.parse(fs.readFileSync(path.join(runFolder, "run-facts.json"), "utf8")).judgeCalls.flatMap(({ checkIds }) => checkIds).length;
const reviewed = [run, clean, silent];
check("the states of the checks in every report add up to the checks that the plan holds",
  reviewed.every(each => {
    const [planned, withAFinding, withNoFinding, byAJudge, byTheScreen, failed] = readCountsOfTheChecks(each);
    return planned === countPlannedChecks(each) && withAFinding + withNoFinding + failed === planned && byAJudge + byTheScreen === withNoFinding;
  }) && readCountsOfTheChecks(silent).at(-1) > 0,
  reviewed.map(each => readCountsOfTheChecks(each).join("/")).join(" · "));

const TOTALS_TEST_FILE = "shop/test/orders/orderTotals.test.js";
fs.mkdirSync(path.join(repository, path.dirname(TOTALS_TEST_FILE)), { recursive: true });
fs.writeFileSync(path.join(repository, "shop/package.json"), '{ "name": "shop", "devDependencies": { "vitest": "1.0.0" } }\n');
fs.writeFileSync(path.join(repository, TOTALS_TEST_FILE), [
  "import { expect, it } from \"vitest\";", "import { calculate } from \"../../src/orders/orderTotals.js\";", "",
  "it(\"takes a tenth off the total of a gold customer\", () => {",
  "  expect(calculate({ customer: { kind: \"gold\" }, lines: [{ price: 10, count: 2 }] })).toBe(18);", "});", "",
].join("\n"));
const tested = await review("tested", answerTheReview, [TOTALS_FILE, TOTALS_TEST_FILE]);
const ROLES_WHOSE_FILE_HOLDS_RULES = ["refuter", "verifier", "answer-finder"];
const filesWithRules = new Set(listCalls(tested).filter(({ role }) => ROLES_WHOSE_FILE_HOLDS_RULES.includes(role)).map(({ prompt }) => path.basename(prompt.split("\n")[0].trim())));
const filesOfTheJudges = fs.readdirSync(path.join(tested.runFolder, "given-files")).filter(name => !filesWithRules.has(name));
const instructedLines = filesOfTheJudges.flatMap(name => removeQuotedCode(fs.readFileSync(path.join(tested.runFolder, "given-files", name), "utf8")).split("\n")).filter(line => INSTRUCTION_WORDS.test(line));
check("no file that a judge or a screen reads holds an instruction, outside the code it quotes, the files of the test method and of the test plan among them",
  instructedLines.length === 0 && ["judge-correctness-test-plan", "judge-correctness-simplicity-test-method"].every(role => listRolesInOrder(tested).includes(role)),
  instructedLines.slice(0, 3).join(" | ") || `${filesOfTheJudges.length} file(s) read`);

const MAXIMUM_CHARACTERS_OF_A_MESSAGE = 20_000;
const lengthsOfTheMessages = [...reviewed, tested].flatMap(listCalls).map(({ prompt }) => prompt.length);
check("no message to an agent is longer than 20,000 characters, because what an agent reads stands in a file that the message names",
  Math.max(...lengthsOfTheMessages) <= MAXIMUM_CHARACTERS_OF_A_MESSAGE, `the longest of ${lengthsOfTheMessages.length} message(s) holds ${Math.max(...lengthsOfTheMessages)}`);

const again = runTheReview("next", "--run", run.runFolder);
const resultsAgain = runTheReview("results", "--run", run.runFolder);
check("next and results on a finished run ask nothing again and write the same report",
  again.result?.done === true && resultsAgain.exitCode === 0 && fs.readFileSync(path.join(run.runFolder, "review.md"), "utf8") === run.report,
  again.printed.trim().split("\n")[0]);

const documentFile = path.join(scratch, "documents", "orders.md");
fs.mkdirSync(path.dirname(documentFile));
fs.writeFileSync(documentFile, "# Order service\n\nThe order service takes an order from the cart to the parcel.\n");
const documentRun = path.join(scratch, "document");
runTheReview("extract", "--by-judges", "--run", documentRun, "--document", documentFile);
runTheReview("plan", "--run", documentRun);
const documentStage = runTheReview("next", "--run", documentRun, "--approved");
const documentAsked = await runFakeWorkflow(ASK_WORKFLOW_FILE, documentStage.result.workflowArgs, { agentTypes, answerTheCall: answerTheReview });
const documentRoles = documentAsked.agentCalls.map(({ options }) => getRole(options.agentType));
check("the title of a document is judged on request by the 2 class judges, and the prevention judge waits for the screen or starts beside it",
  ["judge-simplicity-class", "judge-simplicity-class-inner-abstractions"].every(role => documentRoles.includes(role)) && (documentRoles.includes("judge-correctness-prevention") || documentRoles.includes("screen-presence")),
  documentRoles.join(", "));
