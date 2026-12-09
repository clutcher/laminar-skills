import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { PossibleFindings } = await import(path.join(scripts, "review/merge/returns/PossibleFindings.mjs"));
const { addTheApplicationsOfTheirPlaces } = await import(path.join(scripts, "review/merge/MergeStep.mjs"));
const { formatItem } = await import(path.join(scripts, "review/render/sections/ItemText.mjs"));

const APPLICATION_ROOTS = ["ferry/pom.xml", "harbor/pom.xml"];

const HARBOR_TIDES = "harbor/src/main/java/com/example/harbor/tides/TideTable.java";
const FERRY_TIDES = "ferry/src/main/java/com/example/ferry/tides/TideTable.java";
const FERRY_BERTHS = "ferry/src/main/java/com/example/ferry/berths/BerthPlan.java";

const DECLARATIONS = [
  { path: HARBOR_TIDES, from: 5, to: 30, displayName: "TideTable", scale: "CLASS" },
  { path: HARBOR_TIDES, from: 12, to: 18, displayName: "TideTable#highWaterAt", scale: "METHOD" },
  { path: HARBOR_TIDES, from: 20, to: 26, displayName: "TideTable#lowWaterAt", scale: "METHOD" },
  { path: FERRY_TIDES, from: 5, to: 30, displayName: "TideTable", scale: "CLASS" },
  { path: FERRY_TIDES, from: 12, to: 18, displayName: "TideTable#highWaterAt", scale: "METHOD" },
  { path: FERRY_BERTHS, from: 3, to: 40, displayName: "BerthPlan", scale: "CLASS" },
  { path: FERRY_BERTHS, from: 9, to: 15, displayName: "BerthPlan#nextFreeBerth", scale: "METHOD" },
];

const ON_HIGH_WATER = {
  id: "U4", track: "DECISION", judgeType: "judge-simplicity-decision", scale: "METHOD",
  path: HARBOR_TIDES, lines: { from: 12, to: 18 }, name: "highWaterAt", displayName: "TideTable#highWaterAt", enclosing: "TideTable",
};

const runFolderWith = findings => {
  const runFolder = createTemporaryFolder("laminar-also-in-test-");
  fs.writeFileSync(path.join(runFolder, "prepare.json"), JSON.stringify({ mode: "PATCH", codeUnderReview: [ON_HIGH_WATER] }));
  fs.writeFileSync(path.join(runFolder, "review-abstractions.json"), JSON.stringify({ abstractionsOfTheChange: DECLARATIONS }));
  const findingsFile = path.join(runFolder, "possible-findings.json");
  fs.writeFileSync(findingsFile, JSON.stringify({ findings }));
  return { runFolder, findingsFile };
};

const decisionFindingWith = places => ({
  codeUnderReviewId: "U4", check: "S1", confidence: "low",
  summary: "the harbor finds high water by its own offset table",
  evidence: [{ file: HARBOR_TIDES, lines: [14] }],
  places: places.map(([file, line]) => ({ file, lines: [line], sameDecision: true })),
});

const alsoAtOf = places => {
  const { runFolder, findingsFile } = runFolderWith([decisionFindingWith(places)]);
  try {
    return new PossibleFindings(runFolder, { findings: findingsFile }).buildThePossibleFindings()[0].alsoAt;
  } finally {
    fs.rmSync(runFolder, { recursive: true, force: true });
  }
};

test("should keep a copy in another file when its declaration has the same name as the judged method", () => {
  // given
  const places = [[FERRY_TIDES, 14]];

  // when
  const alsoAt = alsoAtOf(places);

  // then
  assert.deepEqual(alsoAt, [{ file: FERRY_TIDES, line: 14, displayName: "TideTable#highWaterAt" }]);
});

test("should still leave out a place that sits in the judged method itself or in its own file under its own name", () => {
  // given
  const places = [[HARBOR_TIDES, 16], [HARBOR_TIDES, 13]];

  // when
  const alsoAt = alsoAtOf(places);

  // then
  assert.deepEqual(alsoAt, []);
});

test("should name a place under another declaration by that declaration alone, as before", () => {
  // given
  const places = [[FERRY_BERTHS, 11], [HARBOR_TIDES, 22]];

  // when
  const alsoAt = alsoAtOf(places);

  // then
  assert.deepEqual(alsoAt.map(place => place.displayName), ["BerthPlan#nextFreeBerth", "TideTable#lowWaterAt"]);
});

const renderedAlsoInOf = alsoAt => {
  const finding = { ...decisionFindingWith([]), file: HARBOR_TIDES, line: 14, displayName: "TideTable#highWaterAt", scale: "METHOD", abstraction: { enclosing: "TideTable", name: "highWaterAt" }, alsoAt };
  const [group] = addTheApplicationsOfTheirPlaces([{ possibleFindings: [finding] }], APPLICATION_ROOTS);
  return formatItem(group.possibleFindings, 1).split("\n").find(line => line.includes("Also in"));
};

test("should tell a same-named copy apart by its application in the Also in line", () => {
  // given
  const alsoAt = [
    { file: FERRY_TIDES, line: 14, displayName: "TideTable#highWaterAt" },
    { file: FERRY_BERTHS, line: 11, displayName: "BerthPlan#nextFreeBerth" },
  ];

  // when
  const alsoIn = renderedAlsoInOf(alsoAt);

  // then
  assert.equal(alsoIn.trim(), "- Also in `TideTable#highWaterAt` in application `ferry`; `BerthPlan#nextFreeBerth`.");
});

test("should tell a same-named copy apart by its file when it sits in the application of the judged method", () => {
  // given
  const harborCopy = "harbor/src/main/java/com/example/harbor/legacy/TideTable.java";
  const alsoAt = [{ file: harborCopy, line: 14, displayName: "TideTable#highWaterAt" }];

  // when
  const alsoIn = renderedAlsoInOf(alsoAt);

  // then
  assert.equal(alsoIn.trim(), `- Also in \`TideTable#highWaterAt\` in \`${harborCopy}\`.`);
});
