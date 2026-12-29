import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { runFakeWorkflow } from "../../../../run-checklist/scripts/fake-run/workflow-runtime.mjs";
import { createPlantedAnswer } from "../../pass-sample/PlantedAnswers.mjs";
import { listFiles, replaceRunFolders } from "../../stored-runs/RunComparison.mjs";

const SELF_CHECK_JUDGES = Object.freeze(["simplicity-decision", "simplicity-method", "simplicity-variable", "correctness-simplicity-test-method"]);

const WRITER_AGENT_TYPE = "laminar:design-writer";

const HELPER_AGENT_TYPE = "laminar:design-self-check";

const GROUP_NUMBER = 1;

const PLAN_NUMBER = 1;

const SHOP_FILE = "src/main/java/com/example/shop/order/OrderDesk.java";

const SHOP_CLASS_BEFORE = [
  "package com.example.shop.order;",
  "",
  "public class OrderDesk {",
  "    private final OrderStore orderStore;",
  "",
  "    public OrderDesk(OrderStore orderStore) {",
  "        this.orderStore = orderStore;",
  "    }",
  "}",
  "",
].join("\n");

const SHOP_CLASS_NOW = [
  "package com.example.shop.order;",
  "",
  "public class OrderDesk {",
  "    private final OrderStore orderStore;",
  "",
  "    public OrderDesk(OrderStore orderStore) {",
  "        this.orderStore = orderStore;",
  "    }",
  "",
  "    public int sumShippingCosts(Order order) {",
  "        int total = 0;",
  "        for (OrderLine line : order.getLines()) {",
  "            total += line.getWeight() > 20 ? 15 : 5;",
  "        }",
  "        orderStore.saveShippingCosts(order.getId(), total);",
  "        return total;",
  "    }",
  "",
  "    public boolean isFreeOfCharge(Order order) {",
  "        int limit = 100;",
  "        return order.getTotal() >= limit;",
  "    }",
  "}",
  "",
].join("\n");

const runGit = (repository, words) => {
  const finished = spawnSync("git", ["-C", repository, "-c", "user.name=Shop", "-c", "user.email=shop@example.com", ...words], { encoding: "utf8" });
  if (finished.status !== 0) throw new Error(`git ${words[0]} stopped: ${finished.stderr}`);
};

function buildShopRepository(repository) {
  const shopFile = path.join(repository, SHOP_FILE);
  fs.mkdirSync(path.dirname(shopFile), { recursive: true });
  fs.writeFileSync(shopFile, SHOP_CLASS_BEFORE);
  runGit(repository, ["init", "--quiet"]);
  runGit(repository, ["add", "."]);
  runGit(repository, ["commit", "--quiet", "--message", "chore: open the shop"]);
  fs.writeFileSync(shopFile, SHOP_CLASS_NOW);
}

const readLabelledLines = (message, label) => message.split("\n").filter(line => line.startsWith(`${label}: `)).map(line => line.slice(label.length + 2));

const findResultLine = output => output.split("\n").findLast(line => line.startsWith("RESULT ")) ?? "";

// The helper of the self-check as its body says: it writes each file, runs each command in order and stops at the first one that fails.
function actAsTheHelper(message) {
  const writtenTexts = readLabelledLines(message, "Content");
  readLabelledLines(message, "Write").forEach((file, index) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, writtenTexts[index]);
  });

  let result = "";
  for (const command of readLabelledLines(message, "Command")) {
    const finished = spawnSync("bash", ["-c", command], { encoding: "utf8", maxBuffer: 1 << 28 });
    if (finished.status !== 0) return { ran: false, error: `${command}: ${finished.stderr.slice(0, 600)}` };
    result = findResultLine(finished.stdout);
  }
  return { ran: true, result };
}

const actAsTheWriter = message => ({
  outcome: "finished", files: [SHOP_FILE], steps: [1], referencesRead: [], build: { command: "build", result: "passed" }, tests: [{ command: "test", result: "passed", testsRun: 1 }],
  answers: [{ number: 1, check: "S5", answer: "fixed", says: `answered ${readLabelledLines(message, "Self-check").length} review` }],
});

const FIRST_LINE_OF_A_METHOD = /^(\d+): .*\b(sumShippingCosts|isFreeOfCharge)\(/m;

const METHOD_JUDGE = "laminar:review-judge-simplicity-method";

const HEAD_OF_THE_REFUTED_FINDING = "Finding: OrderDesk#isFreeOfCharge ";

const NUMBER_OF_A_POSSIBLE_FINDING = /^Possible finding: (\d+) /m;

const createLoweringVerdict = text => ({ verdicts: [{ possibleFinding: Number(NUMBER_OF_A_POSSIBLE_FINDING.exec(text)[1]), decision: "lower", confidence: "low", fact: "A planted fact.", whatWouldConfirm: "Does the limit change with the season?" }] });

const REFUTATION = Object.freeze({ answer: "refuted", line: `${SHOP_FILE}:21 · return order.getTotal() >= limit;`, rule: "", reason: "A planted refutation." });

const NAMED_FILE = /^\S+\.(?:md|json)$/m;

const readNamedText = message => fs.readFileSync(NAMED_FILE.exec(message)[0], "utf8");

// The method judge finds something on each method, and 1 of the 2 findings is refuted, so the refuter, the verifier and the writer are all asked.
function answerTheReview(message, agentType) {
  const text = readNamedText(message);
  const planted = createPlantedAnswer(message, agentType, "");
  if (agentType === "laminar:review-refuter") return text.startsWith(HEAD_OF_THE_REFUTED_FINDING) ? REFUTATION : planted;
  if (agentType === "laminar:review-verifier") return createLoweringVerdict(text);
  if (agentType !== METHOD_JUDGE) return planted;

  const [, line, method] = FIRST_LINE_OF_A_METHOD.exec(text) ?? [];
  if (line === undefined) return planted;
  return { ...planted, findings: [{ check: "S5", summary: `${method} holds a planted part with no name.`, evidence: [{ file: SHOP_FILE, lines: [Number(line)] }], confidence: "high", inChange: true, belongingAnswers: [`${method}: no, it holds a planted part.`] }] };
}

function answerTheCall(message, { agentType }) {
  if (agentType === HELPER_AGENT_TYPE) return actAsTheHelper(message);
  if (agentType === WRITER_AGENT_TYPE) return actAsTheWriter(message);
  return answerTheReview(message, agentType);
}

const AGENT_FOLDERS = Object.freeze(["review", "design"]);

const readAgentName = agentFile => /^name: (\S+)$/m.exec(fs.readFileSync(agentFile, "utf8"))[1];

const listAgentTypes = plugin => new Set(AGENT_FOLDERS.flatMap(folder => {
  const agentFolder = path.join(plugin, "agents", folder);
  return listFiles(agentFolder).map(file => `laminar:${readAgentName(path.join(agentFolder, file))}`);
}));

const SAVED_WORKFLOWS = Object.freeze({ "laminar:laminar-review-judge": "review-judge.js", "laminar:laminar-review-verify": "review-verify.js", "laminar:abstraction-review-ask": "abstraction-review-ask.js" });

const createScriptBySavedNameMap = plugin => new Map(Object.entries(SAVED_WORKFLOWS).map(([name, file]) => [name, path.join(plugin, "workflows", file)]));

async function runTheSelfCheck(plugin, resultsFolder, repository) {
  const planned = {
    plan: PLAN_NUMBER,
    design: `${resultsFolder}/design.md`,
    migration: `${resultsFolder}/migration.md`,
    repository,
    openQuestions: [],
    defects: 0,
    reviewScripts: path.join(plugin, "skills/review/scripts"),
    designScripts: path.join(plugin, "skills/design/scripts"),
    selfCheckJudges: SELF_CHECK_JUDGES,
    groups: [{ group: GROUP_NUMBER, dependsOn: [], firstClass: "OrderDesk", files: [SHOP_FILE], testFiles: [], testSteps: [] }],
  };
  const { returned } = await runFakeWorkflow(path.join(plugin, "workflows/design-writers.js"), { planned, results: resultsFolder }, { agentTypes: listAgentTypes(plugin), answerTheCall, scriptBySavedNameMap: createScriptBySavedNameMap(plugin) });
  const runFolder = `${resultsFolder}/plans/${PLAN_NUMBER}/self-check/group-${GROUP_NUMBER}`;
  const review = path.join(runFolder, "review.md");
  const readWithoutTheFolder = text => JSON.parse(replaceRunFolders(text, [runFolder, resultsFolder]));
  return { group: readWithoutTheFolder(JSON.stringify(returned.groups[0])), review: fs.existsSync(review) ? replaceRunFolders(fs.readFileSync(review, "utf8"), [runFolder, resultsFolder]) : undefined };
}

const SELF_CHECK_OF_A_DESIGN = {
  name: "self-check-of-a-design",
  folderNames: ["present"],
  folderNamesOfTheSample: ["present"],
  listRuns: () => [{ name: "self-check-of-a-design" }],

  async replay(run, { plugin, folders, out }) {
    const workFolder = path.join(out, "runs", run.name);
    const repository = path.join(workFolder, "shop");
    process.env.XDG_CACHE_HOME = path.join(workFolder, "_cache");
    buildShopRepository(repository);
    const makeResultsFolder = name => {
      fs.mkdirSync(path.join(workFolder, name), { recursive: true });
      return path.join(workFolder, name);
    };
    return {
      expected: await runTheSelfCheck(path.join(folders.present, "plugins/laminar"), makeResultsFolder("today"), repository),
      actual: await runTheSelfCheck(plugin, makeResultsFolder("now"), repository),
    };
  },
};

export const SELF_CHECK = {
  name: "self-check",
  title: "the self-check of design from start to end",
  source: SELF_CHECK_OF_A_DESIGN,
  cannotStartFromTheFiles: true,
  listComparisons: ({ expected, actual }) => [
    ...Object.keys(expected.group.selfCheck).map(key => ({ what: `self-check ${key}`, expected: expected.group.selfCheck[key], actual: actual.group.selfCheck[key] })),
    { what: "group", expected: { ...expected.group, selfCheck: undefined }, actual: { ...actual.group, selfCheck: undefined } },
    { what: "review.md", expected: expected.review, actual: actual.review },
  ],
  plantAFault: ({ expected, actual }) => ({ expected, actual: { ...actual, review: `${actual.review} planted` } }),
};
