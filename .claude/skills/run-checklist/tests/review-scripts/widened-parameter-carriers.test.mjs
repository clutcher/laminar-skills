import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { findTheEnclosingConstruction } = await import(path.join(scripts, "review/prepare/abstractions/walks/parameters/ParameterReads.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { formatDesignRelationText } = await import(path.join(scripts, "review/prepare/relations/DesignRelationText.mjs"));

test.after(() => removeScratchRepositories());

const CINEMA = "cinema/src/main/java/com/example/cinema/screening";

const javaFile = lines => ["package com.example.cinema.screening;", "", ...lines];

const SCREENING_INPUT_BEFORE = javaFile(["public record ScreeningInput(String cinemaCode, String showDate) {", "}"]);

const SCREENING_INPUT_AFTER = javaFile(["public record ScreeningInput(String cinemaCode, String showDate, int seatCount, String voucherCode) {", "}"]);

const SCREENING_KEY_BEFORE = javaFile([
  "public record ScreeningKey(String cinemaCode, String showDate) {",
  "",
  "    public static ScreeningKey forSeats(ScreeningInput input) {",
  "        return new ScreeningKey(input.cinemaCode(), input.showDate());",
  "    }",
  "}",
]);

const SCREENING_KEY_AFTER = javaFile([
  "public record ScreeningKey(String cinemaCode, String showDate, int seatCount, String voucherCode) {",
  "",
  "    public static ScreeningKey forSeats(ScreeningInput input) {",
  "        return new ScreeningKey(input.cinemaCode(), input.showDate(), input.seatCount(), input.voucherCode());",
  "    }",
  "}",
]);

const SEAT_LOOKUP = javaFile([
  "public interface SeatLookup {",
  "",
  "    int freeSeatsFor(ScreeningKey key);",
  "",
  "    java.util.List<String> showTimesFor(ScreeningKey key);",
  "}",
]);

const hallSeatLookupOf = freeSeatsLine => javaFile([
  "public class HallSeatLookup implements SeatLookup {",
  "",
  "    @Override",
  "    public int freeSeatsFor(ScreeningKey key) {",
  `        ${freeSeatsLine}`,
  "    }",
  "",
  "    @Override",
  "    public java.util.List<String> showTimesFor(ScreeningKey key) {",
  "        return java.util.List.of(key.cinemaCode() + key.showDate());",
  "    }",
  "}",
]);

const SCREENING_RESOLVERS = javaFile([
  "public class ScreeningResolvers {",
  "",
  "    private final SeatLookup seatLookup;",
  "",
  "    public ScreeningResolvers(SeatLookup seatLookup) {",
  "        this.seatLookup = seatLookup;",
  "    }",
  "",
  "    public int freeSeats(ScreeningInput input) {",
  "        return seatLookup.freeSeatsFor(ScreeningKey.forSeats(input));",
  "    }",
  "",
  "    public java.util.List<String> showTimes(ScreeningInput input) {",
  "        return seatLookup.showTimesFor(ScreeningKey.forSeats(input));",
  "    }",
  "}",
]);

const CINEMA_BASE = {
  [`${CINEMA}/ScreeningInput.java`]: SCREENING_INPUT_BEFORE,
  [`${CINEMA}/ScreeningKey.java`]: SCREENING_KEY_BEFORE,
  [`${CINEMA}/SeatLookup.java`]: SEAT_LOOKUP,
  [`${CINEMA}/HallSeatLookup.java`]: hallSeatLookupOf("return key.cinemaCode().length() + key.showDate().length();"),
  [`${CINEMA}/ScreeningResolvers.java`]: SCREENING_RESOLVERS,
};

const wideningWith = freeSeatsLine => ({
  [`${CINEMA}/ScreeningInput.java`]: SCREENING_INPUT_AFTER,
  [`${CINEMA}/ScreeningKey.java`]: SCREENING_KEY_AFTER,
  [`${CINEMA}/HallSeatLookup.java`]: hallSeatLookupOf(freeSeatsLine),
});

const extractedOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const tree = step.run();
  return { step, tree };
};

const relationNamed = (step, name) => step.relations.parameterRelations.find(parameterRelation => parameterRelation.name === name);

const carriedOf = carrier => carrier.carried.map(item => [item.member, item.as, item.line]);

test("should build a parameter relation when a change widens a type that 2 operations pass whole into a factory that reads every member", () => {
  // given
  const change = wideningWith("return key.cinemaCode().length() + key.showDate().length();");

  // when
  const { step } = extractedOf(CINEMA_BASE, change);

  // then
  const relation = relationNamed(step, "ScreeningInput");
  assert.deepEqual(relation.added, ["seatCount", "voucherCode"]);
  assert.deepEqual(relation.operations.map(operation => [operation.displayName, operation.reads]), [
    ["ScreeningKey#forSeats", ["cinemaCode", "showDate", "seatCount", "voucherCode"]],
    ["ScreeningResolvers#freeSeats", ["cinemaCode", "showDate", "seatCount", "voucherCode"]],
    ["ScreeningResolvers#showTimes", ["cinemaCode", "showDate", "seatCount", "voucherCode"]],
  ]);
});

test("should show that the added members only build another type whose called operations never read them", () => {
  // given
  const change = wideningWith("return key.cinemaCode().length() + key.showDate().length();");

  // when
  const { step } = extractedOf(CINEMA_BASE, change);

  // then
  const [carrier] = relationNamed(step, "ScreeningInput").carriers;
  assert.equal(carrier.name, "ScreeningKey");
  assert.deepEqual(carriedOf(carrier), [["seatCount", "seatCount", 6], ["voucherCode", "voucherCode", 6]]);
  assert.deepEqual(carrier.operations.map(operation => [operation.displayName, operation.reads]), [
    ["HallSeatLookup#freeSeatsFor", ["cinemaCode", "showDate"]],
    ["HallSeatLookup#showTimesFor", ["cinemaCode", "showDate"]],
  ]);
  assert.deepEqual(carrier.readAfterCarrying, []);
});

test("should name the carried member a called operation reads when a result depends on it", () => {
  // given
  const change = wideningWith("return key.cinemaCode().length() - key.seatCount();");

  // when
  const { step } = extractedOf(CINEMA_BASE, change);

  // then
  const [carrier] = relationNamed(step, "ScreeningInput").carriers;
  assert.deepEqual(carrier.readAfterCarrying, ["seatCount"]);
});

test("should build no parameter relation for a type the change created, even when 2 operations take it", () => {
  // given
  const base = {
    [`${CINEMA}/SeatLookup.java`]: SEAT_LOOKUP,
    [`${CINEMA}/HallSeatLookup.java`]: hallSeatLookupOf("return key.cinemaCode().length() + key.showDate().length();"),
  };
  const change = {
    [`${CINEMA}/ScreeningInput.java`]: SCREENING_INPUT_BEFORE,
    [`${CINEMA}/ScreeningKey.java`]: SCREENING_KEY_BEFORE,
    [`${CINEMA}/ScreeningResolvers.java`]: SCREENING_RESOLVERS,
  };

  // when
  const { step } = extractedOf(base, change);

  // then
  assert.equal(relationNamed(step, "ScreeningInput"), undefined);
});

test("should write the carried members, what reads them after carrying and the called operations into the relation text", () => {
  // given
  const { step, tree } = extractedOf(CINEMA_BASE, wideningWith("return key.cinemaCode().length() + key.showDate().length();"));
  const prepared = new PrepareStep({ mode: "REPOSITORY", target: "/repo", abstractions: tree.convertToJson(), ...step.relations }).run();
  const relationCodeUnderReview = prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.relation === "parameter type" && codeUnderReview.name === "ScreeningInput");

  // when
  const text = formatDesignRelationText(relationCodeUnderReview);

  // then
  assert.deepEqual(relationCodeUnderReview.checks.map(check => check.id), ["D2"]);
  assert.ok(text.includes(`Carried into: \`ScreeningKey\` · ${CINEMA}/ScreeningKey.java:3-8`));
  assert.ok(text.includes(`Carried: \`seatCount\` as \`seatCount\` at ${CINEMA}/ScreeningKey.java:6, \`voucherCode\` as \`voucherCode\` at ${CINEMA}/ScreeningKey.java:6`));
  assert.ok(text.includes("Read after carrying: none"));
  assert.ok(text.includes("Operations of `ScreeningKey` called by the operations above: 2"));
});

test("should find the member a positional argument of a construction fills", () => {
  // given
  const line = "return new ScreeningKey(input.cinemaCode(), input.showDate(), input.seatCount());";

  // when
  const construction = findTheEnclosingConstruction(line, line.indexOf("input.seatCount"));

  // then
  assert.deepEqual(construction, { typeName: "ScreeningKey", position: 2, name: "" });
});

test("should find the member a named argument of a construction fills across lines", () => {
  // given
  const text = "return ScreeningKey(\n    cinemaCode = input.cinemaCode,\n    seatCount = input.seatCount,\n)";

  // when
  const construction = findTheEnclosingConstruction(text, text.indexOf("input.seatCount"));

  // then
  assert.deepEqual(construction, { typeName: "ScreeningKey", position: 1, name: "seatCount" });
});

test("should find no construction where the member goes into a method call", () => {
  // given
  const line = "return seats.countFor(input.seatCount());";

  // when
  const construction = findTheEnclosingConstruction(line, line.indexOf("input.seatCount"));

  // then
  assert.equal(construction, null);
});
