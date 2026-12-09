import test, { after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { extractedChange, extractedPatch, removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { collectIdentifiersReadInDecisions, limitPlaces, MAX_SEARCHED_PLACES } = await import(path.join(scripts, "review/prepare/abstractions/walks/decisions/SameDecisionWalk.mjs"));
const { formatPlaceListText } = await import(path.join(scripts, "review/prepare/formats/ListFileText.mjs"));

after(removeScratchRepositories);

const VESSEL = "ferry/src/main/java/com/example/harbourferry/vessel/Vessel.java";
const STATUS_BADGE = "harbour-console/src/app/vessels/vessel-status-badge.component.ts";
const VESSEL_FORM = "harbour-console/src/app/vessels/vessel-form.component.ts";
const DOCKING_RULES = "ferry/src/main/java/com/example/harbourferry/berth/DockingRules.java";
const INSPECTION_TEST = "ferry/src/test/java/com/example/harbourferry/vessel/VesselTest.java";

const vesselWith = (...methods) => [
  "package com.example.harbourferry.vessel;",
  "",
  "public class Vessel {",
  "",
  "    private final Boolean safetyInspectionPassed;",
  "",
  "    public Vessel(Boolean safetyInspectionPassed) {",
  "        this.safetyInspectionPassed = safetyInspectionPassed;",
  "    }",
  ...methods.flat(),
  "}",
];

const BARRED_FROM_SAILING = [
  "",
  "    public boolean isBarredFromSailing() {",
  "        return Boolean.FALSE.equals(safetyInspectionPassed);",
  "    }",
];

const STATUS_BADGE_LINES = [
  "export class VesselStatusBadgeComponent {",
  "  labelFor(vessel: VesselSummary): string {",
  "    if (vessel.safetyInspectionPassed === false) {",
  "      return \"Barred from sailing\";",
  "    }",
  "    return \"Cleared to sail\";",
  "  }",
  "}",
];

const VESSEL_FORM_LINES = [
  "export class VesselFormComponent {",
  "  summaryOf(form: VesselForm, vessel: VesselSummary): VesselSummary {",
  "    return { name: form.name, safetyInspectionPassed: vessel.safetyInspectionPassed };",
  "  }",
  "}",
];

const DOCKING_RULES_LINES = [
  "package com.example.harbourferry.berth;",
  "",
  "public class DockingRules {",
  "    public boolean mayDock(Vessel vessel, Berth berth) {",
  "        if (vessel == null) {",
  "            return false;",
  "        }",
  "        return berth.isFree();",
  "    }",
  "}",
];

const INSPECTION_TEST_LINES = [
  "package com.example.harbourferry.vessel;",
  "",
  "class VesselTest {",
  "    void shouldBarTheVesselWhenTheInspectionFailed() {",
  "        assertTrue(summary.safetyInspectionPassed == false);",
  "    }",
  "}",
];

const SAILING_GUIDE = "docs/sailing-guide.md";

const SAILING_GUIDE_LINES = [
  "# Sailing guide",
  "",
  "A vessel is barred from sailing when `vessel.safetyInspectionPassed === false` holds.",
];

const theChangedMethodOf = tree => tree.listEveryAbstraction().find(abstraction => abstraction.displayName === "Vessel#isBarredFromSailing");

const readIdentifierOccurrencesOf = abstraction => abstraction.sameDecisionAt.filter(occurrence => occurrence.kind === "READ_IDENTIFIER");

const placesOf = occurrence => occurrence.places.map(place => `${place.path}:${place.line}`);

test("should list the console badge under the field when a new method decides on the same field in another language", () => {
  // given
  const base = { [VESSEL]: vesselWith(), [STATUS_BADGE]: STATUS_BADGE_LINES };
  const change = { [VESSEL]: vesselWith(BARRED_FROM_SAILING) };

  // when
  const tree = extractedChange(base, change);

  // then
  const occurrences = readIdentifierOccurrencesOf(theChangedMethodOf(tree));
  assert.deepEqual(occurrences.map(occurrence => occurrence.key), ["safetyInspectionPassed"]);
  assert.deepEqual(placesOf(occurrences[0]), [`${STATUS_BADGE}:3`]);
});

test("should head the lines of a read field as an identifier in the place list of the decision judge", () => {
  // given
  const base = { [VESSEL]: vesselWith(), [STATUS_BADGE]: STATUS_BADGE_LINES };
  const change = { [VESSEL]: vesselWith(BARRED_FROM_SAILING) };
  const abstraction = theChangedMethodOf(extractedChange(base, change));

  // when
  const text = formatPlaceListText({ track: "DECISION", sameDecisionAt: abstraction.sameDecisionAt, homeModule: { root: "" }, searchScope: { family: "jvm", minifiedSkipped: 0 } });

  // then
  assert.match(text, /^Identifier `safetyInspectionPassed`:\n- no module found · harbour-console\/src\/app\/vessels\/vessel-status-badge\.component\.ts:3: if \(vessel\.safetyInspectionPassed === false\) \{$/m);
});

test("should list no place when another line reads the same field only to copy it and decides nothing", () => {
  // given
  const base = { [VESSEL]: vesselWith(), [VESSEL_FORM]: VESSEL_FORM_LINES };
  const change = { [VESSEL]: vesselWith(BARRED_FROM_SAILING) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(readIdentifierOccurrencesOf(theChangedMethodOf(tree)), []);
});

test("should list no place when a prose file the change edits writes a decision on the same field", () => {
  // given
  const base = { [VESSEL]: vesselWith(), [SAILING_GUIDE]: SAILING_GUIDE_LINES.slice(0, 1) };
  const change = { [VESSEL]: vesselWith(BARRED_FROM_SAILING), [SAILING_GUIDE]: SAILING_GUIDE_LINES };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(readIdentifierOccurrencesOf(theChangedMethodOf(tree)), []);
});

test("should list no place when a test decides on the same field", () => {
  // given
  const base = { [VESSEL]: vesselWith(), [INSPECTION_TEST]: INSPECTION_TEST_LINES };
  const change = { [VESSEL]: vesselWith(BARRED_FROM_SAILING) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(readIdentifierOccurrencesOf(theChangedMethodOf(tree)), []);
});

test("should list no place when another method only checks a parameter that has the same name as the value the change reads", () => {
  // given
  const guardedMethod = ["", "    public boolean isKnown(Vessel vessel) {", "        return vessel != null;", "    }"];
  const base = { [VESSEL]: vesselWith(), [DOCKING_RULES]: DOCKING_RULES_LINES };
  const change = { [VESSEL]: vesselWith(guardedMethod) };

  // when
  const tree = extractedChange(base, change);

  // then
  const reviewAbstraction = tree.listEveryAbstraction().find(abstraction => abstraction.displayName === "Vessel#isKnown");
  assert.deepEqual(readIdentifierOccurrencesOf(reviewAbstraction), []);
});

test("should list at most 12 lines of 1 read field and say the list stopped when more places decide on it", () => {
  // given
  const badges = Object.fromEntries(Array.from({ length: 15 }, (unused, index) => [
    `harbour-console/src/app/vessels/badge-${index + 1}.component.ts`, STATUS_BADGE_LINES,
  ]));
  const base = { [VESSEL]: vesselWith(), ...badges };
  const change = { [VESSEL]: vesselWith(BARRED_FROM_SAILING) };

  // when
  const tree = extractedChange(base, change);

  // then
  const [occurrence] = readIdentifierOccurrencesOf(theChangedMethodOf(tree));
  assert.equal(occurrence.places.length, 12);
  assert.equal(occurrence.stopped, true);
});

test("should list no place of a read field when more than 20 places decide on it, because the field is too common to point at 1 rule", () => {
  // given
  const badges = Object.fromEntries(Array.from({ length: 21 }, (unused, index) => [
    `harbour-console/src/app/vessels/badge-${index + 1}.component.ts`, STATUS_BADGE_LINES,
  ]));
  const base = { [VESSEL]: vesselWith(), ...badges };
  const change = { [VESSEL]: vesselWith(BARRED_FROM_SAILING) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(readIdentifierOccurrencesOf(theChangedMethodOf(tree)), []);
});

test("should list the badge in patch mode when the patch adds both the method and the badge", () => {
  // given
  const base = { [VESSEL]: vesselWith() };
  const change = { [VESSEL]: vesselWith(BARRED_FROM_SAILING), [STATUS_BADGE]: STATUS_BADGE_LINES };

  // when
  const tree = extractedPatch(base, change);

  // then
  const occurrences = readIdentifierOccurrencesOf(theChangedMethodOf(tree));
  assert.deepEqual(occurrences.map(occurrence => occurrence.key), ["safetyInspectionPassed"]);
  assert.deepEqual(placesOf(occurrences[0]), [`${STATUS_BADGE}:3`]);
});

test("should read the fields and members of a decision line and leave out the parameters, the calls, the types and the words of the language", () => {
  // given
  const decisionLines = [
    "return Boolean.FALSE.equals(safetyInspectionPassed);",
    "if (crossing.status == CrossingStatus.DIVERTED && passengers.size() > seatLimit) {",
  ];
  const vesselFields = new Set(["safetyInspectionPassed", "passengers", "seatLimit"]);

  // when
  const read = collectIdentifiersReadInDecisions(decisionLines, "isBarredFromSailing", word => vesselFields.has(word));

  // then
  assert.deepEqual(read, ["safetyInspectionPassed", "status", "DIVERTED", "passengers", "seatLimit"]);
});

test("should read nothing from a line that decides nothing", () => {
  // given
  const lines = ["String label = vessel.name;", "// if the vessel is barred, the badge says so"];

  // when
  const read = collectIdentifiersReadInDecisions(lines, "labelFor");

  // then
  assert.deepEqual(read, []);
});

test("should keep the places the list shows first and stop at 200 places when the searches find more", () => {
  // given
  const placeAt = (file, line) => ({ path: file, line, text: `return fare > ${line};` });
  const occurrences = [
    { key: "fareFor", kind: "NAME_STEMS", places: Array.from({ length: 150 }, (unused, index) => placeAt("Fares.java", index + 1)) },
    { key: "30", kind: "LITERAL", places: [placeAt("Fares.java", 1), ...Array.from({ length: 100 }, (unused, index) => placeAt("Tolls.java", index + 1))] },
    { key: "return fare", kind: "WINDOW", places: [placeAt("Berths.java", 1)] },
  ];

  // when
  const kept = limitPlaces(MAX_SEARCHED_PLACES, occurrences);

  // then
  assert.deepEqual(kept.map(occurrence => [occurrence.key, occurrence.places.length, Boolean(occurrence.stopped)]), [["fareFor", 150, false], ["30", 51, true]]);
});

const JAVA_BERTH = "ferry/src/main/java/com/example/harbourferry/berth/Berth.java";
const KOTLIN_BERTH = "ferry/src/main/kotlin/com/example/harbourferry/berth/Berth.kt";

const javaBerthWith = (fieldRead, ...methods) => [
  "package com.example.harbourferry.berth;",
  "",
  "public class Berth {",
  "    private final int maximumDraught;",
  "",
  "    public Berth(int maximumDraught) {",
  "        this.maximumDraught = maximumDraught;",
  "    }",
  "",
  "    public boolean mayMoorFerry(int draught) {",
  `        if (draught > ${fieldRead}) {`,
  "            return false;",
  "        }",
  "        return true;",
  "    }",
  ...methods.flat(),
  "}",
];

const javaMayMoorBarge = fieldRead => [
  "",
  "    public boolean mayMoorBarge(int bargeDraught) {",
  `        return bargeDraught <= ${fieldRead};`,
  "    }",
];

const kotlinBerthWith = (...methods) => [
  "package com.example.harbourferry.berth",
  "",
  "class Berth(private val maximumDraught: Int) {",
  "",
  "    fun mayMoorFerry(draught: Int): Boolean {",
  "        if (draught > maximumDraught) {",
  "            return false",
  "        }",
  "        return true",
  "    }",
  ...methods.flat(),
  "}",
];

const KOTLIN_MAY_MOOR_BARGE = [
  "",
  "    fun mayMoorBarge(bargeDraught: Int): Boolean {",
  "        return bargeDraught <= maximumDraught",
  "    }",
];

const readFieldPlacesOfMayMoorBarge = tree => readIdentifierOccurrencesOf(tree.listEveryAbstraction().find(abstraction => abstraction.displayName === "Berth#mayMoorBarge"))
  .map(occurrence => `${occurrence.key} ${placesOf(occurrence).join(", ")}`);

test("should list the other method of the class that decides on the same own field", () => {
  // given
  const javaBareChange = [{ [JAVA_BERTH]: javaBerthWith("maximumDraught") }, { [JAVA_BERTH]: javaBerthWith("maximumDraught", javaMayMoorBarge("maximumDraught")) }];
  const javaThisChange = [{ [JAVA_BERTH]: javaBerthWith("this.maximumDraught") }, { [JAVA_BERTH]: javaBerthWith("this.maximumDraught", javaMayMoorBarge("this.maximumDraught")) }];
  const kotlinBareChange = [{ [KOTLIN_BERTH]: kotlinBerthWith() }, { [KOTLIN_BERTH]: kotlinBerthWith(KOTLIN_MAY_MOOR_BARGE) }];

  // when
  const javaBareTree = extractedChange(...javaBareChange);
  const javaThisTree = extractedChange(...javaThisChange);
  const kotlinBareTree = extractedChange(...kotlinBareChange);

  // then
  assert.deepEqual(readFieldPlacesOfMayMoorBarge(javaBareTree), [`maximumDraught ${JAVA_BERTH}:11`]);
  assert.deepEqual(readFieldPlacesOfMayMoorBarge(javaThisTree), [`maximumDraught ${JAVA_BERTH}:11`]);
  assert.deepEqual(readFieldPlacesOfMayMoorBarge(kotlinBareTree), [`maximumDraught ${KOTLIN_BERTH}:6`]);
});
