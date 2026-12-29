import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CHECKOUT_FOLDER_ID, createAnswerOfTheCheckout, createCheckoutFolder } from "./resultsFixture.mjs";
import { writeArmOfTheShippedAgents } from "./planFixture.mjs";
import { createGroupOfTheLast2Of4 } from "./unnamedPartFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

const repositoryRoot = path.resolve(here, "../../../../..");

const CLI_FOLDER = path.join(repositoryRoot, "plugins/laminar/skills/review/scripts/cli");

const { parseCommandOptions, COMMAND_NAMES } = await import(path.join(CLI_FOLDER, "commands/CommandOptions.mjs"));
const { chooseRunFolderOfTheFirstCommand, readRunFolderOfALaterCommand, stopOnARunFolderInsideTheGitWorkingTree, RUN_FOLDER_PREFIX } = await import(path.join(CLI_FOLDER, "RunFolders.mjs"));
const { findGitWorkingTree } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "files/GitWorkingTree.mjs"));
const { formatResultLine, readResultLine, createResult, RESULT_LINE_PREFIX } = await import(path.join(CLI_FOLDER, "ResultLine.mjs"));
const { runReviewCommandLine } = await import(path.join(CLI_FOLDER, "commands/ReviewCommandLine.mjs"));
const { CHECKS_BY_FAILURE } = await import(path.join(CLI_FOLDER, "../../analyse-abstractions/ChecksByFailure.mjs"));
const { UsageStop } = await import(path.join(CLI_FOLDER, "UsageStop.mjs"));
const { writeRequestTextAsSource } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/RequestText.mjs"));


const createScratchFolder = () => createTemporaryFolder("plain-interface-test-");

const createScratchGitWorkingTree = () => {
  const workingTree = createScratchFolder();
  fs.mkdirSync(path.join(workingTree, ".git"));
  return workingTree;
};

const ORDER_TEXT = "# Order service\n\nThe order service books orders and sends each booking to the delivery service.\n";

const runTheCommandLine = async (argv, workingFolder, standardInputText = "") => {
  const lines = [];
  const errorLines = [];
  const exitCode = await runReviewCommandLine(argv, workingFolder, () => standardInputText, line => lines.push(line), line => errorLines.push(line));
  return { exitCode, lines, errorLines };
};

test("should read the markdown source when extract gets a document", () => {
  const options = parseCommandOptions("extract", ["--by-failure", "--document", "docs/design.md", "--run", "out"]);
  assert.deepEqual(options, { isAskedByFailure: true, document: "docs/design.md", run: "out" });
});

test("should read the text form when extract gets text and title", () => {
  assert.deepEqual(parseCommandOptions("extract", ["--by-failure", "--text", "-", "--title", "Order service"]), { isAskedByFailure: true, text: "-", title: "Order service" });
});

test("should refuse an option when its name is only a name that every object of the language holds", () => {
  for (const name of ["toString", "constructor"]) {
    assert.throws(() => parseCommandOptions("extract", [name, "x", "--document", "shop.md"]), error => error instanceof UsageStop && error.message.includes(`extract takes no option ${name}`));
  }
});

test("should refuse when extract gets two sources or a text that is not standard input", () => {
  assert.throws(() => parseCommandOptions("extract", ["--by-failure", "--document", "a.md", "--text", "-"]), UsageStop);
  assert.throws(() => parseCommandOptions("extract", ["--by-failure", "--document", "a.md", "--files", "src"]), UsageStop);
  assert.throws(() => parseCommandOptions("extract", ["--by-failure", "--text", "notes.md"]), UsageStop);
});

test("should refuse when the title goes with a document", () => {
  assert.throws(() => parseCommandOptions("extract", ["--by-failure", "--document", "a.md", "--title", "Order"]), UsageStop);
});

test("should list exactly the four commands and refuse any other when a command is run", async () => {
  assert.deepEqual([...COMMAND_NAMES], ["extract", "plan", "next", "results"]);
  for (const unknown of ["prepare", "merge", "render", "outline", "abstractions"]) {
    const { exitCode, errorLines } = await runTheCommandLine([unknown, "--run", "r"], createScratchFolder());
    assert.equal(exitCode, 2, unknown);
    assert.ok(errorLines.join("\n").includes(`unknown command ${unknown}`), unknown);
  }
});

test("should take the abstractions file as a source", () => {
  assert.deepEqual(parseCommandOptions("extract", ["--by-failure", "--abstractions", "shop.abstractions.json"]), { isAskedByFailure: true, abstractions: "shop.abstractions.json" });
  assert.throws(() => parseCommandOptions("extract", ["--by-failure", "--items", "items.json"]), UsageStop);
});

test("should refuse when extract by failure gets neither a source nor a run", () => {
  assert.throws(() => parseCommandOptions("extract", ["--by-failure"]), error => error instanceof UsageStop && error.message.includes("no source was given"));
  assert.deepEqual(parseCommandOptions("extract", ["--by-failure", "--run", "runs/1"]), { isAskedByFailure: true, run: "runs/1" });
});

test("should need a run on every later command", () => {
  for (const command of ["plan", "next", "results"]) {
    assert.throws(() => parseCommandOptions(command, []), error => error instanceof UsageStop && error.message.includes("--run"), command);
  }
});

test("should take the return of the text stage only with a run when extract is parsed", () => {
  assert.deepEqual(parseCommandOptions("extract", ["--by-failure", "--run", "r", "--return", "task.output"]), { isAskedByFailure: true, run: "r", returnFile: "task.output" });
  assert.throws(() => parseCommandOptions("extract", ["--by-failure", "--return", "task.output"]), UsageStop);
  assert.throws(() => parseCommandOptions("extract", ["--by-failure", "--abstractions", "a.json", "--return", "task.output"]), UsageStop);
});

test("should take the approval or a return and never both when next is parsed", () => {
  assert.deepEqual(parseCommandOptions("next", ["--approved", "--run", "r"]), { approved: true, run: "r" });
  assert.deepEqual(parseCommandOptions("next", ["--run", "r", "--return", "task.output"]), { run: "r", returnFile: "task.output" });
  assert.deepEqual(parseCommandOptions("next", ["--run", "r"]), { run: "r" });
  assert.throws(() => parseCommandOptions("next", ["--run", "r", "--approved", "--return", "task.output"]), UsageStop);
});

test("should read the check and the step when plan gets only", () => {
  const options = parseCommandOptions("plan", ["--run", "r", "--only", "PF/misleadingName/whatEachStatementDoes", "--answers", "frozen.json", "--checks-folder", "setup"]);
  assert.deepEqual(options, { run: "r", only: { checkId: "PF/misleadingName", stepName: "whatEachStatementDoes" }, answersFile: "frozen.json", checksFolder: "setup" });
});

test("should refuse when only is out of form or goes with checks or answers stand alone", () => {
  assert.throws(() => parseCommandOptions("plan", ["--run", "r", "--only", "PF/misleadingName"]), UsageStop);
  assert.throws(() => parseCommandOptions("plan", ["--run", "r", "--only", "PF/misleadingName/whatEachStatementDoes", "--checks", "PF"]), UsageStop);
  assert.throws(() => parseCommandOptions("plan", ["--run", "r", "--answers", "frozen.json"]), UsageStop);
});

test("should split the list options of plan and take the decided file of results", () => {
  const plan = parseCommandOptions("plan", ["--run", "r", "--checks", "PF/misleadingName, IM/decisionInSeveralPlaces", "--under", "document:/a,document:/b"]);
  assert.deepEqual(plan, { run: "r", checks: ["PF/misleadingName", "IM/decisionInSeveralPlaces"], under: ["document:/a", "document:/b"] });
  assert.equal(parseCommandOptions("results", ["--run", "r", "--decided", "decided.json"]).decided, "decided.json");
});

test("should refuse an unknown option and a missing value", () => {
  assert.throws(() => parseCommandOptions("results", ["--run", "r", "--shape", "model.json"]), UsageStop);
  assert.throws(() => parseCommandOptions("results", ["--run"]), UsageStop);
  assert.throws(() => parseCommandOptions("results", ["--run", "--other"]), UsageStop);
  assert.throws(() => parseCommandOptions("results", ["--run", "a", "--run", "b"]), UsageStop);
});

test("should make a new folder under the temporary folder when run is left out", () => {
  const temporaryFolder = createScratchFolder();
  const sourceFolder = createScratchFolder();
  const runFolder = chooseRunFolderOfTheFirstCommand(undefined, { sourceFolder }, temporaryFolder);
  assert.ok(path.isAbsolute(runFolder));
  assert.equal(path.dirname(runFolder), fs.realpathSync(temporaryFolder));
  assert.ok(path.basename(runFolder).startsWith(RUN_FOLDER_PREFIX));
  assert.ok(fs.statSync(runFolder).isDirectory());
});

test("should use the given run folder when it lies outside the git working tree", () => {
  const sourceFolder = createScratchGitWorkingTree();
  const runFolder = path.join(createScratchFolder(), "run");
  assert.equal(chooseRunFolderOfTheFirstCommand(runFolder, { sourceFolder }), runFolder);
  assert.ok(fs.statSync(runFolder).isDirectory());
});

test("should refuse a run folder inside the git working tree of the source", () => {
  const workingTree = createScratchGitWorkingTree();
  const sourceFolder = path.join(workingTree, "docs");
  fs.mkdirSync(sourceFolder);
  const runFolder = path.join(workingTree, "runs", "1");
  assert.throws(() => chooseRunFolderOfTheFirstCommand(runFolder, { sourceFolder }), error => error instanceof UsageStop && error.message.includes(workingTree));
  assert.equal(fs.existsSync(runFolder), false);
  assert.throws(() => stopOnARunFolderInsideTheGitWorkingTree(workingTree, sourceFolder), UsageStop);
});

test("should find the git working tree above a subfolder", () => {
  const workingTree = createScratchGitWorkingTree();
  const subfolder = path.join(workingTree, "a", "b");
  fs.mkdirSync(subfolder, { recursive: true });
  assert.equal(findGitWorkingTree(subfolder), workingTree);
  assert.equal(findGitWorkingTree(createScratchFolder()), undefined);
});

test("should refuse a later command when the run folder does not exist", () => {
  const missingFolder = path.join(createScratchFolder(), "missing");
  assert.throws(() => readRunFolderOfALaterCommand(missingFolder), UsageStop);
  const existingFolder = createScratchFolder();
  assert.equal(readRunFolderOfALaterCommand(existingFolder), existingFolder);
});

test("should end the line with the word result and one json object", () => {
  const result = createResult("extract", "run-folder", ["outline.json", "found.md"], { workflow: "abstraction-review-ask" });
  const line = formatResultLine(result);
  assert.ok(line.startsWith(RESULT_LINE_PREFIX));
  assert.equal(line.includes("\n"), false);
  assert.deepEqual(readResultLine(`run folder: run-folder\n${line}\n`), result);
  assert.deepEqual(Object.keys(result).slice(0, 3), ["step", "runFolder", "files"]);
});

test("should refuse output that holds none or two result lines", () => {
  const line = formatResultLine(createResult("results", "run-folder", []));
  assert.throws(() => readResultLine("no result here\n"));
  assert.throws(() => readResultLine(`${line}\n${line}\n`));
});

test("should write the title as line one of the request source", () => {
  const runFolder = createScratchFolder();
  const sourcePath = writeRequestTextAsSource(runFolder, "The order service books orders.", "Order  service\nname");
  assert.equal(sourcePath, path.join(runFolder, "source", "request.md"));
  assert.equal(fs.readFileSync(sourcePath, "utf8"), "# Order service name\n\nThe order service books orders.\n");
});

test("should write the text alone when no title is given", () => {
  const runFolder = createScratchFolder();
  const sourcePath = writeRequestTextAsSource(runFolder, "A pasted paragraph.\r\nA second line.", undefined);
  assert.equal(fs.readFileSync(sourcePath, "utf8"), "A pasted paragraph.\nA second line.\n");
});

test("should write the outline of the text and end with one result line when the text comes on standard input", async () => {
  const workingFolder = createScratchFolder();
  const runFolder = path.join(createScratchFolder(), "run");
  const { exitCode, lines } = await runTheCommandLine(["extract", "--by-failure", "--text", "-", "--run", runFolder], workingFolder, ORDER_TEXT);
  assert.equal(exitCode, 0);
  assert.ok(lines.includes(`run folder: ${runFolder}`));
  const result = readResultLine(lines.join("\n"));
  assert.equal(result.step, "extract");
  assert.equal(result.runFolder, runFolder);
  assert.ok(result.files.includes("source/request.md"));
  assert.ok(result.files.includes("outline.json"));
  assert.equal(result.workflow, "abstraction-review-ask");
  assert.deepEqual(result.workflowArgs, { stageFiles: [path.join(runFolder, "stages/text-1.1.workflow.js")] });
  assert.equal(result.calls, 6);
  assert.ok(result.dollars > 0);
  assert.equal(JSON.parse(fs.readFileSync(path.join(runFolder, "outline.json"), "utf8")).source, "request.md");
  for (const file of result.files) assert.ok(fs.existsSync(path.join(runFolder, file)), file);
});

test("should print the run folder of the temporary folder when the first command gets no run", async context => {
  const workingFolder = createScratchFolder();
  const { exitCode, lines } = await runTheCommandLine(["extract", "--by-failure", "--text", "-", "--title", "Order service"], workingFolder, "The order service books orders.\n");
  assert.equal(exitCode, 0);
  const runFolderLine = lines.find(line => line.startsWith("run folder: "));
  const runFolder = runFolderLine.slice("run folder: ".length);
  context.after(() => fs.rmSync(runFolder, { recursive: true, force: true }));
  assert.ok(path.isAbsolute(runFolder));
  assert.ok(path.basename(runFolder).startsWith(RUN_FOLDER_PREFIX));
  assert.equal(fs.readFileSync(path.join(runFolder, "source", "request.md"), "utf8").split("\n")[0], "# Order service");
  assert.equal(readResultLine(lines.join("\n")).runFolder, runFolder);
});

test("should outline the text of the request when the run folder lies inside a git working tree that does not hold the source", async () => {
  // given
  const runFolder = path.join(createScratchGitWorkingTree(), "runs", "1");

  // when
  const { exitCode, errorLines } = await runTheCommandLine(["extract", "--by-failure", "--text", "-", "--run", runFolder], createScratchFolder(), ORDER_TEXT);

  // then
  assert.equal(exitCode, 0, errorLines.join("\n"));
  assert.ok(fs.existsSync(path.join(runFolder, "outline.json")));
});

test("should exit with one and name the source forms when the text is empty", async () => {
  const { exitCode, lines, errorLines } = await runTheCommandLine(["extract", "--by-failure", "--text", "-"], createScratchFolder(), "  \n");
  assert.equal(exitCode, 1);
  assert.deepEqual(lines, []);
  assert.ok(errorLines.join("\n").includes("extract --by-failure --abstractions"));
});

test("should exit with two on a usage error and write no result line", async () => {
  const { exitCode, lines, errorLines } = await runTheCommandLine(["extract", "--by-failure"], createScratchFolder());
  assert.equal(exitCode, 2);
  assert.deepEqual(lines, []);
  assert.ok(errorLines.join("\n").includes("usage: runReview.mjs"));
});

test("should exit with two when the run folder lies inside the git working tree of the source", async () => {
  const workingTree = createScratchGitWorkingTree();
  const sourcePath = path.join(workingTree, "design.md");
  fs.writeFileSync(sourcePath, ORDER_TEXT);
  const runFolder = path.join(workingTree, "runs", "1");
  const { exitCode, lines } = await runTheCommandLine(["extract", "--by-failure", "--document", sourcePath, "--run", runFolder], workingTree);
  assert.equal(exitCode, 2);
  assert.deepEqual(lines, []);
  assert.equal(fs.existsSync(runFolder), false);
});

test("should exit with one when a later command meets a stop", async () => {
  const runFolder = createScratchFolder();
  const { exitCode, lines, errorLines } = await runTheCommandLine(["plan", "--run", runFolder], createScratchFolder());
  assert.equal(exitCode, 1);
  assert.deepEqual(lines, []);
  assert.ok(errorLines[0].startsWith("plan: "));
});

test("should exit with two when a later command gets a run folder that does not exist", async () => {
  const { exitCode } = await runTheCommandLine(["results", "--run", path.join(createScratchFolder(), "missing")], createScratchFolder());
  assert.equal(exitCode, 2);
});

const loadCalls = stageFiles => stageFiles.flatMap(stageFile => new Function(fs.readFileSync(stageFile, "utf8").replace("export const meta", "const meta"))());

const writeJsonInANewFolder = (fileName, value) => {
  const filePath = path.join(createScratchFolder(), fileName);
  fs.writeFileSync(filePath, JSON.stringify(value));
  return filePath;
};

const readRunPlan = runFolder => JSON.parse(fs.readFileSync(path.join(runFolder, "plan.json"), "utf8"));

const runACommandThatEnds = async (argv, workingFolder = createScratchFolder(), standardInputText = "") => {
  const { exitCode, lines, errorLines } = await runTheCommandLine(argv, workingFolder, standardInputText);
  assert.equal(exitCode, 0, errorLines.join("\n"));
  return readResultLine(lines.join("\n"));
};

const createRunOfTheCheckoutFolder = async () => {
  const { abstractionsFile, documentLines } = createCheckoutFolder();
  const sourceFolder = createScratchFolder();
  fs.writeFileSync(path.join(sourceFolder, "document.md"), documentLines.join("\n"));
  const sources = [{ path: "document.md", lineCount: documentLines.length }];
  const abstractionsPath = writeJsonInANewFolder("abstractions.json", { ...abstractionsFile, sources });
  const runFolder = path.join(createScratchFolder(), "run");
  await runACommandThatEnds(["extract", "--by-failure", "--abstractions", abstractionsPath, "--run", runFolder], sourceFolder);
  return { runFolder, sourcePath: path.join(sourceFolder, "document.md") };
};

const createApprovedRunOfTheCheckoutFolder = async () => {
  const run = await createRunOfTheCheckoutFolder();
  await runACommandThatEnds(["plan", "--run", run.runFolder]);
  const stage = await runACommandThatEnds(["next", "--run", run.runFolder, "--approved"]);
  return { ...run, stage };
};

const writeReturnOfTheStage = (stage, createAnswer) => {
  const answers = loadCalls(stage.workflowArgs.stageFiles).map(call => ({ callHash: call.callHash, answer: createAnswer(call) })).filter(({ answer }) => answer !== undefined);
  return writeJsonInANewFolder("task.output", { summary: "done", result: { answers } });
};

const passTheReturn = (runFolder, returnFile) => runACommandThatEnds(["next", "--run", runFolder, "--return", returnFile]);

const answerTheStage = (runFolder, stage, createAnswer = createAnswerOfTheCheckout) => passTheReturn(runFolder, writeReturnOfTheStage(stage, createAnswer));

const createFrozenPrediction = overrides => ({ check: "PF/misleadingName", abstraction: CHECKOUT_FOLDER_ID, step: "whatTheNamePredicts", answer: { prediction: "Holds the classes of a checkout." }, ...overrides });

const planTheQuestionOnTheStatementsAlone = async (runFolder, frozenAnswers) =>
  runTheCommandLine(["plan", "--run", runFolder, "--only", "PF/misleadingName/whatEachStatementDoes", "--answers", writeJsonInANewFolder("frozen.json", frozenAnswers)], createScratchFolder());

const NO_NAMES = Object.freeze({ names: [] });

test("should open the second text stage when the return answers the first", async () => {
  // given
  const runFolder = path.join(createScratchFolder(), "run");
  const outline = await runACommandThatEnds(["extract", "--by-failure", "--text", "-", "--run", runFolder], createScratchFolder(), ORDER_TEXT);
  const returnFile = writeReturnOfTheStage(outline, () => NO_NAMES);

  // when
  const result = await runACommandThatEnds(["extract", "--by-failure", "--run", runFolder, "--return", returnFile]);

  // then
  assert.equal(outline.stage, 1);
  assert.equal(result.stage, 2);
  assert.deepEqual(result.answers, { saved: 1, refused: 0 });
  assert.equal(fs.existsSync(path.join(runFolder, "abstractions.json")), false);
});

test("should build the abstractions and the found file when each text call was asked 2 times with no answer", async () => {
  // given
  const runFolder = path.join(createScratchFolder(), "run");
  let result = await runACommandThatEnds(["extract", "--by-failure", "--text", "-", "--run", runFolder], createScratchFolder(), ORDER_TEXT);

  // when
  for (let ask = 0; ask < 4 && result.workflowArgs !== undefined; ask += 1) {
    const returnFile = writeReturnOfTheStage(result, () => undefined);
    result = await runACommandThatEnds(["extract", "--by-failure", "--run", runFolder, "--return", returnFile]);
  }

  // then
  assert.equal(result.workflowArgs, undefined);
  for (const file of ["abstractions.json", "coverage.json", "coverage.md", "found.md", "sources.json"]) assert.ok(result.files.includes(file), file);
});

test("should count the calls of every stage and start nothing when plan runs", async () => {
  // given
  const { runFolder } = await createRunOfTheCheckoutFolder();

  // when
  const result = await runACommandThatEnds(["plan", "--run", runFolder]);

  // then
  assert.equal(result.calls, 10);
  assert.deepEqual(result.stageCosts.map(cost => [cost.stage, cost.calls]), [[1, 7], [2, 1], [3, 2]]);
  assert.equal(result.approved, false);
  assert.equal(fs.existsSync(path.join(runFolder, "stages")), false);
});

test("should stop when plan names a check that the folder does not hold", async () => {
  const { runFolder } = await createRunOfTheCheckoutFolder();
  const { exitCode, errorLines } = await runTheCommandLine(["plan", "--run", runFolder, "--checks", "PF/misleadingName,PF9"], createScratchFolder());
  assert.equal(exitCode, 1);
  assert.ok(errorLines[0].includes("holds no check PF9"));
});

test("should stop when next runs before the user approved the plan", async () => {
  // given
  const { runFolder } = await createRunOfTheCheckoutFolder();
  await runACommandThatEnds(["plan", "--run", runFolder]);

  // when
  const { exitCode, errorLines } = await runTheCommandLine(["next", "--run", runFolder], createScratchFolder());

  // then
  assert.equal(exitCode, 1);
  assert.ok(errorLines[0].includes("has not approved this plan"));
});

test("should run from the approval to the report when every stage is answered", async () => {
  // given
  const { runFolder, stage: firstStage } = await createApprovedRunOfTheCheckoutFolder();

  // when
  const secondStage = await answerTheStage(runFolder, firstStage);
  const end = await answerTheStage(runFolder, secondStage);
  const results = await runACommandThatEnds(["results", "--run", runFolder]);

  // then
  assert.deepEqual([firstStage.stage, secondStage.stage, secondStage.calls, end.done], [1, 2, 1, true]);
  assert.deepEqual(secondStage.answers, { saved: 7, refused: 0, withNoAnswer: 0 });
  assert.equal(results.findings, 1);
  assert.equal(results.considerations, 0);
  assert.equal(results.notJudged, 0);
  assert.ok(fs.readFileSync(path.join(runFolder, "report.md"), "utf8").includes("- **storage** has no name here. Its details: CartRepository, VoucherRepository"));
});

test("should name the open stage again when next gets no return", async () => {
  // given
  const { runFolder, stage } = await createApprovedRunOfTheCheckoutFolder();

  // when
  const openStage = await runACommandThatEnds(["next", "--run", runFolder]);

  // then
  assert.deepEqual([openStage.stage, openStage.calls, openStage.workflowArgs], [1, 7, stage.workflowArgs]);
});

test("should offer a missing and a refused call once more when the return holds no good answer", async () => {
  // given
  const { runFolder, stage } = await createApprovedRunOfTheCheckoutFolder();
  const answerOutOfForm = call => (call.label.startsWith("UP1") ? { choice: "roles" } : undefined);

  // when
  const secondAsk = await answerTheStage(runFolder, stage, answerOutOfForm);
  const end = await answerTheStage(runFolder, secondAsk, answerOutOfForm);
  const results = await runACommandThatEnds(["results", "--run", runFolder]);

  // then
  assert.deepEqual([secondAsk.stage, secondAsk.calls], [1, 7]);
  assert.deepEqual(secondAsk.answers, { saved: 0, refused: 1, withNoAnswer: 6 });
  assert.equal(end.done, true);
  assert.equal(results.notJudged, 2);
});

test("should stop when the return belongs to an earlier stage", async () => {
  // given
  const { runFolder, stage } = await createApprovedRunOfTheCheckoutFolder();
  const returnFile = writeReturnOfTheStage(stage, createAnswerOfTheCheckout);
  await passTheReturn(runFolder, returnFile);

  // when
  const { exitCode, errorLines } = await runTheCommandLine(["next", "--run", runFolder, "--return", returnFile], createScratchFolder());

  // then
  assert.equal(exitCode, 1);
  assert.ok(errorLines[0].includes("which the open stage does not hold"));
});

test("should keep the approval when the plan has the same calls", async () => {
  const { runFolder } = await createApprovedRunOfTheCheckoutFolder();
  assert.equal((await runACommandThatEnds(["plan", "--run", runFolder])).approved, true);
  assert.equal(readRunPlan(runFolder).openStage.stage, 1);
});

test("should void the approval when the plan has other calls", async () => {
  // given
  const { runFolder } = await createApprovedRunOfTheCheckoutFolder();

  // when
  const plan = await runACommandThatEnds(["plan", "--run", runFolder, "--checks", "PF/misleadingName"]);

  // then
  assert.equal(plan.approved, false);
  assert.equal((await runTheCommandLine(["next", "--run", runFolder], createScratchFolder())).exitCode, 1);
});

const planWithACopyOfTheChecks = async () => {
  const { runFolder } = await createRunOfTheCheckoutFolder();
  const workingFolder = createScratchFolder();
  const skillFolder = createScratchFolder();
  const checksFolder = path.join(skillFolder, "checks");
  // The checks of the code review import the scripts that stand beside their folder.
  fs.symlinkSync(path.join(CLI_FOLDER, ".."), path.join(skillFolder, "scripts"));
  // Run.mjs holds the slots of the code review, and no review by failure asks them.
  fs.cpSync(path.join(CLI_FOLDER, "../../analyse-abstractions"), checksFolder, { recursive: true, filter: source => path.basename(source) !== "Run.mjs" });
  const sessionAgentsFolder = path.join(workingFolder, ".claude", "agents");
  writeArmOfTheShippedAgents(checksFolder, sessionAgentsFolder);
  await runACommandThatEnds(["plan", "--run", runFolder, "--checks-folder", checksFolder, "--checks", CHECKS_BY_FAILURE.checkIds.join(",")], workingFolder);
  return { runFolder, sessionAgentsFolder };
};

test("should take the agents from the path in plan.json when next runs in another folder", async () => {
  // given
  const { runFolder, sessionAgentsFolder } = await planWithACopyOfTheChecks();

  // when
  const stage = await runACommandThatEnds(["next", "--run", runFolder, "--approved"], createScratchFolder());

  // then
  assert.equal(readRunPlan(runFolder).sessionAgentsFolder, sessionAgentsFolder);
  assert.ok(loadCalls(stage.workflowArgs.stageFiles).every(call => call.agentType.startsWith("ab-arm-checks-")));
});

const copyThePluginIntoAnotherFolder = () => {
  const pluginFolder = path.join(CLI_FOLDER, "../../../..");
  const copiedPluginFolder = path.join(createScratchFolder(), "laminar");
  for (const folder of ["agents/abstraction-review", "skills/review"]) {
    fs.cpSync(path.join(pluginFolder, folder), path.join(copiedPluginFolder, folder), { recursive: true });
  }
  return copiedPluginFolder;
};

test("should go on with a plan of the shipped checks when an update moved the plugin to another folder", async () => {
  // given
  const { runFolder } = await createRunOfTheCheckoutFolder();
  await runACommandThatEnds(["plan", "--run", runFolder]);
  const updatedPlugin = await import(path.join(copyThePluginIntoAnotherFolder(), "skills/review/scripts/cli/commands/ReviewCommandLine.mjs"));
  const errorLines = [];

  // when
  const exitCode = await updatedPlugin.runReviewCommandLine(["next", "--run", runFolder, "--approved"], createScratchFolder(), () => "", () => {}, line => errorLines.push(line));

  // then
  assert.equal(exitCode, 0, errorLines.join("\n"));
});

test("should stop when a question changed after the plan", async () => {
  // given
  const { runFolder, sessionAgentsFolder } = await planWithACopyOfTheChecks();
  fs.appendFileSync(path.join(sessionAgentsFolder, "ab-arm-checks-PF1-what-the-name-predicts.md"), "\nAnother sentence.\n");

  // when
  const { exitCode, errorLines } = await runTheCommandLine(["next", "--run", runFolder, "--approved"], createScratchFolder());

  // then
  assert.equal(exitCode, 1);
  assert.ok(errorLines[0].includes("changed after the plan"));
});

test("should stop when the source changed after the abstractions", async () => {
  const { runFolder, sourcePath } = await createRunOfTheCheckoutFolder();
  fs.appendFileSync(sourcePath, "\n- OrderRepository\n");
  const { exitCode, errorLines } = await runTheCommandLine(["plan", "--run", runFolder], createScratchFolder());
  assert.equal(exitCode, 1);
  assert.ok(errorLines[0].includes("changed after the run read it"));
});

test("should ask only the step when plan gets only with frozen answers", async () => {
  // given
  const { runFolder } = await createRunOfTheCheckoutFolder();
  const { exitCode, errorLines } = await planTheQuestionOnTheStatementsAlone(runFolder, [createFrozenPrediction()]);
  assert.equal(exitCode, 0, errorLines.join("\n"));

  // when
  const stage = await runACommandThatEnds(["next", "--run", runFolder, "--approved"]);
  const calls = loadCalls(stage.workflowArgs.stageFiles);
  const end = await answerTheStage(runFolder, stage);

  // then
  assert.deepEqual(calls.map(call => call.label), [`PF2 ${CHECKOUT_FOLDER_ID}`]);
  assert.ok(calls[0].message.includes("Prediction: Holds the classes of a checkout."));
  assert.equal(end.done, true);
});

test("should stop when a frozen answer is out of its form or belongs to no call", async () => {
  const { runFolder } = await createRunOfTheCheckoutFolder();
  const wrongEntries = [
    [createFrozenPrediction({ answer: { choice: "roles", prediction: "Holds classes." } }), "out of the answer form"],
    [createFrozenPrediction({ abstraction: "design:/basket" }), "belongs to no call"],
    [createFrozenPrediction({ step: "whatEachStatementDoes" }), "belongs to no call"],
    [{ ...createFrozenPrediction(), note: "reviewed" }, "holds exactly the keys"],
  ];
  for (const [entry, reason] of wrongEntries) {
    const { exitCode, errorLines } = await planTheQuestionOnTheStatementsAlone(runFolder, [entry]);
    assert.equal(exitCode, 1, reason);
    assert.ok(errorLines[0].includes(reason), errorLines[0]);
  }
});

test("should stop when the step sees answers and none are given", async () => {
  const { runFolder } = await createRunOfTheCheckoutFolder();
  const { exitCode, errorLines } = await runTheCommandLine(["plan", "--run", runFolder, "--only", "PF/misleadingName/whatEachStatementDoes"], createScratchFolder());
  assert.equal(exitCode, 1);
  assert.ok(errorLines[0].includes("give them with --answers"));
});

test("should stop when a step alone meets a run folder with answers of a model", async () => {
  // given
  const { runFolder, stage } = await createApprovedRunOfTheCheckoutFolder();
  await answerTheStage(runFolder, stage);

  // when
  const { exitCode, errorLines } = await planTheQuestionOnTheStatementsAlone(runFolder, [createFrozenPrediction()]);

  // then
  assert.equal(exitCode, 1);
  assert.ok(errorLines[0].includes("holds answers of a model"), errorLines[0]);
});

test("should stop when a full plan meets a run folder with frozen answers", async () => {
  // given
  const { runFolder } = await createRunOfTheCheckoutFolder();
  await planTheQuestionOnTheStatementsAlone(runFolder, [createFrozenPrediction()]);

  // when
  const { exitCode, errorLines } = await runTheCommandLine(["plan", "--run", runFolder], createScratchFolder());

  // then
  assert.equal(exitCode, 1);
  assert.ok(errorLines[0].includes("holds frozen answers"), errorLines[0]);
});

test("should give the counts of the answers and of what was found when the return of the last text stage is saved", async () => {
  // given
  const runFolder = path.join(createScratchFolder(), "run");
  const outline = await runACommandThatEnds(["extract", "--by-failure", "--text", "-", "--run", runFolder], createScratchFolder(), ORDER_TEXT);
  const secondStage = await runACommandThatEnds(["extract", "--by-failure", "--run", runFolder, "--return", writeReturnOfTheStage(outline, () => NO_NAMES)]);
  const createAnswer = call => (call.label.startsWith("EA4 ") ? { sentences: [{ number: 1, rule: "none" }] } : { statements: [] });

  // when
  const result = await runACommandThatEnds(["extract", "--by-failure", "--run", runFolder, "--return", writeReturnOfTheStage(secondStage, createAnswer)]);

  // then
  assert.deepEqual([result.answers, result.abstractions, result.relations], [{ saved: 2, refused: 0 }, 1, 0]);
});

test("should stop with a sentence when the source is a folder", async () => {
  const { exitCode, errorLines } = await runTheCommandLine(["extract", "--by-failure", "--document", createScratchFolder()], createScratchFolder());
  assert.equal(exitCode, 1);
  assert.match(errorLines[0], /is a folder/);
});

test("should remove what an earlier review found when the outline reads into its run folder", async () => {
  // given
  const runFolder = path.join(createScratchFolder(), "run");
  await runACommandThatEnds(["extract", "--by-failure", "--text", "-", "--run", runFolder], createScratchFolder(), ORDER_TEXT);
  fs.writeFileSync(path.join(runFolder, "found.md"), "old");
  fs.writeFileSync(path.join(runFolder, "report.md"), "old");

  // when
  await runACommandThatEnds(["extract", "--by-failure", "--text", "-", "--run", runFolder], createScratchFolder(), ORDER_TEXT);

  // then
  assert.deepEqual(["found.md", "report.md"].filter(file => fs.existsSync(path.join(runFolder, file))), []);
});

test("should stop when the source changed between the outline and the abstractions", async () => {
  // given
  const runFolder = path.join(createScratchFolder(), "run");
  const outline = await runACommandThatEnds(["extract", "--by-failure", "--text", "-", "--run", runFolder], createScratchFolder(), ORDER_TEXT);
  const sourcePath = path.join(runFolder, "source/request.md");
  fs.writeFileSync(sourcePath, fs.readFileSync(sourcePath, "utf8").replace("books", "takes"));

  // when
  const { exitCode, errorLines } = await runTheCommandLine(["extract", "--by-failure", "--run", runFolder, "--return", writeReturnOfTheStage(outline, () => NO_NAMES)], createScratchFolder());

  // then
  assert.equal(exitCode, 1);
  assert.ok(errorLines[0].includes("changed after the run read it"), errorLines[0]);
});

test("should stop when results runs before the plan", async () => {
  const { exitCode, lines, errorLines } = await runTheCommandLine(["results", "--run", createScratchFolder()], createScratchFolder());
  assert.equal(exitCode, 1);
  assert.deepEqual(lines, []);
  assert.ok(errorLines[0].startsWith("results: "));
});

const planWithANarrowingUnder = async prefix => {
  const { runFolder } = await createRunOfTheCheckoutFolder();
  const projectFolder = createScratchFolder();
  fs.mkdirSync(path.join(projectFolder, ".claude/rules/conventions"), { recursive: true });
  fs.writeFileSync(path.join(projectFolder, ".claude/rules/conventions/names.md"), `- Narrows: PF/misleadingName leaves out under \`${prefix}\`\n`);
  return runTheCommandLine(["plan", "--run", runFolder], projectFolder);
};

const listLinesThatSayNothingMatched = lines => lines.join("\n").split("\n").filter(line => line.includes("matched nothing"));

test("should say which prefix of a convention matched nothing and go on with the plan", async () => {
  const { exitCode, lines } = await planWithANarrowingUnder("document:/appendix");

  assert.equal(exitCode, 0);
  assert.deepEqual(listLinesThatSayNothingMatched(lines), ["plan: .claude/rules/conventions/names.md names the prefix `document:/appendix`, which matched nothing in this run"]);
});

test("should say nothing of a prefix of a convention that an id of the run stands under", async () => {
  const { exitCode, lines } = await planWithANarrowingUnder(CHECKOUT_FOLDER_ID);

  assert.equal(exitCode, 0);
  assert.deepEqual(listLinesThatSayNothingMatched(lines), []);
});
