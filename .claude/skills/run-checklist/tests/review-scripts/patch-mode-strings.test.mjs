import test from "node:test";
import assert from "node:assert/strict";
import { asText, extractedPatch, abstractionsOf, removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const FARE_REPORT_JAVA = "harbour/src/main/java/com/example/ferry/FareReport.java";

const fareReportJava = ({ zoneField = "zone(code) {", extraFare = [] } = {}) => [
  "public class FareReport {",
  "    private static final String QUERY = \"\"\"",
  `        select ${zoneField}`,
  "          total(price) {",
  "        // the crossings of one season",
  "        \"\"\";",
  "",
  "    public List<Fare> fares() {",
  "        return run(QUERY);",
  "    }",
  ...extraFare,
  "}",
];

const everyAbstractionOf = (tree, filePath) => abstractionsOf(tree, filePath).map(asText);

test("should read no line inside a text block a patch adds whole as a declaration, when the patch is all there is", () => {
  // given
  const base = { "harbour/README.md": ["# Harbour"] };
  const change = { [FARE_REPORT_JAVA]: fareReportJava() };

  // when
  const tree = extractedPatch(base, change);

  // then
  assert.deepEqual(everyAbstractionOf(tree, FARE_REPORT_JAVA), [
    "CLASS FareReport CREATED 1-11",
    "VARIABLE FareReport#QUERY CREATED 2-6",
    "METHOD FareReport#fares CREATED 8-10",
  ]);
});

test("should give a change inside a text block whose opening line the hunk shows to the value that holds it, and read no removed or added line inside it as a declaration", () => {
  // given
  const base = { [FARE_REPORT_JAVA]: fareReportJava() };
  const change = { [FARE_REPORT_JAVA]: fareReportJava({ zoneField: "zone(code, season) {" }) };

  // when
  const tree = extractedPatch(base, change);

  // then
  assert.deepEqual(everyAbstractionOf(tree, FARE_REPORT_JAVA), [
    "CLASS FareReport INTERNALS_CHANGED 1-6",
    "VARIABLE FareReport#QUERY BOUNDARY_CHANGED 2-6",
  ]);
});
