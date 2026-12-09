import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { codeUnderReviewOfThePrepareReturn, ioPathsOfThePrepareReturn } from "./prepare-return.mjs";
import { WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));
const { MergeStep } = await import(path.join(scripts, "review/merge/MergeStep.mjs"));
const { IoRuleCache } = await import(path.join(scripts, "review/prepare/io/IoRuleCache.mjs"));

const temporaryFolder = prefix => createTemporaryFolder(prefix);
const leftovers = [];

test.after(() => {
  for (const folder of leftovers) fs.rmSync(folder, { recursive: true, force: true });
});

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryOf = (base, change) => {
  const repository = temporaryFolder("laminar-io-wiring-");
  leftovers.push(repository);
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, base);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return repository;
};

const cacheFolder = temporaryFolder("laminar-io-wiring-cache-");
leftovers.push(cacheFolder);

const FERRY_MAIN = "ferries/src/main/java/com/example/ferries";

const javaFile = lines => ["package com.example.ferries;", "", ...lines];

const TICKET_DESK = javaFile([
  "public class TicketDesk {",
  "",
  "    private final BoardingLog boardingLog;",
  "",
  "    public TicketDesk(BoardingLog boardingLog) {",
  "        this.boardingLog = boardingLog;",
  "    }",
  "",
  "    public void boardAll(java.util.List<Passenger> passengers) {",
  "        for (Passenger passenger : passengers) {",
  "            boardingLog.record(passenger);",
  "        }",
  "    }",
  "}",
]);

const boardingLogOf = recordLines => javaFile([
  "public class BoardingLog {",
  "",
  "    private final java.util.List<String> names = new java.util.ArrayList<>();",
  "    private final BoardingRepository boardingRepository;",
  "",
  "    public BoardingLog(BoardingRepository boardingRepository) {",
  "        this.boardingRepository = boardingRepository;",
  "    }",
  "",
  "    public void record(Passenger passenger) {",
  ...recordLines,
  "    }",
  "}",
]);

const FERRY_BASE = {
  [`${FERRY_MAIN}/Passenger.java`]: javaFile(["public record Passenger(String name) {", "}"]),
  [`${FERRY_MAIN}/BoardingRepository.java`]: javaFile(["public interface BoardingRepository {", "    void save(Boarding boarding);", "}"]),
  [`${FERRY_MAIN}/TicketDesk.java`]: TICKET_DESK,
  [`${FERRY_MAIN}/BoardingLog.java`]: boardingLogOf(["        names.add(passenger.name());"]),
};

const FERRY_CHANGE = {
  [`${FERRY_MAIN}/BoardingLog.java`]: boardingLogOf([
    "        names.add(passenger.name());",
    "        boardingRepository.save(new Boarding(passenger.name()));",
  ]),
};

const ferries = repositoryOf(FERRY_BASE, FERRY_CHANGE);

const newAnswerFolder = () => {
  const folder = temporaryFolder("laminar-io-wiring-answers-");
  leftovers.push(folder);
  return folder;
};

const ruleFolder = newAnswerFolder();

const preparedRunOf = (repository, options = {}) => {
  const runFolder = temporaryFolder("laminar-io-wiring-run-");
  leftovers.push(runFolder);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []), { indexCacheFolder: cacheFolder, ...options });
  step.writeTo(runFolder, step.run());
  const extracted = JSON.parse(fs.readFileSync(path.join(runFolder, "review-abstractions.json"), "utf8"));
  const prepareStep = new PrepareStep(extracted, { ruleCache: new IoRuleCache(options.ruleFolder || ruleFolder) }).run();
  const prepared = prepareStep.buildPreparedReturn(prepareStep.writeTo(runFolder));
  return { runFolder, prepared };
};

const everyCodeUnderReviewOf = runFolder => JSON.parse(fs.readFileSync(path.join(runFolder, "prepare.json"), "utf8")).codeUnderReview;

const ioPathsCodeUnderReviewOf = runFolder => everyCodeUnderReviewOf(runFolder).find(codeUnderReview => codeUnderReview.judgeType === "judge-performance-io-paths");

const codeUnderReviewTextOf = (runFolder, prepared, codeUnderReview) =>
  fs.readFileSync(path.join(runFolder, prepared.fileForm.replace("{id}", codeUnderReview.id).replace("{judgeType}", codeUnderReview.judgeType)), "utf8");

const mergedWith = (runFolder, ioScreen, rulesFolder = ruleFolder) => {
  const judgeReturnFile = path.join(runFolder, "returns", "possible-findings.json");
  fs.writeFileSync(judgeReturnFile, JSON.stringify({ findings: [], covered: [], notRun: [], ioScreen }));
  new MergeStep(runFolder, judgeReturnFile, { ruleCache: new IoRuleCache(rulesFolder) }).run().writeTo();
};

const evidenceOf = runFolder => {
  const verdicts = path.join(runFolder, "returns", "verdicts.json");
  fs.writeFileSync(verdicts, JSON.stringify({ verifierVerdict: "", verdicts: [] }));
  new RenderStep(runFolder, verdicts).run().writeTo();
  return fs.readFileSync(path.join(runFolder, "review-evidence.md"), "utf8");
};

const ioEndsSectionOf = evidence => `## I/O ends${evidence.split("## I/O ends")[1].split("\n## ")[0]}`;

const repositoryRootOf = runFolder => JSON.parse(fs.readFileSync(path.join(runFolder, "prepare.json"), "utf8")).target;

const RECORD_LINE = "boardingRepository.save(new Boarding(passenger.name()));";

const THE_END_METHOD_BLOCK = [
  `End method: E1 · ${FERRY_MAIN}/BoardingLog.java:12-15 · \`BoardingLog#record\``,
  "Reaching calls: 1 · Loops: 1 · End calls: 2",
];

const THE_REACHING_CALLS_BLOCK = [
  "Reaching calls:",
  `- ${FERRY_MAIN}/BoardingLog.java:14 · \`BoardingLog#record\` · \`boardingRepository.save\` · code: ${RECORD_LINE}`,
  "  - Loops: 1",
  `    - up · ${FERRY_MAIN}/TicketDesk.java:12 · loop \`for\` · first hop: line 13 \`boardingLog.record\` · depth: 2 · changed method \`BoardingLog#record\` · changed call: ${FERRY_MAIN}/BoardingLog.java:14 \`boardingRepository.save\``,
  "  - Example path:",
  `    - ${FERRY_MAIN}/TicketDesk.java:12 · loop \`for\` · code: for (Passenger passenger : passengers) {`,
  `    - ${FERRY_MAIN}/TicketDesk.java:13 · \`TicketDesk#boardAll\` · \`boardingLog.record\` · code: boardingLog.record(passenger);`,
  `    - ${FERRY_MAIN}/BoardingLog.java:14 · \`BoardingLog#record\` · \`boardingRepository.save\` · code: ${RECORD_LINE}`,
];

test("should give the I/O paths judge the end method with its end calls, its entry, 1 line for the loop two calls above the changed method and the example path of the entry", () => {
  // given
  const { runFolder, prepared } = preparedRunOf(ferries);

  // when
  const text = codeUnderReviewTextOf(runFolder, prepared, ioPathsCodeUnderReviewOf(runFolder));

  // then
  assert.equal(text, [
    [`### ${ioPathsCodeUnderReviewOf(runFolder).id} · end method \`BoardingLog#record\``, `Repository root: ${repositoryRootOf(runFolder)}`].join("\n"),
    THE_END_METHOD_BLOCK.join("\n"),
    [
      "End calls:",
      `- E1.1 · line 14 · \`boardingRepository.save\` · code: ${RECORD_LINE}`,
      `- E1.2 · line 14 · \`Boarding\` · code: ${RECORD_LINE}`,
    ].join("\n"),
    THE_REACHING_CALLS_BLOCK.join("\n"),
    `Changed lines: ${FERRY_MAIN}/BoardingLog.java:14`,
  ].join("\n\n") + "\n");
});

test("should schedule 1 I/O paths call per end method that answers P1 and P2 and keep Looped I/O off the performance judge of each abstraction", () => {
  // given
  const { runFolder, prepared } = preparedRunOf(ferries);

  // when
  const ioPaths = codeUnderReviewOfThePrepareReturn(prepared).filter(judgeCall => judgeCall.judgeType === "judge-performance-io-paths");
  const perAbstraction = codeUnderReviewOfThePrepareReturn(prepared).filter(judgeCall => judgeCall.judgeType === "judge-performance-abstraction");

  // then
  assert.equal(ioPaths.length, 1);
  assert.deepEqual(ioPaths[0].checks, ["P1", "P2"]);
  assert.ok(perAbstraction.length > 0 && perAbstraction.every(codeUnderReview => !codeUnderReview.checks.includes("P1")));
  assert.deepEqual(ioPathsOfThePrepareReturn(prepared), [{ id: ioPaths[0].id, endMethod: "E1", endCalls: ["E1.1", "E1.2"] }]);
  assert.equal(ioPathsCodeUnderReviewOf(runFolder).abstractionId, `io-paths:${FERRY_MAIN}/BoardingLog.java:12`);
  assert.equal(fs.existsSync(path.join(runFolder, "io-ends")), false);
});

test("should write each unknown end method to the unknown file with the end calls no rule answered and its entries, and count it in the evidence file", () => {
  // given
  const { runFolder } = preparedRunOf(ferries);
  mergedWith(runFolder, { rules: [], unknown: [{ endMethod: "E1", endCalls: ["E1.2"] }] }, newAnswerFolder());

  // when
  const unknown = fs.readFileSync(path.join(runFolder, "io-unknown.md"), "utf8");
  const section = ioEndsSectionOf(evidenceOf(runFolder));

  // then
  assert.equal(unknown, [
    ["I/O unknown end methods: 1 · End calls: 1", `Repository root: ${repositoryRootOf(runFolder)}`].join("\n"),
    "### E1 · end method `BoardingLog#record`",
    [THE_END_METHOD_BLOCK[0], "Reaching calls: 1 · Loops: 1 · End calls: 1"].join("\n"),
    ["End calls:", `- E1.2 · line 14 · \`Boarding\` · code: ${RECORD_LINE}`].join("\n"),
    THE_REACHING_CALLS_BLOCK.join("\n"),
  ].join("\n\n") + "\n");
  assert.ok(section.includes(`Unknown end methods: 1, written to \`${runFolder}/io-unknown.md\``), section);
});

test("should write no unknown file where no end method is unknown, and count none in the evidence file", () => {
  // given
  const { runFolder } = preparedRunOf(ferries);
  mergedWith(runFolder, { rules: [], unknown: [] }, newAnswerFolder());

  // when
  const section = ioEndsSectionOf(evidenceOf(runFolder));

  // then
  assert.equal(fs.existsSync(path.join(runFolder, "io-unknown.md")), false);
  assert.ok(section.includes("Unknown end methods: 0"), section);
});

test("should write the summary of the end calls by type for the rule call, and name it with its count of groups in the prepare return", () => {
  // given
  const { runFolder, prepared } = preparedRunOf(ferries, { ruleFolder: newAnswerFolder() });

  // when
  const summary = fs.readFileSync(path.join(runFolder, "io-summary.md"), "utf8");

  // then
  assert.deepEqual(prepared.ioRuleScreenCall, { file: "io-summary.md", groups: 2, endCalls: 2 });
  assert.equal(prepared.ioCachedRules, null);
  assert.deepEqual(prepared.ioGroups, [[[`${FERRY_MAIN}.BoardingRepository`], [["save", ["E1.1"]]], "G2"], [["Boarding"], [["Boarding", ["E1.2"]]], "G1"]]);
  assert.ok(summary.startsWith("I/O summary: 2 groups · End calls: 2 · left over: 0\n"), summary);
  assert.ok(summary.includes(`- G2 · \`${FERRY_MAIN}.BoardingRepository\` · jvm · end calls: 1\n  - \`save\` · 1`), summary);
  assert.ok(summary.includes("Dependency files: 0"), summary);
});

const A_META_BLOCK = /^export const meta = \{[\s\S]*?\n\}\n/;

const JUDGE_BODY = fs.readFileSync(path.resolve(scripts, "../../../workflows/review-judge.js"), "utf8").replace(A_META_BLOCK, "");

async function judgedWith(prepared, runFolder, answer) {
  const agent = async (prompt, options) => answer(options);
  const parallel = thunks => Promise.all(thunks.map(thunk => thunk()));
  const made = new Function("args", "agent", "parallel", "phase", "log", `return (async () => { ${JUDGE_BODY} })()`);
  return made({ runFolder, prepared }, agent, parallel, () => {}, () => {});
}

test("should keep the rules of the first and the second rule call in the cache and list them in the evidence file as the rules of 1 run", async () => {
  // given
  const rulesFolder = newAnswerFolder();
  const { runFolder, prepared } = preparedRunOf(ferries, { ruleFolder: rulesFolder });
  const first = [{ on: "Boarding", callee: ["Boarding"], answer: "not_io" }];
  const second = [{ on: `${FERRY_MAIN}.BoardingRepository`, callee: ["save"], answer: "io" }];
  const judged = await judgedWith(prepared, runFolder, options => {
    if (options.label === "screen-io rules") return { rules: first };
    if (options.label === "screen-io completion") return { rules: second };
    return { findings: [] };
  });

  // when
  mergedWith(runFolder, judged.ioScreen, rulesFolder);
  const section = ioEndsSectionOf(evidenceOf(runFolder));
  const ruleKey = JSON.parse(fs.readFileSync(path.join(runFolder, "prepare.json"), "utf8")).ioRuleKey;

  // then
  assert.deepEqual(new IoRuleCache(rulesFolder).read(ruleKey).map(rule => `${rule.id} ${rule.on} ${rule.answer}`), ["R1 Boarding not_io", `R2 ${FERRY_MAIN}.BoardingRepository io`]);
  assert.ok(section.includes([
    "Rules: 2, written by the I/O screen in this run",
    "- R1 · on `Boarding` · callee `Boarding` · not io · end calls: 1",
    `- R2 · on \`${FERRY_MAIN}.BoardingRepository\` · callee \`save\` · io · end calls: 1`,
  ].join("\n")), section);
});

test("should name the rules the run used and the rule that answered each end call under the I/O ends heading of the evidence file", () => {
  // given
  const rules = [{ on: `${FERRY_MAIN}.Boarding*`, callee: ["save"], answer: "io" }];
  const { runFolder } = preparedRunOf(ferries, { ruleFolder: newAnswerFolder() });
  mergedWith(runFolder, { rules, unknown: [] }, newAnswerFolder());

  // when
  const section = ioEndsSectionOf(evidenceOf(runFolder));

  // then
  assert.ok(section.includes([
    "Rules: 1, written by the I/O screen in this run",
    `- R1 · on \`${FERRY_MAIN}.Boarding*\` · callee \`save\` · io · end calls: 1`,
  ].join("\n")), section);
  assert.ok(section.includes(`- E1.1 · \`${FERRY_MAIN}/BoardingLog.java:14\` · \`boardingRepository.save\` in \`BoardingLog#record\` · io, by rule R1`), section);
  assert.ok(section.includes("· `Boarding` in `BoardingLog#record` · no rule answered it"), section);
});

test("should keep the rules of a run for the next prepare of the same repository, which makes no rule call", () => {
  // given
  const folder = newAnswerFolder();
  const first = preparedRunOf(ferries, { ruleFolder: folder });
  mergedWith(first.runFolder, { rules: [{ on: `${FERRY_MAIN}.Boarding*`, callee: ["save"], answer: "io" }], unknown: [] }, folder);

  // when
  const second = preparedRunOf(ferries, { ruleFolder: folder });
  mergedWith(second.runFolder, undefined, folder);

  // then
  assert.equal(second.prepared.ioRuleScreenCall, null);
  assert.deepEqual(second.prepared.ioCachedRules, [{ id: "R1", on: `${FERRY_MAIN}.Boarding*`, callee: ["save"], answer: "io" }]);
  assert.equal(fs.existsSync(path.join(second.runFolder, "io-summary.md")), false);
  assert.ok(ioEndsSectionOf(evidenceOf(second.runFolder)).includes("Rules: 1, from the cache of an earlier run with the same dependency files"));
});
