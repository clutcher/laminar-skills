import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const RECORD_ROUND = path.join(scripts, "recordRound.mjs");
const RUN_REVIEW = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts/runReview.mjs");
const FEATURE_F = path.join(here, "fixtures/design/rounds/feature-f");

const { readLead } = await import(path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts/checks/CheckWords.mjs"));

const SHOP = "src/main/java/shop";
const DEFAULT_CHECKS = ["S2", "S5"];

const SCALE_WORDS = Object.freeze({ application: "Application", module: "Module", class: "Class", method: "Method", variable: "Variable" });

const createModel = () => ({
  version: 1,
  folders: [{ path: SHOP, kind: "modified", innerAbstractions: [
    { name: "Till.java", kind: "modified", removedClasses: ["Receipt"] },
    { name: "Basket.java", kind: "created" },
    { name: "Shelf.java", kind: "unchanged" },
  ] }],
  classes: [
    { file: `${SHOP}/Till.java`, name: "Till", group: 1, removed: ["voidSale"], methods: [{ name: "ringUp" }, { name: "printTotal", oldName: "printSum" }] },
    { file: `${SHOP}/Basket.java`, name: "Basket", group: 2, methods: [{ name: "add" }] },
    { file: `${SHOP}/Shelf.java`, name: "Shelf", methods: [{ name: "stock" }] },
  ],
  decisions: {
    exits: [{ exit: "Till#ringUp", from: "Till#ringUp", does: "prints the receipt" }, { exit: "Shelf#stock", from: "Shelf#stock", does: "reads the stock" }],
    questions: [
      { id: "paper-size", fact: "which paper the till prints on", options: [{ name: "small", shape: "A6" }, { name: "large", shape: "A4" }], recommendation: "small", autonomous: "default", answer: { option: "small", by: "default" } },
      { id: "open-one", fact: "whether the shelf counts returns", options: [{ name: "yes", shape: "counts" }, { name: "no", shape: "ignores" }], recommendation: "yes", autonomous: "stop" },
    ],
  },
});

const writeJson = (filePath, value) => {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
};

const writeHeadOfTheItem = (number, finding) => {
  const methodAt = finding.displayName.indexOf("#");
  const scaleWord = SCALE_WORDS[finding.scale];
  if (methodAt < 0) return `${number}. ${scaleWord} \`${finding.displayName}\``;
  return `${number}. ${scaleWord} \`${finding.displayName.slice(methodAt + 1)}\` in \`${finding.displayName.slice(0, methodAt)}\``;
};

const fileOfTheName = displayName => (displayName.includes("/") ? displayName : `${SHOP}/${displayName.split("#")[0]}.java`);

const createSarifResult = finding => ({
  ruleId: finding.check,
  message: { text: `${finding.check} on ${finding.displayName}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: finding.file || fileOfTheName(finding.displayName) }, ...(finding.scale === "module" ? {} : { region: { startLine: finding.line || 1 } }) } }],
  properties: { abstraction: finding.displayName, scale: finding.scale.toUpperCase(), check: finding.check, test_code: finding.testCode === true },
});

// The point of 1 finding under the head of its item, opened by the lead words of its check, as the review prints it.
const writePointOfTheFinding = finding => `   - ${readLead(finding.check)}: ${finding.check} on ${finding.displayName}.`;

// 1 run folder of the review, by hand: the judged abstractions of prepare.json, and 1 item of review.md per display name, in the order of the findings, with 1 point per finding.
const createRun = (judged, findings = []) => {
  const runFolder = createTemporaryFolder("design-round-run-");
  writeJson(path.join(runFolder, "prepare.json"), { codeUnderReview: judged.map(([displayName, scale, checks = DEFAULT_CHECKS]) => ({ displayName, scale: scale.toUpperCase(), checks: checks.map(id => ({ id })) })) });
  writeJson(path.join(runFolder, "review.sarif"), { runs: [{ results: findings.map(createSarifResult) }] });
  const names = [...new Set(findings.map(finding => finding.displayName))];
  const items = names.map((displayName, at) => {
    const findingsOfTheName = findings.filter(finding => finding.displayName === displayName);
    return [writeHeadOfTheItem(at + 1, findingsOfTheName[0]), ...findingsOfTheName.map(writePointOfTheFinding)].join("\n");
  });
  fs.writeFileSync(path.join(runFolder, "review.md"), `# Review\n\n${items.join("\n\n")}\n`);
  return runFolder;
};

const createResults = () => {
  const resultsFolder = createTemporaryFolder("design-round-results-");
  writeJson(path.join(resultsFolder, "design-model.json"), createModel());
  return resultsFolder;
};

const writeDispositions = (resultsFolder, dispositions) => {
  const dispositionsPath = path.join(createTemporaryFolder("design-round-dispositions-"), "dispositions.json");
  writeJson(dispositionsPath, dispositions);
  return dispositionsPath;
};

const recordRound = (resultsFolder, runFolder, { dispositions, words = [], model = true } = {}) => {
  const given = ["--results", resultsFolder, "--run", runFolder, ...words];
  if (model) given.push("--model", path.join(resultsFolder, "design-model.json"));
  if (dispositions) given.push("--dispositions", writeDispositions(resultsFolder, dispositions));
  const result = spawnSync(process.execPath, [RECORD_ROUND, ...given], { encoding: "utf8" });
  const lines = result.stdout.split("\n").filter(Boolean);
  return { status: result.status, lines, stderr: result.stderr, loop: lines[lines.length - 1] || "", findLine: prefix => lines.find(line => line.startsWith(prefix)) || "", listCodes: () => lines.filter(line => line.startsWith("defect\t")).map(line => line.split("\t")[1]) };
};

const TILL_CLASS = ["Till", "class"];
const BASKET_CLASS = ["Basket", "class"];

test("should count 2 findings of 1 check on 1 class as 2 findings and 1 finding key when the next round compares them", () => {
  // given
  const resultsFolder = createResults();
  const twice = [{ displayName: "Till", scale: "class", check: "S5", line: 3 }, { displayName: "Till", scale: "class", check: "S5", line: 9 }];
  const first = recordRound(resultsFolder, createRun([TILL_CLASS], twice), { dispositions: [{ number: 1, to: "designer" }] });

  // when
  const second = recordRound(resultsFolder, createRun([TILL_CLASS]));

  // then
  assert.match(first.findLine("counts:"), /^counts: findings 2 · open 2 · .* · to the designer 2 · /);
  assert.equal(first.loop, "loop\tcontinue\tfirst-round\tthe open count is 2 after the first round");
  assert.match(second.findLine("compared with round 1:"), / vanished 1 \(closed by a fix 1, no fix step 0\)/);
  assert.equal(second.loop, "loop\tpass\topen-count-zero\tno finding is open after round 2");
  assert.equal(second.status, 0);
});

test("should stop with ceiling-reached when the round reaches the ceiling with open findings", () => {
  // given
  const resultsFolder = createResults();

  // when
  const first = recordRound(resultsFolder, createRun([TILL_CLASS], [{ displayName: "Till", scale: "class", check: "S5" }]), { dispositions: [{ number: 1, to: "designer" }], words: ["--ceiling", "1"] });

  // then
  assert.equal(first.loop, "loop\tstop\tceiling-reached\tround 1 reached the ceiling of 1 rounds");
});

test("should stop with closed-finding-returned when a key that a fix closed appears again", () => {
  // given
  const resultsFolder = createResults();
  const tillFinding = { displayName: "Till", scale: "class", check: "S5" };
  recordRound(resultsFolder, createRun([TILL_CLASS], [tillFinding]), { dispositions: [{ number: 1, to: "designer" }] });
  recordRound(resultsFolder, createRun([TILL_CLASS]));

  // when
  const third = recordRound(resultsFolder, createRun([TILL_CLASS], [tillFinding]));

  // then
  assert.equal(third.loop, "loop\tstop\tclosed-finding-returned\ta fix closed S5 on Till in an earlier round, and it appears again");
});

test("should stop with closed-finding-returned before ceiling-reached when both hold", () => {
  // given
  const resultsFolder = createResults();
  const tillFinding = { displayName: "Till", scale: "class", check: "S5" };
  recordRound(resultsFolder, createRun([TILL_CLASS], [tillFinding]), { dispositions: [{ number: 1, to: "designer" }] });
  recordRound(resultsFolder, createRun([TILL_CLASS]));

  // when
  const third = recordRound(resultsFolder, createRun([TILL_CLASS], [tillFinding]), { words: ["--ceiling", "3"] });

  // then
  assert.equal(third.loop, "loop\tstop\tclosed-finding-returned\ta fix closed S5 on Till in an earlier round, and it appears again");
});

test("should stop with closed-finding-returned when the round after a rename by oldName raises the same check on the new name", () => {
  // given
  const resultsFolder = createResults();
  recordRound(resultsFolder, createRun([["Till#printSum", "method"]], [{ displayName: "Till#printSum", scale: "method", check: "S5" }]), { dispositions: [{ number: 1, to: "designer" }] });

  // when
  const second = recordRound(resultsFolder, createRun([["Till#printTotal", "method"]], [{ displayName: "Till#printTotal", scale: "method", check: "S5" }]), { dispositions: [{ number: 1, to: "designer" }] });

  // then
  assert.equal(second.loop, "loop\tstop\tclosed-finding-returned\ta fix closed S5 on Till#printTotal (was Till#printSum) in an earlier round, and it appears again");
});

// The model of the till with a method the change creates, named as given; no oldName can record its rename, because the base never held it.
const writeTillModelWithTheSlipMethod = (resultsFolder, methodName) => {
  const given = createModel();
  given.classes[0].methods.push({ name: methodName, parameters: [{ name: "sale", type: "Sale" }], returns: "Slip" });
  writeJson(path.join(resultsFolder, "design-model.json"), given);
};

test("should follow a rename between rounds by the model of the round before when no oldName can record it", () => {
  // given
  const raisedResults = createResults();
  const notJudgedResults = createResults();
  for (const resultsFolder of [raisedResults, notJudgedResults]) {
    writeTillModelWithTheSlipMethod(resultsFolder, "printReceipt");
    recordRound(resultsFolder, createRun([["Till#printReceipt", "method"]], [{ displayName: "Till#printReceipt", scale: "method", check: "S5" }]), { dispositions: [{ number: 1, to: "designer" }] });
    writeTillModelWithTheSlipMethod(resultsFolder, "printSlip");
  }

  // when
  const raised = recordRound(raisedResults, createRun([["Till#printSlip", "method"]], [{ displayName: "Till#printSlip", scale: "method", check: "S5" }]), { dispositions: [{ number: 1, to: "designer" }] });
  const notJudged = recordRound(notJudgedResults, createRun([TILL_CLASS]));

  // then
  assert.equal(raised.loop, "loop\tstop\tclosed-finding-returned\ta fix closed S5 on Till#printSlip (was Till#printReceipt) in an earlier round, and it appears again");
  assert.deepEqual(raised.lines.filter(line => line.startsWith("defect")), []);
  assert.deepEqual(notJudged.listCodes(), []);
  assert.ok(notJudged.lines.includes("not judged\tclosed by the model\tTill#printReceipt\tS5\trenamed to Till#printSlip in the model"));
});

test("should continue when the round after a rename by oldName raises another check on the new name", () => {
  // given
  const resultsFolder = createResults();
  recordRound(resultsFolder, createRun([["Till#printSum", "method"]], [{ displayName: "Till#printSum", scale: "method", check: "S5" }]), { dispositions: [{ number: 1, to: "designer" }] });

  // when
  const second = recordRound(resultsFolder, createRun([["Till#printTotal", "method"]], [{ displayName: "Till#printTotal", scale: "method", check: "S2" }]), { dispositions: [{ number: 1, to: "designer" }] });

  // then
  assert.equal(second.loop, "loop\tcontinue\topen-findings-remain\tthe open count is 1 after round 2");
});

const LANES = "src/main/java/lanes";
const BOOKING = `${LANES}/booking`;
const SCORING = `${LANES}/scoring`;
const RENTAL = "src/main/java/rental";

// The model of a bowling alley whose Scoreboard class stands in the given folder of the lanes module.
const writeLanesModel = (resultsFolder, scoreboardFolder) => writeJson(path.join(resultsFolder, "design-model.json"), {
  version: 1,
  folders: [
    { path: BOOKING, kind: "modified", innerAbstractions: [{ name: "LaneBooking.java", kind: "modified" }, ...(scoreboardFolder === BOOKING ? [{ name: "Scoreboard.java", kind: "created" }] : [])] },
    { path: SCORING, kind: scoreboardFolder === SCORING ? "created" : "modified", innerAbstractions: scoreboardFolder === SCORING ? [{ name: "Scoreboard.java", kind: "created" }] : [] },
    { path: RENTAL, kind: "modified", innerAbstractions: [{ name: "ShoeRental.java", kind: "modified" }] },
  ],
  classes: [
    { file: `${BOOKING}/LaneBooking.java`, name: "LaneBooking", methods: [{ name: "book" }] },
    { file: `${scoreboardFolder}/Scoreboard.java`, name: "Scoreboard", methods: [{ name: "addFrame" }] },
    { file: `${RENTAL}/ShoeRental.java`, name: "ShoeRental", methods: [{ name: "rent" }] },
  ],
  decisions: {},
});

const createModuleFinding = (folder, check = "S5") => ({ displayName: folder, scale: "module", check });

const LANES_MODULES = [[BOOKING, "module"], [SCORING, "module"], [LANES, "module"], [RENTAL, "module"]];

test("should stop with closed-finding-returned when the round after a move raises the same check on the new folder or on the folder that holds both", () => {
  // given
  const newFolderResults = createResults();
  const sharedFolderResults = createResults();
  for (const resultsFolder of [newFolderResults, sharedFolderResults]) {
    writeLanesModel(resultsFolder, BOOKING);
    recordRound(resultsFolder, createRun(LANES_MODULES, [createModuleFinding(BOOKING)]), { dispositions: [{ number: 1, to: "designer" }] });
    writeLanesModel(resultsFolder, SCORING);
  }

  // when
  const onTheNewFolder = recordRound(newFolderResults, createRun(LANES_MODULES, [createModuleFinding(SCORING)]), { dispositions: [{ number: 1, to: "designer" }] });
  const onTheSharedFolder = recordRound(sharedFolderResults, createRun(LANES_MODULES, [createModuleFinding(LANES)]), { dispositions: [{ number: 1, to: "designer" }] });

  // then
  assert.equal(onTheNewFolder.loop, `loop\tstop\tclosed-finding-returned\ta fix closed S5 on ${SCORING} (was ${BOOKING}) in an earlier round, and it appears again`);
  assert.equal(onTheSharedFolder.loop, `loop\tstop\tclosed-finding-returned\ta fix closed S5 on ${LANES} (was ${BOOKING}) in an earlier round, and it appears again`);
});

test("should stop with closed-finding-returned when a moved class moves back and the round raises the same check on its first folder", () => {
  // given
  const resultsFolder = createResults();
  writeLanesModel(resultsFolder, BOOKING);
  recordRound(resultsFolder, createRun(LANES_MODULES, [createModuleFinding(BOOKING)]), { dispositions: [{ number: 1, to: "designer" }] });
  writeLanesModel(resultsFolder, SCORING);
  recordRound(resultsFolder, createRun([[SCORING, "module"], [RENTAL, "module"]], [createModuleFinding(SCORING), createModuleFinding(RENTAL)]), { dispositions: [{ number: 1, to: "designer" }, { number: 2, reason: "fix apart", says: "the rental module waits for the shoe sizes" }] });
  writeLanesModel(resultsFolder, BOOKING);

  // when
  const third = recordRound(resultsFolder, createRun([[BOOKING, "module"], [RENTAL, "module"]], [createModuleFinding(BOOKING), createModuleFinding(RENTAL)]), { dispositions: [{ number: 1, to: "designer" }] });

  // then
  assert.equal(third.loop, `loop\tstop\tclosed-finding-returned\ta fix closed S5 on ${BOOKING} (was ${SCORING}) in an earlier round, and it appears again`);
});

test("should stop with no-lower-count and no return when the round after a move raises the same check on a folder the move did not touch", () => {
  // given
  const resultsFolder = createResults();
  writeLanesModel(resultsFolder, BOOKING);
  recordRound(resultsFolder, createRun(LANES_MODULES, [createModuleFinding(BOOKING)]), { dispositions: [{ number: 1, to: "designer" }] });
  writeLanesModel(resultsFolder, SCORING);

  // when
  const second = recordRound(resultsFolder, createRun(LANES_MODULES, [createModuleFinding(RENTAL)]), { dispositions: [{ number: 1, to: "designer" }] });

  // then
  assert.equal(second.loop, "loop\tstop\tno-lower-count\tthe open count on keys judged in both rounds stayed at 1");
});

test("should send a display name back once and stop with open-after-designer when it is open in the round after", () => {
  // given
  const resultsFolder = createResults();
  recordRound(resultsFolder, createRun([TILL_CLASS], [{ displayName: "Till", scale: "class", check: "S5" }]), { dispositions: [{ number: 1, to: "designer" }] });
  const second = recordRound(resultsFolder, createRun([TILL_CLASS], [{ displayName: "Till", scale: "class", check: "S2" }]), { dispositions: [{ number: 1, to: "designer" }] });

  // when
  const third = recordRound(resultsFolder, createRun([TILL_CLASS], [{ displayName: "Till", scale: "class", check: "S2" }]), { dispositions: [{ number: 1, to: "designer" }] });

  // then
  assert.deepEqual(second.lines.filter(line => line.startsWith("send\t")), ["send\tdesigner\tTill\topen in rounds 1 and 2: S5, S2; 1 design problem"]);
  assert.deepEqual(third.lines.filter(line => line.startsWith("send\t")), []);
  assert.equal(third.loop, "loop\tstop\topen-after-designer\tTill went back to the designer in round 2 and is open again");
});

test("should stop with no-lower-count when the open count on keys judged in both rounds stays the same", () => {
  // given
  const resultsFolder = createResults();
  const tillFinding = { displayName: "Till", scale: "class", check: "S5" };
  recordRound(resultsFolder, createRun([TILL_CLASS], [tillFinding]), { dispositions: [{ number: 1, to: "designer" }] });

  // when
  const second = recordRound(resultsFolder, createRun([TILL_CLASS], [tillFinding]));

  // then
  assert.equal(second.findLine("open on keys judged in both rounds:"), "open on keys judged in both rounds: 1 then 1");
  assert.equal(second.loop, "loop\tstop\tno-lower-count\tthe open count on keys judged in both rounds stayed at 1");
});

test("should continue with open-findings-remain and print each defect of the dispositions when the dispositions break their rules", () => {
  // given
  const resultsFolder = createResults();
  const findings = [
    { displayName: SHOP, scale: "module", check: "S5" },
    { displayName: "Till", scale: "class", check: "S5" },
    { displayName: "Till", scale: "class", check: "S2" },
    { displayName: "Basket", scale: "class", check: "S5" },
    { displayName: "Shelf", scale: "class", check: "S2" },
    { displayName: "Counter", scale: "class", check: "S5" },
    { displayName: "Drawer", scale: "class", check: "S5" },
  ];
  const dispositions = [
    { number: 1, to: "writer" },
    { number: 2, check: "S5", reason: "the designer disagrees", says: "it reads well" },
    { number: 2, check: "S2", reason: "project convention", says: "the project names it so" },
    { number: 3, reason: "fix apart", says: "the fix reaches the shelf module" },
    { number: 4, question: "open-one" },
    { number: 6, question: "paper-size" },
    { number: 9, to: "designer" },
  ];

  // when
  const round = recordRound(resultsFolder, createRun([[SHOP, "module"], TILL_CLASS, BASKET_CLASS]), { dispositions, words: ["--autonomous"] });
  const roundWithFindings = recordRound(resultsFolder, createRun([[SHOP, "module"], TILL_CLASS, BASKET_CLASS], findings), { dispositions, words: ["--autonomous", "--round", "1"] });

  // then
  assert.equal(round.status, 1);
  assert.deepEqual(roundWithFindings.listCodes().sort(), [
    "disposition-missing",
    "disposition-not-autonomous",
    "disposition-number-unknown",
    "disposition-reason-outside-list",
    "placement-finding-to-writer",
    "project-convention-on-a-book-rule",
    "question-unanswered",
  ]);
  assert.match(roundWithFindings.findLine("counts:"), /^counts: findings 7 · open 2 · with a reason 3 · closed by an answer 2 · carried 0 · to the designer 0 · to the writers 1 · /);
  assert.equal(roundWithFindings.status, 1);
});

test("should write the round again in place when --round names the last round", () => {
  // given
  const resultsFolder = createResults();
  const run = createRun([TILL_CLASS], [{ displayName: "Till", scale: "class", check: "S5" }]);
  const withoutDispositions = recordRound(resultsFolder, run);

  // when
  const rewritten = recordRound(resultsFolder, run, { dispositions: [{ number: 1, to: "writer" }], words: ["--round", "1"] });

  // then
  assert.deepEqual(withoutDispositions.listCodes(), ["disposition-missing"]);
  assert.equal(rewritten.status, 0);
  assert.deepEqual(fs.readdirSync(path.join(resultsFolder, "rounds")), ["1"]);
  const dispositions = JSON.parse(fs.readFileSync(path.join(resultsFolder, "rounds/1/dispositions.json"), "utf8"));
  assert.deepEqual(dispositions.map(disposition => [disposition.to, disposition.group]), [["writer", 1]]);
});

test("should exit 2 when --round skips a round, a disposition holds 2 endings or the run holds no review.sarif", () => {
  // given
  const resultsFolder = createResults();
  const run = createRun([TILL_CLASS], [{ displayName: "Till", scale: "class", check: "S5" }]);
  const runWithNoSarif = createRun([TILL_CLASS]);
  fs.rmSync(path.join(runWithNoSarif, "review.sarif"));

  // when
  const skipped = recordRound(resultsFolder, run, { words: ["--round", "3"] });
  const twoEndings = recordRound(resultsFolder, run, { dispositions: [{ number: 1, to: "designer", question: "paper-size" }] });
  const noSarif = recordRound(resultsFolder, runWithNoSarif);
  const noFindings = recordRound(resultsFolder, runWithNoSarif, { words: ["--no-findings"] });

  // then
  assert.deepEqual([skipped.status, twoEndings.status, noSarif.status], [2, 2, 2]);
  assert.match(noFindings.findLine("counts:"), /^counts: findings 0 · open 0 /);
  assert.equal(noFindings.status, 0);
});

test("should keep a sent key still open while no round judges it and close it when a later round judges it clean", () => {
  // given
  const resultsFolder = createResults();
  recordRound(resultsFolder, createRun([["Till#ringUp", "method"]], [{ displayName: "Till#ringUp", scale: "method", check: "S2" }]), { dispositions: [{ number: 1, to: "designer" }] });

  // when
  const second = recordRound(resultsFolder, createRun([TILL_CLASS]));
  const third = recordRound(resultsFolder, createRun([["Till#ringUp", "method"]]));

  // then
  assert.ok(second.lines.includes("not judged\tstill open\tTill#ringUp\tS2\tno review judged it since round 1"));
  assert.match(second.findLine("counts:"), / open 1 · .* · still open, not judged 1$/);
  assert.equal(second.loop, "loop\tcontinue\topen-findings-remain\tthe open count is 1 after round 2");
  assert.equal(third.loop, "loop\tpass\topen-count-zero\tno finding is open after round 3");
});

test("should close a still-open key by the model when the model removed or renamed its abstraction, and keep the new key open until a round judges it", () => {
  // given
  const resultsFolder = createResults();
  const findings = [{ displayName: "Till#voidSale", scale: "method", check: "S2" }, { displayName: "Till#printSum", scale: "method", check: "S5" }];
  recordRound(resultsFolder, createRun([["Till#voidSale", "method"], ["Till#printSum", "method"]], findings), { dispositions: [{ number: 1, to: "designer" }, { number: 2, to: "designer" }] });

  // when
  const second = recordRound(resultsFolder, createRun([TILL_CLASS]));
  const third = recordRound(resultsFolder, createRun([["Till#printTotal", "method"]]));

  // then
  assert.ok(second.lines.includes("not judged\tclosed by the model\tTill#voidSale\tS2\tremoved from the model"));
  assert.ok(second.lines.includes("not judged\tclosed by the model\tTill#printSum\tS5\trenamed to Till#printTotal in the model"));
  assert.ok(second.lines.includes("not judged\tstill open\tTill#printTotal\tS5\trenamed from Till#printSum; no review judged it since round 1"));
  assert.match(second.findLine("compared with round 1:"), /not judged again 2 \(still open 0, closed by the model 2\)/);
  assert.equal(second.loop, "loop\tcontinue\topen-findings-remain\tthe open count is 1 after round 2");
  assert.equal(third.loop, "loop\tpass\topen-count-zero\tno finding is open after round 3");
});

test("should close a still-open key by the model when the removedClasses of the inner abstraction of a file lists its class", () => {
  // given
  const resultsFolder = createResults();
  recordRound(resultsFolder, createRun([["Receipt", "class"]], [{ displayName: "Receipt", scale: "class", check: "S5" }]), { dispositions: [{ number: 1, to: "designer" }] });

  // when
  const second = recordRound(resultsFolder, createRun([TILL_CLASS]));

  // then
  assert.ok(second.lines.includes("not judged\tclosed by the model\tReceipt\tS5\tremoved from the model"));
  assert.deepEqual(second.listCodes(), []);
  assert.equal(second.loop, "loop\tpass\topen-count-zero\tno finding is open after round 2");
});

test("should print open-key-absent-from-model and keep the key open when the model neither holds its abstraction nor lists it as removed or renamed", () => {
  // given
  const resultsFolder = createResults();
  recordRound(resultsFolder, createRun([["Till#refund", "method"]], [{ displayName: "Till#refund", scale: "method", check: "S2" }]), { dispositions: [{ number: 1, to: "designer" }] });

  // when
  const second = recordRound(resultsFolder, createRun([TILL_CLASS]));

  // then
  assert.ok(second.lines.includes("not judged\tstill open\tTill#refund\tS2\tno review judged it since round 1"));
  assert.deepEqual(second.lines.filter(line => line.startsWith("defect\t")), ["defect\topen-key-absent-from-model\tTill#refund\tS2 is still open, and the model neither holds Till#refund nor lists it as removed or as the old name or old path of another abstraction; record the removal or the rename in the model, or give it a reason class"]);
  assert.equal(second.loop, "loop\tcontinue\topen-findings-remain\tthe open count is 1 after round 2");
  assert.equal(second.status, 1);
});

test("should print open-finding-on-unchanged-abstraction and keep the key open when the model marks its abstraction unchanged", () => {
  // given
  const resultsFolder = createResults();
  recordRound(resultsFolder, createRun([["Shelf#stock", "method"]], [{ displayName: "Shelf#stock", scale: "method", check: "S2" }]), { dispositions: [{ number: 1, to: "designer" }] });

  // when
  const second = recordRound(resultsFolder, createRun([TILL_CLASS]));

  // then
  assert.deepEqual(second.listCodes(), ["open-finding-on-unchanged-abstraction"]);
  assert.match(second.findLine("counts:"), / open 1 · /);
  assert.equal(second.status, 1);
});

test("should leave a method finding out of the open count when its class is named by no entry and no exit of the model", () => {
  // given
  const resultsFolder = createResults();

  // when
  const round = recordRound(resultsFolder, createRun([["Basket#add", "method"]], [{ displayName: "Basket#add", scale: "method", check: "S2" }]));

  // then
  assert.match(round.findLine("counts:"), /^counts: findings 1 · open 0 · /);
  assert.equal(round.loop, "loop\tpass\topen-count-zero\tno finding is open after round 1");
});

test("should print the dollars of the round and the sum so far when --dollars is given", () => {
  // given
  const resultsFolder = createResults();
  recordRound(resultsFolder, createRun([TILL_CLASS], [{ displayName: "Till", scale: "class", check: "S5" }]), { dispositions: [{ number: 1, to: "designer" }], words: ["--dollars", "1.5"] });

  // when
  const second = recordRound(resultsFolder, createRun([TILL_CLASS]), { words: ["--dollars", "0.25"] });

  // then
  assert.equal(second.findLine("dollars:"), "dollars: this round 0.25 · so far 1.75");
});

// The fixture repository of the git cases: the base, round 1 at the head of the writers, and round 2 after fixes that move Shelf and create Basket.
const createRepositoryWithFixes = () => {
  const repositoryRoot = createTemporaryFolder("design-round-repository-");
  const git = (...words) => spawnSync("git", ["-c", "user.name=Shop Clerk", "-c", "user.email=clerk@shop.example", ...words], { cwd: repositoryRoot, encoding: "utf8" });
  const writeFile = (file, text) => {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  };
  const shelfText = "package shop;\n\npublic class Shelf {\n  public int stock() {\n    return 1;\n  }\n}\n";
  writeFile(`${SHOP}/Till.java`, "package shop;\n\npublic class Till {\n}\n");
  writeFile(`${SHOP}/Shelf.java`, shelfText);
  git("init", "-q");
  git("add", "-A");
  git("commit", "-q", "-m", "the shop before the change");
  const baseCommit = git("rev-parse", "HEAD").stdout.trim();
  writeFile(`${SHOP}/Till.java`, "package shop;\n\npublic class Till {\n  public int ringUp(int amount) {\n    return amount;\n  }\n}\n");
  git("commit", "-q", "-a", "-m", "the writers of round 1");
  const moveShelfAndCreateBasket = () => {
    git("mv", `${SHOP}/Shelf.java`, `${SHOP}/Rack.java`);
    writeFile(`${SHOP}/Basket.java`, "package shop;\n\npublic class Basket {\n}\n");
    git("add", "-A");
    git("commit", "-q", "-m", "the fixes of round 1");
  };
  return { repositoryRoot, baseCommit, moveShelfAndCreateBasket };
};

test("should stop with new-findings-on-fix-created-code and list the added and renamed files when most appeared findings stand on files the fixes created", () => {
  // given
  const { repositoryRoot, baseCommit, moveShelfAndCreateBasket } = createRepositoryWithFixes();
  const resultsFolder = createResults();
  fs.writeFileSync(path.join(resultsFolder, "base-commit.txt"), `${baseCommit}\n`);
  const words = ["--repo", repositoryRoot];
  const first = recordRound(resultsFolder, createRun([TILL_CLASS], [{ displayName: "Till", scale: "class", check: "S5" }]), { dispositions: [{ number: 1, to: "designer" }], words });
  moveShelfAndCreateBasket();

  // when
  const second = recordRound(resultsFolder, createRun([TILL_CLASS, BASKET_CLASS], [{ displayName: "Basket", scale: "class", check: "S5" }]), { words });

  // then
  assert.equal(first.findLine("fix-created files:"), "fix-created files: none, first round");
  assert.equal(second.findLine("fix-created files:"), "fix-created files: 2 · appeared findings on them 1 of 1 (100 percent)");
  assert.equal(second.loop, "loop\tstop\tnew-findings-on-fix-created-code\t1 of 1 appeared findings stand on fix-created files");
  assert.ok(fs.existsSync(path.join(resultsFolder, "rounds/2/head-commit.txt")));
});

test("should print outside-the-change-but-changed when a finding left outside the change stands on a line the change changed", () => {
  // given
  const { repositoryRoot, baseCommit } = createRepositoryWithFixes();
  const resultsFolder = createResults();
  fs.writeFileSync(path.join(resultsFolder, "base-commit.txt"), `${baseCommit}\n`);
  const findings = [{ displayName: "Till", scale: "class", check: "S5", line: 4 }, { displayName: "Shelf", scale: "class", check: "S2", line: 4 }];
  const dispositions = [{ number: 1, reason: "outside the change", says: "the till stays" }, { number: 2, reason: "outside the change", says: "the shelf stays" }];

  // when
  const round = recordRound(resultsFolder, createRun([TILL_CLASS, ["Shelf", "class"]], findings), { dispositions, words: ["--repo", repositoryRoot] });

  // then
  assert.deepEqual(round.lines.filter(line => line.startsWith("defect\t")), [`defect\toutside-the-change-but-changed\tTill\titem 1 is left as outside the change, and the change since the base commit changed ${SHOP}/Till.java:4`]);
});

test("should judge only the classes under the given folder when the plan command takes --scales class --paths", () => {
  // given
  const { repositoryRoot, baseCommit, moveShelfAndCreateBasket } = createRepositoryWithFixes();
  moveShelfAndCreateBasket();
  const runFolder = path.join(createTemporaryFolder("design-round-class-check-"), "run");
  const runReview = (command, ...words) => spawnSync(process.execPath, [RUN_REVIEW, command, "--run", runFolder, ...words], { encoding: "utf8" });

  // when
  const extracted = runReview("extract", "--repo", repositoryRoot, "--range", `${baseCommit}..HEAD`);
  const planned = runReview("plan", "--scales", "class", "--paths", `${SHOP}/Basket.java,${SHOP}/Till.java`);

  // then
  assert.equal(extracted.status, 0, extracted.stderr);
  assert.equal(planned.status, 0, planned.stderr);
  const [{ judgeCalls }, { abstractions }] = ["run-facts.json", "abstractions.json"].map(file => JSON.parse(fs.readFileSync(path.join(runFolder, file), "utf8")));
  const judgedNames = judgeCalls.flatMap(({ target: { ids } }) => ids).map(id => abstractions.find(abstraction => abstraction.id === id)).map(({ name, scale }) => `${name} ${scale}`);
  assert.deepEqual([...new Set(judgedNames)].sort(), ["Basket class", "Till class"]);
});

const replayFeatureF = resultsFolder => {
  const model = path.join(FEATURE_F, "design-model.json");
  for (const shapeRun of [1, 2, 3]) recordRound(resultsFolder, path.join(FEATURE_F, `shape-run-${shapeRun}`), { model: false, dispositions: JSON.parse(fs.readFileSync(path.join(FEATURE_F, `shape-run-${shapeRun}`, "dispositions.json"), "utf8")), words: ["--model", model, "--autonomous"] });
  recordRound(resultsFolder, path.join(FEATURE_F, "shape-run-4"), { model: false, words: ["--model", model, "--autonomous", "--no-findings"] });
  return model;
};

test("should stop the review after the writers of feature F with closed-finding-returned when it raises again a key that an answer closed", () => {
  // given
  const resultsFolder = createTemporaryFolder("design-round-feature-f-");
  const model = replayFeatureF(resultsFolder);

  // when
  const fifth = recordRound(resultsFolder, path.join(FEATURE_F, "review-1"), { model: false, words: ["--model", model, "--autonomous"] });

  // then
  assert.equal(fifth.findLine("counts:"), "counts: findings 3 · open 8 · with a reason 0 · closed by an answer 0 · carried 0 · to the designer 0 · to the writers 0 · still open, not judged 5");
  assert.deepEqual(fifth.listCodes(), ["open-key-absent-from-model", "open-key-absent-from-model", "open-finding-on-unchanged-abstraction", "open-key-absent-from-model", "open-key-absent-from-model"]);
  assert.equal(fifth.loop, "loop\tstop\tclosed-finding-returned\tan answer closed S5 on PlaceOrderRequest in an earlier round, and it appears again");
  assert.equal(fifth.status, 1);
});

test("should stop with closed-finding-returned when a round raises again a key that an answered question closed", () => {
  // given
  const resultsFolder = createResults();
  const tillFinding = { displayName: "Till", scale: "class", check: "S5" };
  recordRound(resultsFolder, createRun([TILL_CLASS], [tillFinding]), { dispositions: [{ number: 1, question: "paper-size" }] });

  // when
  const second = recordRound(resultsFolder, createRun([TILL_CLASS], [tillFinding]));

  // then
  assert.match(second.findLine("counts:"), / · carried 0 · /);
  assert.equal(second.loop, "loop\tstop\tclosed-finding-returned\tan answer closed S5 on Till in an earlier round, and it appears again");
});

test("should print the files whose every finding key holds a reason class on the exclude line, and keep a file with an open key in the review", () => {
  // given
  const resultsFolder = createResults();
  const findings = [{ displayName: "Basket", scale: "class", check: "S2" }, { displayName: "Till", scale: "class", check: "S5" }];

  // when
  const first = recordRound(resultsFolder, createRun([TILL_CLASS, BASKET_CLASS], findings), { dispositions: [{ number: 1, reason: "outside the change", says: "the basket name predates the change" }, { number: 2, to: "designer" }] });

  // then
  assert.ok(first.lines.includes(`exclude\t${SHOP}/Basket.java`));
  assert.equal(first.lines[first.lines.length - 2], `exclude\t${SHOP}/Basket.java`);
});

// 1 run folder whose review.md holds the given item heads, for a review that prints 1 class in 2 sections or a name in backticks.
const createRunWithTheHeads = (judged, findings, heads) => {
  const runFolder = createRun(judged, findings);
  fs.writeFileSync(path.join(runFolder, "review.md"), `# Review\n\n${heads.join("\n\n")}\n`);
  return runFolder;
};

test("should give 2 findings of 2 checks on 1 class 2 item numbers when review.md prints the class in 2 sections", () => {
  // given
  const resultsFolder = createResults();
  const findings = [{ displayName: "Till", scale: "class", check: "S5" }, { displayName: "Basket", scale: "class", check: "S2" }, { displayName: "Till", scale: "class", check: "P2" }];
  const runFolder = createRunWithTheHeads([TILL_CLASS, BASKET_CLASS], findings, ["1. Class `Till`\n   - Unnamed Part Failure: S5 on Till.", "2. Class `Basket`\n   - Prediction Failure: S2 on Basket.", "3. Class `Till`\n   - Repeated Retrieval: P2 on Till."]);

  // when
  const first = recordRound(resultsFolder, runFolder, { dispositions: [{ number: 1, to: "designer" }, { number: 2, to: "designer" }, { number: 3, to: "writer" }] });

  // then
  assert.deepEqual(first.listCodes(), []);
  const dispositions = JSON.parse(fs.readFileSync(path.join(resultsFolder, "rounds/1/dispositions.json"), "utf8"));
  assert.deepEqual(dispositions.map(disposition => [disposition.number, disposition.check]), [[1, "S5"], [2, "S2"], [3, "P2"]]);
});

test("should number the items of test methods whose names hold backticks when review.md prints a Kotlin test name", () => {
  // given
  const resultsFolder = createResults();
  const wholeName = "TillTest#fun `should print the total when the sale is paid`";
  const cutName = "TillTest#fun `should print a slip when the paper is lo";
  const findings = [{ displayName: wholeName, scale: "method", check: "S2", testCode: true }, { displayName: cutName, scale: "method", check: "S2", testCode: true }];
  const heads = ["1. Method `fun `should print the total when the sale is paid`` in `TillTest`\n   - Prediction Failure: S2 on the whole name.", "2. Method `fun `should print a slip when the paper is lo` in `TillTest` · existing code\n   - Prediction Failure: S2 on the cut name."];
  const runFolder = createRunWithTheHeads([[wholeName, "method"], [cutName, "method"]], findings, heads);

  // when
  const first = recordRound(resultsFolder, runFolder, { dispositions: [{ number: 1, to: "writer" }, { number: 2, to: "writer" }] });

  // then
  assert.deepEqual(first.listCodes(), []);
  const dispositions = JSON.parse(fs.readFileSync(path.join(resultsFolder, "rounds/1/dispositions.json"), "utf8"));
  assert.deepEqual(dispositions.map(disposition => [disposition.number, disposition.displayName, disposition.file]), [[1, wholeName, `${SHOP}/TillTest.java`], [2, cutName, `${SHOP}/TillTest.java`]]);
});

// The model of the till with a field that the change creates under the given name, which no oldName can record.
const writeTillModelWithTheWidthField = (resultsFolder, fieldName) => {
  const given = createModel();
  given.classes[0].fields = [{ name: fieldName, type: "int" }];
  writeJson(path.join(resultsFolder, "design-model.json"), given);
};

test("should close a still-open key by the model when the dispositions of the round give the rename of a field the base never held", () => {
  // given
  const resultsFolder = createResults();
  writeTillModelWithTheWidthField(resultsFolder, "slipWidth");
  recordRound(resultsFolder, createRun([["Till#paperWidth", "variable"]], [{ displayName: "Till#paperWidth", scale: "variable", check: "S2" }]), { dispositions: [{ number: 1, to: "designer" }] });

  // when
  const second = recordRound(resultsFolder, createRun([TILL_CLASS]), { dispositions: [{ renamedFrom: "Till#paperWidth", displayName: "Till#slipWidth" }] });

  // then
  assert.deepEqual(second.listCodes(), []);
  assert.ok(second.lines.includes("not judged\tclosed by the model\tTill#paperWidth\tS2\trenamed to Till#slipWidth in the model"));
  assert.ok(second.lines.includes("not judged\tstill open\tTill#slipWidth\tS2\trenamed from Till#paperWidth; no review judged it since round 1"));
});

test("should print renamed-key-unknown and renamed-name-absent-from-model when a given rename names no earlier key or a name the model does not hold", () => {
  // given
  const resultsFolder = createResults();
  writeTillModelWithTheWidthField(resultsFolder, "slipWidth");
  recordRound(resultsFolder, createRun([["Till#paperWidth", "variable"]], [{ displayName: "Till#paperWidth", scale: "variable", check: "S2" }]), { dispositions: [{ number: 1, to: "designer" }] });

  // when
  const second = recordRound(resultsFolder, createRun([TILL_CLASS]), { dispositions: [{ renamedFrom: "Till#rollWidth", displayName: "Till#slipWidth" }, { renamedFrom: "Till#paperWidth", displayName: "Till#printWidth" }] });

  // then
  assert.deepEqual(second.listCodes().slice(0, 2), ["renamed-key-unknown", "renamed-name-absent-from-model"]);
  assert.equal(second.status, 1);
});
