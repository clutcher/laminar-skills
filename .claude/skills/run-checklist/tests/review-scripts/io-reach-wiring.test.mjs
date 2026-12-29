import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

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

const planTheFerries = () => planTheReviewOfAChange(FERRY_BASE, FERRY_CHANGE);

const IO_PATHS_JUDGE = "judge-performance-io-paths";

const readIoEndsSection = evidence => `## I/O ends${evidence.split("## I/O ends")[1].split("\n## ")[0]}`;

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
  const planned = planTheFerries();

  // when
  const [call] = planned.listJudgeCalls(IO_PATHS_JUDGE);

  // then
  assert.equal(call.text, [
    [`### ${call.id} · end method \`BoardingLog#record\``, `Repository root: ${planned.runFacts.target}`].join("\n"),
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
  // when
  const planned = planTheFerries();

  // then
  const perAbstraction = planned.listJudgeCalls("judge-performance-abstraction");
  assert.deepEqual(planned.listJudgeCalls(IO_PATHS_JUDGE).map(({ checkIds }) => checkIds), [["P1", "P2"]]);
  assert.ok(perAbstraction.length > 0 && perAbstraction.every(({ checkIds }) => !checkIds.includes("P1")));
});

test("should write the summary of the end calls by type for the rule call", () => {
  // when
  const summary = planTheFerries().writeTextOfTheIoSummary();

  // then
  assert.ok(summary.startsWith("I/O summary: 2 groups · End calls: 2 · left over: 0\n"), summary);
  assert.ok(summary.includes(`- G2 · \`${FERRY_MAIN}.BoardingRepository\` · jvm · end calls: 1\n  - \`save\` · 1`), summary);
  assert.ok(summary.includes("Dependency files: 0"), summary);
});

const SAVE_IS_IO = { on: `${FERRY_MAIN}.BoardingRepository`, callee: ["save"], answer: "io" };

const BOARDING_IS_NO_IO = { on: "Boarding", callee: ["Boarding"], answer: "not_io" };

test("should write each unknown end method to the unknown file with the end calls no rule answered and its entries, and count it in the evidence file", async () => {
  // given
  const planned = planTheFerries();

  // when
  const { runFolder, evidence } = await answerTheReview(planned, { ioRules: [BOARDING_IS_NO_IO] });

  // then
  assert.equal(fs.readFileSync(path.join(runFolder, "io-unknown.md"), "utf8"), [
    ["I/O unknown end methods: 1 · End calls: 1", `Repository root: ${planned.runFacts.target}`].join("\n"),
    "### E1 · end method `BoardingLog#record`",
    [THE_END_METHOD_BLOCK[0], "Reaching calls: 1 · Loops: 1 · End calls: 1"].join("\n"),
    ["End calls:", `- E1.1 · line 14 · \`boardingRepository.save\` · code: ${RECORD_LINE}`].join("\n"),
    THE_REACHING_CALLS_BLOCK.join("\n"),
  ].join("\n\n") + "\n");
  assert.ok(readIoEndsSection(evidence).includes(`Unknown end methods: 1, written to \`${runFolder}/io-unknown.md\``), evidence);
});

test("should write no unknown file where no end method is unknown, and list the rules of the first and the second rule call as the rules of 1 run", async () => {
  // when
  const { runFolder, evidence } = await answerTheReview(planTheFerries(), { ioRules: [BOARDING_IS_NO_IO], secondIoRules: [SAVE_IS_IO] });

  // then
  const section = readIoEndsSection(evidence);
  assert.equal(fs.existsSync(path.join(runFolder, "io-unknown.md")), false);
  assert.ok(section.includes("Unknown end methods: 0"), section);
  assert.ok(section.includes([
    "Rules: 2, written by the I/O screen in this run",
    "- R1 · on `Boarding` · callee `Boarding` · not io · end calls: 1",
    `- R2 · on \`${FERRY_MAIN}.BoardingRepository\` · callee \`save\` · io · end calls: 1`,
  ].join("\n")), section);
});

test("should count both checks of an end method as not judged and never as clean when no rule answers an end call of it", async () => {
  // when
  const { banner, evidence, review } = await answerTheReview(planTheFerries(), { ioRules: [BOARDING_IS_NO_IO] });

  // then
  assert.match(banner, /, 0 failed, 2 not judged · /);
  assert.match(review, /Nothing was found, but 2 of \d+ check\(s\) have no answer, which is never a pass\./);
  const closed = evidence.split("## Not judged")[1].split("\n").filter(line => /, P[12]: /.test(line) && line.includes("end method"));
  assert.deepEqual(closed.map(line => line.slice(line.lastIndexOf(", P") + 2)), ["P1", "P2"].map(checkId => `${checkId}: no rule answered an end call of this end method and no end call of it is io, so it is listed as unknown`));
});

test("should name the rule that answered each end call, and the end call that no rule answered, under the I/O ends heading of the evidence file", async () => {
  // when
  const { evidence } = await answerTheReview(planTheFerries(), { ioRules: [{ ...SAVE_IS_IO, on: `${FERRY_MAIN}.Boarding*` }] });

  // then
  const section = readIoEndsSection(evidence);
  assert.ok(section.includes(`- E1.1 · \`${FERRY_MAIN}/BoardingLog.java:14\` · \`boardingRepository.save\` in \`BoardingLog#record\` · io, by rule R1`), section);
  assert.ok(section.includes("· `Boarding` in `BoardingLog#record` · no rule answered it"), section);
});
