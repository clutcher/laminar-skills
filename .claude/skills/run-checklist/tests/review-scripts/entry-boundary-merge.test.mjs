import test from "node:test";
import assert from "node:assert/strict";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";
import { formatEveryItem } from "./settled-findings-fixture.mjs";

test.after(removeScratchRepositories);

const SCHEMA = "fleet-api/src/main/resources/graphql/fleet.graphqls";
const BIKE_FIELDS = "fleet-api/src/main/java/org/bikes/fleet/web/BikeFields.java";
const BIKE_QUERY = "rider-web/src/bike/bikeQuery.graphql";
const BIKE_CARD = "rider-web/src/bike/BikeCard.tsx";

const createSchema = (bikeFields, stationFields) => ["type Query {", "  bike(id: ID!): Bike", "}", "", "type Bike {", "  model: String!", ...bikeFields, "}", "", "type Station {", "  regionCode: String!", ...stationFields, "}"];

const createBikeFields = resolver => ["package org.bikes.fleet.web;", "", "@Controller", "public class BikeFields {", "", "    private final Catalogue catalogue;", "", "    public BikeFields(Catalogue catalogue) {", "        this.catalogue = catalogue;", "    }", "", ...resolver, "}"];

const THE_ACCESSORIES_RESOLVER = ["    public List<Accessory> accessories(Bike bike) {", "        if (!\"ALP\".equals(bike.station().regionCode())) {", "            return List.of();", "        }", "        return catalogue.accessoriesFor(bike.id());", "    }"];

const createBikeQuery = fields => ["query BikeCard($id: ID!) {", "  bike(id: $id) {", "    id", "    model", ...fields, "  }", "}"];

const createBikeCard = lines => ["const CARGO_FRAME = \"C\";", "const ALPINE_REGION = \"ALP\";", "", "export function BikeCard({ bike }) {", ...lines, "}"];

const THE_BASE = {
  "fleet-api/build.gradle": ["plugins { id 'java' }"],
  [SCHEMA]: createSchema([], []),
  [BIKE_FIELDS]: createBikeFields([]),
  "fleet-api/src/main/java/org/bikes/fleet/web/StationMap.java": ["package org.bikes.fleet.web;", "", "public class StationMap {", "    public boolean showsAccessories(Bike bike) {", "        return \"ALP\".equals(bike.station().regionCode());", "    }", "}"],
  "rider-web/package.json": ["{ \"name\": \"rider-web\" }"],
  [BIKE_QUERY]: createBikeQuery([]),
  [BIKE_CARD]: createBikeCard(["  return <BikeView bike={bike} cargo={isCargo} accessories={showsAccessories} />;"]),
};

const THE_CHANGE = {
  [SCHEMA]: createSchema(["  accessories: [Accessory!]!", "  frameClass: String"], ["  openingHours: String"]),
  [BIKE_FIELDS]: createBikeFields(THE_ACCESSORIES_RESOLVER),
  [BIKE_QUERY]: createBikeQuery(["    frameClass", "    accessories { label }"]),
  [BIKE_CARD]: createBikeCard([
    "  const isCargo = bike.frameClass === CARGO_FRAME;",
    "  const showsAccessories = bike.station.regionCode === ALPINE_REGION && bike.accessories.length > 0;",
    "  return <BikeView bike={bike} cargo={isCargo} accessories={showsAccessories} />;",
  ]),
};

const THE_ENTRY_BOUNDARY_CALL = ["judge-design-entry-boundary", "fleet-api:Bike#accessories, frameClass"];

const THE_PREVENTION_CALL = ["judge-correctness-prevention", "fleet-api:Bike"];

const THE_DECISION_CALL = ["judge-simplicity-decision", "BikeFields#accessories"];

const THE_COUNTS = { boundaries: 3, applications: 2, judged: 2, noCaller: 1, notJudged: 0 };

const THE_REGION_COPY = {
  call: THE_ENTRY_BOUNDARY_CALL, check: "S1", abstractionPlace: { file: SCHEMA, line: 7 },
  alsoAt: [{ file: BIKE_FIELDS, line: 13, displayName: "BikeFields#accessories" }, { file: BIKE_CARD, line: 6, displayName: "BikeCard" }],
  evidence: [{ file: BIKE_FIELDS, lines: [13] }, { file: BIKE_CARD, lines: [6] }],
  summary: "The fleet fills accessories only for the alpine region and the rider card checks that region again.",
  confidence: "high", inChange: true,
};

const THE_FREE_TEXT_CLASS = {
  call: THE_ENTRY_BOUNDARY_CALL, check: "CP1", abstractionPlace: { file: SCHEMA, line: 8 },
  alsoAt: [{ file: BIKE_CARD, line: 5, displayName: "BikeCard" }],
  evidence: [{ file: SCHEMA, lines: [8] }, { file: BIKE_CARD, lines: [5] }],
  summary: "The rider card compares the free text frame class with a 1 letter code.",
  confidence: "high", inChange: true,
};

const THE_PREVENTION_CLASS = {
  call: THE_PREVENTION_CALL, check: "CP1", decision: "Exclude Illegal States",
  evidence: [{ file: SCHEMA, lines: [8] }],
  summary: "The frame class is free text although its name predicts a fixed set of classes.",
  confidence: "low", whatWouldConfirm: "the lines that read frameClass", inChange: true,
};

const THE_DECISION_COPY = {
  call: THE_DECISION_CALL, check: "S1", evidence: [{ file: BIKE_FIELDS, lines: [13] }],
  places: [{ file: BIKE_FIELDS, lines: [13], sameDecision: true }], fact: "whether a bike offers accessories",
  summary: "The region rule for accessories also lives in the rider card.", confidence: "moderate", inChange: true,
};

const reviewOf = (findings, change = THE_CHANGE, given = {}) => {
  const planned = planTheReviewOfAChange(THE_BASE, change);
  const answers = findings.map(({ call, ...finding }) => ({ ...finding, judgeCallId: planned.findJudgeCall(...call).id }));
  return answerTheReview(planned, { findings: answers, refutes: () => true, ...given });
};

test("should join the 2 findings of Exclude Illegal States on 1 field into 1 item led by the field when both the entry boundary judge and the prevention judge raise it", async () => {
  // given
  const findings = [THE_FREE_TEXT_CLASS, THE_PREVENTION_CLASS];

  // when
  const { groupsOfTheJudges } = await reviewOf(findings);

  // then
  assert.equal(groupsOfTheJudges.length, 1);
  assert.deepEqual(groupsOfTheJudges[0].findings.map(({ judgeType }) => judgeType), ["judge-design-entry-boundary", "judge-correctness-prevention"]);
  assert.equal(groupsOfTheJudges[0].shownName, "fleet-api:Bike#frameClass");
});

test("should keep an incomplete mental model of the entry boundary judge apart from the one the decision judge raises on the producer", async () => {
  // given
  const findings = [THE_REGION_COPY, THE_DECISION_COPY];

  // when
  const { groupsOfTheJudges } = await reviewOf(findings);

  // then
  assert.deepEqual(groupsOfTheJudges.map(group => group.shownName).sort(), ["BikeFields#accessories", "fleet-api:Bike#accessories"]);
});

test("should give the caller lines to the item of the prevention judge and name the caller file to confirm when the entry boundary judge raised nothing on the field", async () => {
  // given
  const findings = [THE_PREVENTION_CLASS];

  // when
  const reviewed = await reviewOf(findings);

  // then
  const item = reviewed.findItem(reviewed.groupsOfTheJudges[0].shownName);
  const draft = formatEveryItem(reviewed.groups);
  assert.deepEqual(item.callers.map(caller => `${caller.application} ${caller.file}:${caller.line}`), [`rider-web ${BIKE_CARD}:5`]);
  assert.ok(item.callers[0].context.length > 0);
  assert.ok(item.changedLines.includes(`${BIKE_CARD}:5-6`));
  assert.ok(draft.includes(`To confirm: the lines that read frameClass. Read ${BIKE_CARD}, in rider-web.`));
  assert.ok(reviewed.review.includes("   - Across applications: entry boundary of `fleet-api`, called by `rider-web`."));
});

test("should print the finding on the field as a variable with the applications it spans, the line of the entry boundaries under the banner and the same marks in the evidence and in SARIF", async () => {
  // given
  const findings = [THE_REGION_COPY];

  // when
  const { review, evidence, sarif } = await reviewOf(findings);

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

test("should name a GraphQL field with no arguments a variable and a field with arguments a method", async () => {
  // given
  const onTheQueryField = { ...THE_FREE_TEXT_CLASS, call: ["judge-design-entry-boundary", "fleet-api:Query#bike"], abstractionPlace: { file: SCHEMA, line: 2 }, evidence: [{ file: SCHEMA, lines: [2] }], alsoAt: [] };
  const findings = [THE_FREE_TEXT_CLASS, onTheQueryField];
  const change = { ...THE_CHANGE, [SCHEMA]: THE_CHANGE[SCHEMA].map(line => line.replace("bike(id: ID!)", "bike(id: ID!, region: String)")) };

  // when
  const { groupsOfTheJudges } = await reviewOf(findings, change);

  // then
  assert.deepEqual(groupsOfTheJudges.map(group => `${group.scale} ${group.shownName}`).sort(), ["method fleet-api:Query#bike", "variable fleet-api:Bike#frameClass"]);
});

test("should hand the verifier only the entry boundary rules of the check an item raised", async () => {
  // given
  const findings = [THE_REGION_COPY];

  // when
  const reviewed = await reviewOf(findings);

  // then
  const ruleLines = reviewed.listFilesOf("verifier")[0].split("Rules: judge-design-entry-boundary\n")[1].split("\nCode under review: ")[0].split("\n").filter(line => line.startsWith("- "));
  assert.ok(ruleLines.some(line => line.startsWith("- Incomplete Mental Model: ")));
  assert.equal(ruleLines.some(line => line.startsWith("- Exclude Illegal States: ")), false);
});

const readLineOfTheEntryBoundaries = ({ review }) => review.split("\n\n").find(paragraph => paragraph.startsWith("**Across applications**"));

test("should count an entry boundary with no caller apart when the other one is judged", async () => {
  // given
  const change = { ...THE_CHANGE, [SCHEMA]: createSchema(["  frameClass: String"], ["  openingHours: String"]) };

  // when
  const { sarif } = await answerTheReview(planTheReviewOfAChange(THE_BASE, change));

  // then
  assert.deepEqual(sarif.runs[0].properties.entryBoundaries, { boundaries: 2, applications: 2, judged: 1, noCaller: 1, notJudged: 0 });
});

test("should count every entry boundary as not judged when the filter leaves out the entry boundary judge", async () => {
  // given
  const change = { ...THE_CHANGE, [SCHEMA]: createSchema(["  frameClass: String"], []) };

  // when
  const { sarif } = await answerTheReview(planTheReviewOfAChange(THE_BASE, change, { judges: ["judge-simplicity-class"] }));

  // then
  assert.deepEqual(sarif.runs[0].properties.entryBoundaries, { boundaries: 1, applications: 2, judged: 0, noCaller: 0, notJudged: 1 });
});

const MAX_ENTRY_BOUNDARY_JUDGE_CALLS = 12;

test("should count the entry boundary past the most calls of a run as not judged", async () => {
  // given
  const numbers = Array.from({ length: MAX_ENTRY_BOUNDARY_JUDGE_CALLS + 1 }, (_, index) => index + 1);
  const createDocks = isChanged => numbers.flatMap(number => [`type Dock${number} {`, "  id: ID!", ...(isChanged ? [`  bikeCount${number}: Int`] : []), "}", ""]);
  const base = { ...THE_BASE, [SCHEMA]: createDocks(false) };
  const change = {
    [SCHEMA]: createDocks(true),
    "rider-web/src/dock/dockQuery.graphql": ["query Docks {", ...numbers.map(number => `  dock${number} { bikeCount${number} }`), "}"],
  };

  // when
  const reviewed = await answerTheReview(planTheReviewOfAChange(base, change));

  // then
  const { judged, notJudged } = reviewed.sarif.runs[0].properties.entryBoundaries;
  assert.deepEqual([judged, notJudged], [MAX_ENTRY_BOUNDARY_JUDGE_CALLS, 1]);
  assert.match(readLineOfTheEntryBoundaries(reviewed), /· 12 judged, 0 with no caller found, 1 not judged ·/);
});

test("should keep the copy of a caller a question to the author when lines prove that both applications decide it", () => {
  // given
  const question = { ...THE_REGION_COPY, confidence: "low", consider: "Must the rider card check the region again?" };
  const createProvedCase = (name, file, line, text) => ({ case: name, asks: "what holds", proof: "constraint", result: "proved", line: { file, line, text } });
  const cases = [createProvedCase("the fleet decides it", BIKE_FIELDS, 13, "if (!\"ALP\".equals(bike.station().regionCode())) {"), createProvedCase("the card decides it again", BIKE_CARD, 6, "bike.station.regionCode === ALPINE_REGION")];

  // when
  const { counts, evidence } = reviewOf([question], THE_CHANGE, { answers: [{ question: 1, cases, openQuestion: "" }] });

  // then
  assert.equal(counts.considered, 1);
  assert.match(evidence, /^To consider: Must the rider card check the region again\?\nAnswer: answered, and a copy in another application stays a question to the author$/m);
});
