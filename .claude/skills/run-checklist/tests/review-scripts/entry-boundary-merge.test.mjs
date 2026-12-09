import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { MergeStep } = await import(path.join(scripts, "review/merge/MergeStep.mjs"));
const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));
const { formatEntryBoundaryText } = await import(path.join(scripts, "review/prepare/relations/EntryBoundaryText.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));

const SCHEMA = "fleet-api/src/main/resources/graphql/fleet.graphqls";
const BIKE_FIELDS = "fleet-api/src/main/java/org/bikes/fleet/web/BikeFields.java";
const BIKE_QUERY = "rider-web/src/bike/bikeQuery.graphql";
const BIKE_CARD = "rider-web/src/bike/BikeCard.tsx";

const folders = [];

test.after(() => { for (const folder of folders) fs.rmSync(folder, { recursive: true, force: true }); });

const numbered = (from, texts) => texts.map((text, offset) => ({ line: from + offset, text }));

const THE_SCHEMA_LINES = numbered(1, ["type Query {", "  bike(id: ID!): Bike", "}", "", "type Bike {", "  model: String!", "  accessories: [Accessory!]!", "  frameClass: String", "}"]);

const THE_ACCESSORIES_FILL = numbered(12, ["    public List<Accessory> accessories(Bike bike) {", "        if (!\"ALP\".equals(bike.station().regionCode())) {", "            return List.of();", "        }", "        return catalogue.accessoriesFor(bike.id());", "    }"]);

const THE_CARD_LINES = numbered(4, ["export function BikeCard({ bike }) {", "  const isCargo = bike.frameClass === CARGO_FRAME;", "  const showsAccessories = bike.station.regionCode === ALPINE_REGION;", "  return <BikeView bike={bike} cargo={isCargo} accessories={showsAccessories} />;"]);

const aCallerPlace = (filePath, line, lines, displayName, decision) => ({ path: filePath, line, text: lines.find(numberedLine => numberedLine.line === line).text, displayName, decision, lines });

const aField = (name, line, given) => ({
  kind: "GraphQL field", application: "fleet-api", displayName: `fleet-api:Bike#${name}`, name,
  enclosingType: { displayName: "fleet-api:Bike", name: "Bike", path: SCHEMA, line: 5 },
  path: SCHEMA, line, to: line, changeKind: "CREATED", lines: THE_SCHEMA_LINES.filter(schemaLine => schemaLine.line === line),
  sameNameOnOtherTypes: [], fills: [], notSearched: "", stopped: [], abstractionIds: ["A1"], ...given,
});

const THE_ACCESSORIES = aField("accessories", 7, {
  fills: [{ displayName: "BikeFields#accessories", path: BIKE_FIELDS, from: 12, to: 17, lines: THE_ACCESSORIES_FILL }],
  callers: [{ application: "rider-web", reached: [aCallerPlace(BIKE_QUERY, 6, numbered(6, ["    accessories { label }"]), "", false)], readPlaces: [aCallerPlace(BIKE_CARD, 6, THE_CARD_LINES, "BikeCard", true)] }],
});

const THE_FRAME_CLASS = aField("frameClass", 8, {
  callers: [{ application: "rider-web", reached: [aCallerPlace(BIKE_QUERY, 5, numbered(5, ["    frameClass"]), "", false)], readPlaces: [aCallerPlace(BIKE_CARD, 5, THE_CARD_LINES, "BikeCard", true)] }],
});

const THE_ENTRY_BOUNDARY_CALL = {
  id: "U1", abstractionId: `entry:${SCHEMA}:5`, displayName: "fleet-api:Bike", name: "Bike", scale: "CLASS", track: "ENTRY_BOUNDARY", judgeType: "judge-design-entry-boundary",
  checks: [{ id: "S1", name: "Incomplete Mental Model", fields: [] }, { id: "CP1", name: "Exclude Illegal States", fields: [] }],
  isTest: false, path: SCHEMA, lines: { from: 5, to: 5 }, slice: null, kind: "GraphQL field", application: "fleet-api", callerApplications: ["rider-web"],
  abstractionIds: ["A1"], boundaries: [THE_ACCESSORIES, THE_FRAME_CLASS],
};

const THE_PREVENTION_CALL = {
  id: "U2", abstractionId: "A1", displayName: "fleet-api:Bike", name: "fleet-api:Bike", enclosing: "", scale: "CLASS", track: "PREVENTION", judgeType: "judge-correctness-prevention",
  checks: [{ id: "CP1", name: "Exclude Illegal States", fields: ["encodesCaseAsPrimitiveOrFallback"] }],
  isTest: false, path: SCHEMA, lines: { from: 5, to: 9 },
  slice: { sections: [{ section: "ownLines", lines: THE_SCHEMA_LINES.map(schemaLine => `${schemaLine.line}: ${schemaLine.text}`) }] },
};

const THE_DECISION_CALL = {
  id: "U3", abstractionId: "A2", displayName: "BikeFields#accessories", name: "accessories", enclosing: "BikeFields", scale: "METHOD", track: "DECISION", judgeType: "judge-simplicity-decision",
  checks: [{ id: "S1", name: "Incomplete Mental Model", fields: [] }],
  isTest: false, path: BIKE_FIELDS, lines: { from: 12, to: 17 },
  slice: { sections: [{ section: "ownLines", lines: THE_ACCESSORIES_FILL.map(numberedLine => `${numberedLine.line}: ${numberedLine.text}`) }] },
};

const THE_DECLARATIONS = [
  { path: SCHEMA, from: 1, to: 3, scale: "CLASS", displayName: "fleet-api:Query" },
  { path: SCHEMA, from: 2, to: 2, scale: "METHOD", displayName: "fleet-api:Query#bike" },
  { path: SCHEMA, from: 5, to: 9, scale: "CLASS", displayName: "fleet-api:Bike" },
  { path: SCHEMA, from: 7, to: 7, scale: "VARIABLE", displayName: "fleet-api:Bike#accessories" },
  { path: SCHEMA, from: 8, to: 8, scale: "VARIABLE", displayName: "fleet-api:Bike#frameClass" },
  { path: BIKE_FIELDS, from: 12, to: 17, scale: "METHOD", displayName: "BikeFields#accessories" },
];

const THE_COUNTS = { boundaries: 3, applications: 2, judged: 2, noCaller: 1, notJudged: 0 };

const THE_REGION_COPY = {
  codeUnderReviewId: "U1", check: "S1", abstractionPlace: { file: SCHEMA, line: 7 },
  alsoAt: [{ file: BIKE_FIELDS, line: 13, displayName: "BikeFields#accessories" }, { file: BIKE_CARD, line: 6, displayName: "BikeCard" }],
  evidence: [{ file: BIKE_FIELDS, lines: [13] }, { file: BIKE_CARD, lines: [6] }],
  summary: "The fleet fills accessories only for the alpine region and the rider card checks that region again.",
  direction: "give the region rule 1 owner on the producing side", confidence: "high", inChange: true,
};

const THE_FREE_TEXT_CLASS = {
  codeUnderReviewId: "U1", check: "CP1", abstractionPlace: { file: SCHEMA, line: 8 },
  alsoAt: [{ file: BIKE_CARD, line: 5, displayName: "BikeCard" }],
  evidence: [{ file: SCHEMA, lines: [8] }, { file: BIKE_CARD, lines: [5] }],
  summary: "The rider card compares the free text frame class with a 1 letter code.",
  direction: "hold the frame class as 1 closed set of named cases at the entry boundary", confidence: "high", inChange: true,
};

const THE_PREVENTION_CLASS = {
  codeUnderReviewId: "U2", check: "CP1", decision: "Exclude Illegal States",
  evidence: [{ file: SCHEMA, lines: [8] }],
  summary: "The frame class is free text although its name predicts a fixed set of classes.",
  direction: "hold the frame class as 1 closed set of named cases", confidence: "low", whatWouldConfirm: "the lines that read frameClass", inChange: true,
};

const THE_DECISION_COPY = {
  codeUnderReviewId: "U3", check: "S1", evidence: [{ file: BIKE_FIELDS, lines: [13] }],
  places: [{ file: BIKE_FIELDS, lines: [13], sameDecision: true }], fact: "whether a bike offers accessories",
  summary: "The region rule for accessories also lives in the rider card.", direction: "give the rule 1 owner", confidence: "moderate", inChange: true,
};

const writeJson = (file, value) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(value, null, 1)); };

const writeCodeUnderReview = runFolder => {
  const fileOf = codeUnderReview => path.join(runFolder, "code-under-review", `${codeUnderReview.id}-${codeUnderReview.judgeType}.md`);
  fs.mkdirSync(path.join(runFolder, "code-under-review"), { recursive: true });
  fs.writeFileSync(fileOf(THE_ENTRY_BOUNDARY_CALL), formatEntryBoundaryText(THE_ENTRY_BOUNDARY_CALL));
  for (const codeUnderReview of [THE_PREVENTION_CALL, THE_DECISION_CALL]) fs.writeFileSync(fileOf(codeUnderReview), formatCodeUnderReviewText(codeUnderReview));
};

const reviewOf = findings => {
  const runFolder = createTemporaryFolder("laminar-entry-merge-");
  folders.push(runFolder);
  writeJson(path.join(runFolder, "review-abstractions.json"), {
    mode: "REPOSITORY", modeReason: "the tree holds every path of the change", counts: { files: 3, abstractions: 3 }, excluded: [],
    abstractions: [{ id: "A1", path: SCHEMA, slice: THE_PREVENTION_CALL.slice, children: [] }], abstractionsOfTheChange: THE_DECLARATIONS, changedLines: { [BIKE_CARD]: { lines: [[5, 6]], removedAfter: [] } },
    entryBoundaries: [THE_ACCESSORIES, THE_FRAME_CLASS],
  });
  writeJson(path.join(runFolder, "prepare.json"), {
    mode: "REPOSITORY", target: "", counts: { codeUnderReview: 3 }, codeUnderReview: [THE_ENTRY_BOUNDARY_CALL, THE_PREVENTION_CALL, THE_DECISION_CALL], entryBoundaries: THE_COUNTS,
  });
  writeCodeUnderReview(runFolder);
  const judgeReturnFile = path.join(runFolder, "returns", "possible-findings.json");
  writeJson(judgeReturnFile, { findings, notRun: [] });
  const merged = new MergeStep(runFolder, judgeReturnFile).run().writeTo();
  const verdicts = path.join(runFolder, "returns", "verdicts.json");
  writeJson(verdicts, { verifierVerdict: "The change adds 2 fields to the bike. The rider card reads both.", verdicts: merged.groups.flatMap(group => group.possibleFindings.map(possibleFinding => ({ itemId: group.id, check: possibleFinding.check, decision: "keep" }))) });
  const rendered = new RenderStep(runFolder, verdicts).run().writeTo();
  const read = name => fs.readFileSync(path.join(runFolder, name), "utf8");
  return { merged, draftLines: JSON.parse(read("merge.json")).draftLines, draft: read("draft.md"), review: read("review.md"), evidence: read("review-evidence.md"), sarif: JSON.parse(read("review.sarif")), rendered };
};

test("should join the 2 findings of Exclude Illegal States on 1 field into 1 item led by the field when both the entry boundary judge and the prevention judge raise it", () => {
  // given
  const findings = [THE_FREE_TEXT_CLASS, THE_PREVENTION_CLASS];

  // when
  const { merged } = reviewOf(findings);

  // then
  assert.equal(merged.groups.length, 1);
  assert.deepEqual(merged.groups[0].possibleFindings.map(possibleFinding => possibleFinding.judgeType), ["judge-design-entry-boundary", "judge-correctness-prevention"]);
  assert.equal(merged.groups[0].displayName, "fleet-api:Bike#frameClass");
});

test("should keep an incomplete mental model of the entry boundary judge apart from the one the decision judge raises on the producer", () => {
  // given
  const findings = [THE_REGION_COPY, THE_DECISION_COPY];

  // when
  const { merged } = reviewOf(findings);

  // then
  assert.deepEqual(merged.groups.map(group => group.displayName).sort(), ["BikeFields#accessories", "fleet-api:Bike#accessories"]);
});

test("should give the caller lines to the item of the prevention judge and name the caller file to confirm when the entry boundary judge raised nothing on the field", () => {
  // given
  const findings = [THE_PREVENTION_CLASS];

  // when
  const { draftLines, draft, review } = reviewOf(findings);

  // then
  const [item] = draftLines.items;
  assert.deepEqual(item.callers.map(caller => `${caller.application} ${caller.file}:${caller.line}`), [`rider-web ${BIKE_CARD}:5`]);
  assert.ok(item.callers[0].context.length > 0);
  assert.ok(item.changedLines.includes(`${BIKE_CARD}:5-6`));
  assert.ok(draft.includes(`To confirm: the lines that read frameClass. Read ${BIKE_CARD}, in rider-web.`));
  assert.ok(review.includes("   - Across applications: entry boundary of `fleet-api`, called by `rider-web`."));
});

test("should print the finding on the field as a variable with the applications it spans, the line of the entry boundaries under the banner and the same marks in the evidence and in SARIF", () => {
  // given
  const findings = [THE_REGION_COPY];

  // when
  const { review, evidence, sarif } = reviewOf(findings);

  // then
  const THE_LINE = "**Across applications** · 3 entry boundaries in 2 applications · 2 judged, 1 with no caller found · callers are searched in this repository only, and callers in other repositories are not seen";
  assert.equal(review.split("\n\n")[1], THE_LINE);
  assert.equal(evidence.split("\n\n")[1], THE_LINE);
  assert.match(review, /^1\. Variable `accessories` in `fleet-api:Bike`$/m);
  assert.ok(evidence.includes(`Caller in rider-web: \`${BIKE_CARD}:6\``));
  const [result] = sarif.runs[0].results;
  assert.deepEqual([result.properties.entry_boundary_of, result.properties.called_by], ["fleet-api", ["rider-web"]]);
  assert.deepEqual(result.relatedLocations.map(place => place.message && place.message.text).filter(Boolean), ["caller in rider-web", "fill in fleet-api"]);
  assert.deepEqual(sarif.runs[0].properties.entryBoundaries, THE_COUNTS);
});

test("should name a GraphQL field with no arguments a variable and a field with arguments a method", () => {
  // given
  const onTheQueryField = { ...THE_FREE_TEXT_CLASS, abstractionPlace: { file: SCHEMA, line: 2 }, evidence: [{ file: SCHEMA, lines: [2] }], alsoAt: [] };
  const findings = [THE_FREE_TEXT_CLASS, onTheQueryField];

  // when
  const { merged } = reviewOf(findings);

  // then
  assert.deepEqual(merged.groups.map(group => `${group.scale} ${group.displayName}`).sort(), ["METHOD fleet-api:Query#bike", "VARIABLE fleet-api:Bike#frameClass"]);
});

test("should hand the verifier only the entry boundary rules of the check an item raised", () => {
  // given
  const findings = [THE_REGION_COPY];

  // when
  const { draftLines } = reviewOf(findings);

  // then
  const ruleLines = draftLines.rules["judge-design-entry-boundary"].split("\n").filter(line => line.startsWith("- "));
  assert.ok(ruleLines.some(line => line.startsWith("- Incomplete Mental Model: ")));
  assert.equal(ruleLines.some(line => line.startsWith("- Exclude Illegal States: ")), false);
});
