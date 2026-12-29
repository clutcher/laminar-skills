import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAnswerFinder } from "../StoredAnswers.mjs";
import { ROWS_OF_THE_PARITY } from "../parity/ParityTable.mjs";
import { comparePairOfRuns, PairOfRuns } from "../PairOfRuns.mjs";

const TESTS = fileURLToPath(new URL("../../../../run-checklist/tests/abstraction-review/", import.meta.url));

const CHECKS_FOLDER = fileURLToPath(new URL("../parity/question-tree", import.meta.url));

const ABSTRACTIONS_FILE = path.join(TESTS, "fixtures", "garden-shop-delivery-and-events.abstractions.json");

const REPOSITORY = fileURLToPath(new URL("../../../../../../", import.meta.url));

const TEXT_RUN = "run-001";

const PASSED = "passed";

const PairKind = Object.freeze({ TEXT: "a text without a name", TEXT_WITH_A_NAME: "a text with a name", QUESTION_TREE: "a free question tree" });

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

const escapeForAPattern = words => words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A name that no test has gives no failure of the test runner, so the count of the passed tests decides.
function runTheTest({ file, test }) {
  const { stdout } = spawnSync(process.execPath, ["--test", "--test-reporter=tap", `--test-name-pattern=^${escapeForAPattern(test)}`, path.join(TESTS, `${file}.test.mjs`)], { encoding: "utf8", env: { ...process.env, NODE_TEST_CONTEXT: undefined } });
  const readCount = word => Number(new RegExp(`^# ${word} (\\d+)$`, "m").exec(stdout)?.[1] ?? 0);
  if (readCount("fail") > 0) return `failed: ${/^\s*not ok .*$/m.exec(stdout)?.[0].trim()}`;
  return readCount("pass") > 0 ? PASSED : "no test has this name";
}

const compareTheRow = ({ ability, cases }) => (cases.length === 0 ? [{ what: ability, expected: PASSED, actual: "no case shows it" }] : cases.map(each => ({ what: `${ability}: ${each.file}`, expected: PASSED, actual: runTheTest(each) })));

async function extractTheText(pair, storedRun, isNamed) {
  const [document] = fs.readdirSync(path.join(storedRun, "..", "source"));
  const text = fs.readFileSync(path.join(storedRun, "..", "source", document), "utf8");
  const [heading, ...rest] = text.split("\n");
  const words = ["--text", "-", ...(isNamed ? ["--title", heading.replace(/^# /, "")] : [])];
  const givenText = isNamed ? rest.join("\n").trimStart() : text;
  const findAnswer = createAnswerFinder(path.join(storedRun, "extraction", "answers"));
  await pair.former.askEachTextStage(await pair.former.run(["outline", "--run", pair.former.runFolder, ...words], givenText), ["abstractions"], findAnswer);
  await pair.review.askEachTextStage(await pair.review.run(["extract", "--by-failure", "--run", pair.review.runFolder, ...words], givenText), ["extract", "--by-failure"], findAnswer);
}

const NAME_OF_AN_AGENT_FILE = /^UP\d+-[a-z-]+$/;

const listQuestionsOfTheTree = () => [...fs.readFileSync(path.join(CHECKS_FOLDER, "UP.mjs"), "utf8").matchAll(/ask: "([^"]+)"/g)].map(([, question]) => question).filter(question => NAME_OF_AN_AGENT_FILE.test(question));

function writeAgentsOfTheTree(workingFolder) {
  const agentsFolder = path.join(workingFolder, ".claude", "agents");
  fs.mkdirSync(agentsFolder, { recursive: true });
  for (const question of listQuestionsOfTheTree()) {
    const agentName = `ab-arm-${path.basename(CHECKS_FOLDER)}-${question.toLowerCase()}`;
    fs.writeFileSync(path.join(agentsFolder, `ab-arm-${path.basename(CHECKS_FOLDER)}-${question}.md`), `---\nname: ${agentName}\n---\n\n## The question\n\nDoes the name hold for ${question}?\n`);
  }
}

// The hash of the message chooses each yes and no, so the targets of 1 run walk every branch and both skills get the same answers.
const createAnswerByItsMessage = ({ schema, message, label }) => Object.fromEntries(Object.keys(schema.properties).map((key, index) => [key, crypto.createHash("sha256").update(`${label}${message}${key}`).digest()[index] % 2 === 0]));

function writeTheAbstractionsFile(workFolder) {
  const given = readJson(ABSTRACTIONS_FILE);
  const file = path.join(workFolder, "abstractions.json");
  fs.writeFileSync(file, JSON.stringify({ ...given, sourceRoot: path.resolve(REPOSITORY, given.sourceRoot) }));
  return file;
}

async function proveThePair(kind, workFolder, context) {
  const workingFolder = path.join(workFolder, "session");
  writeAgentsOfTheTree(workingFolder);
  const pair = await PairOfRuns.create(context, { workFolder, workingFolder });
  if (kind === PairKind.QUESTION_TREE) {
    const abstractionsFile = writeTheAbstractionsFile(workFolder);
    await pair.former.run(["abstractions", "--run", pair.former.runFolder, "--abstractions", abstractionsFile]);
    await pair.review.run(["extract", "--by-failure", "--run", pair.review.runFolder, "--abstractions", abstractionsFile]);
    await pair.finishEachRun({ optionsOfThePlan: ["--checks-folder", CHECKS_FOLDER] }, createAnswerByItsMessage);
    return comparePairOfRuns(pair.readEvidence());
  }
  const storedRun = path.join(context.folders.runsByFailureOnDocuments, TEXT_RUN, "run");
  await extractTheText(pair, storedRun, kind === PairKind.TEXT_WITH_A_NAME);
  const { filter: { checkIds } } = readJson(path.join(storedRun, "plan.json"));
  await pair.finishEachRun({ optionsOfThePlan: checkIds.length === 0 ? [] : ["--checks", checkIds.join(",")] }, createAnswerFinder(path.join(storedRun, "answers")));
  return comparePairOfRuns(pair.readEvidence());
}

const PARITY_CASES = {
  name: "parity-cases",
  folderNames: ["present", "runsByFailureOnDocuments"],
  listRuns: () => [
    ...ROWS_OF_THE_PARITY.map(row => ({ name: `parity/${row.ability}`, row })),
    ...Object.values(PairKind).map((kind, index) => ({ name: `parity/pair of ${kind}`, kind, folder: `pair-${index + 1}` })),
  ],

  async replay({ row, kind, folder }, context) {
    if (row !== undefined) return compareTheRow(row);
    const workFolder = path.join(context.out, "runs", "parity", folder);
    fs.mkdirSync(workFolder, { recursive: true });
    return proveThePair(kind, workFolder, context);
  },
};

export const PARITY = {
  name: "parity",
  title: "each thing that the former skill abstraction-review could do, with the case that shows it in review",
  source: PARITY_CASES,
  listComparisons: comparisons => comparisons,
  plantAFault: ([first, ...others]) => [{ ...first, actual: "planted" }, ...others],
};
