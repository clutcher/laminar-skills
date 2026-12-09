import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { listNameKeys, readNameWords } = await import(path.join(scripts, "review/prepare/abstractions/walks/variantTypes/VariantNames.mjs"));
const { buildVariantTypesCodeUnderReview } = await import(path.join(scripts, "review/prepare/relations/DesignRelationCodeUnderReview.mjs"));
const { formatDesignRelationText } = await import(path.join(scripts, "review/prepare/relations/DesignRelationText.mjs"));

test.after(() => removeScratchRepositories());

const HIRE = "marina-api/src/main/kotlin/com/example/marina/hire";

const REPAIR = "marina-api/src/main/kotlin/com/example/marina/repair";

const SCHEMA = "marina-api/src/main/resources/graphql";

const BUILD_FILE = { "marina-api/build.gradle.kts": ["plugins {", "    kotlin(\"jvm\") version \"2.0.21\"", "}"] };

const KAYAK_HIRE_QUOTE = ["package com.example.marina.hire", "", "data class KayakHireQuote(val kayakId: String, val startsAt: String, val hours: Int, val price: Double)"];

const PADDLEBOARD_HIRE_QUOTE = ["package com.example.marina.hire", "", "data class PaddleboardHireQuote(val paddleboardId: String, val startsAt: String, val hours: Int, val price: Double)"];

const variantTypesOf = (base, change) => {
  const { repository } = scratchChange({ ...BUILD_FILE, ...base }, change);
  const extract = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  extract.run();
  return extract.relations.variantTypes;
};

const describeRelation = relation => `${relation.namePattern} | ${relation.types.map(type => `${type.name} ${type.variantWord} ${type.changeKind}`).join(", ")}`;

test("should key a type name at each word that names neither the type in the code nor its only business word", () => {
  // given
  const words = readNameWords("KayakHireRequest");

  // when
  const nameKeys = listNameKeys(words);

  // then
  assert.deepEqual(nameKeys, ["* hire request", "kayak * request"]);
});

test("should give no key to a name whose other words only name the type in the code", () => {
  // given
  const words = readNameWords("AvailabilityInput");

  // when
  const nameKeys = listNameKeys(words);

  // then
  assert.deepEqual(nameKeys, []);
});

test("should join a new paddleboard hire quote with the kayak hire quote of its folder when their members match apart from the craft id", () => {
  // given
  const base = { [`${HIRE}/KayakHireQuote.kt`]: KAYAK_HIRE_QUOTE };
  const change = { [`${HIRE}/PaddleboardHireQuote.kt`]: PADDLEBOARD_HIRE_QUOTE };

  // when
  const relations = variantTypesOf(base, change);

  // then
  assert.deepEqual(relations.map(describeRelation), ["*HireQuote | PaddleboardHireQuote paddleboard CREATED, KayakHireQuote kayak UNCHANGED"]);
});

test("should join the 2 hire quotes of a GraphQL schema file as their own design relation", () => {
  // given
  const base = { [`${SCHEMA}/hire.graphqls`]: ["type KayakHireQuote {", "    kayakId: ID!", "    startsAt: String!", "    hours: Int!", "}"] };
  const change = { [`${SCHEMA}/hire.graphqls`]: [...base[`${SCHEMA}/hire.graphqls`], "", "type PaddleboardHireQuote {", "    paddleboardId: ID!", "    startsAt: String!", "    hours: Int!", "}"] };

  // when
  const [relation] = variantTypesOf(base, change);

  // then
  assert.deepEqual({ described: describeRelation(relation), displayName: relation.displayName, from: relation.from }, {
    described: "*HireQuote | PaddleboardHireQuote paddleboard CREATED, KayakHireQuote kayak UNCHANGED",
    displayName: "marina-api:PaddleboardHireQuote",
    from: 7,
  });
});

test("should not join 2 quotes whose names share words when they share fewer than half of their members", () => {
  // given
  const base = { [`${HIRE}/KayakHireQuote.kt`]: KAYAK_HIRE_QUOTE };
  const change = { [`${HIRE}/KayakRepairQuote.kt`]: ["package com.example.marina.hire", "", "data class KayakRepairQuote(val kayakId: String, val damage: String, val readyOn: String, val currency: String)"] };

  // when
  const relations = variantTypesOf(base, change);

  // then
  assert.deepEqual(relations, []);
});

test("should not join a new paddleboard hire quote with a kayak hire quote of another folder", () => {
  // given
  const base = { [`${REPAIR}/KayakHireQuote.kt`]: ["package com.example.marina.repair", "", KAYAK_HIRE_QUOTE[2]] };
  const change = { [`${HIRE}/PaddleboardHireQuote.kt`]: PADDLEBOARD_HIRE_QUOTE };

  // when
  const relations = variantTypesOf(base, change);

  // then
  assert.deepEqual(relations, []);
});

test("should not join a request and a quote of the same craft, whose names differ only by the word that names the type in the code", () => {
  // given
  const base = { [`${HIRE}/KayakHireQuote.kt`]: KAYAK_HIRE_QUOTE };
  const change = { [`${HIRE}/KayakHireRequest.kt`]: ["package com.example.marina.hire", "", "data class KayakHireRequest(val kayakId: String, val startsAt: String, val hours: Int)"] };

  // when
  const relations = variantTypesOf(base, change);

  // then
  assert.deepEqual(relations, []);
});

test("should not select 2 hire quotes that the change does not touch", () => {
  // given
  const base = { [`${HIRE}/KayakHireQuote.kt`]: KAYAK_HIRE_QUOTE, [`${HIRE}/PaddleboardHireQuote.kt`]: PADDLEBOARD_HIRE_QUOTE };
  const change = { [`${HIRE}/RateCard.kt`]: ["package com.example.marina.hire", "", "interface RateCard {", "    fun kayakHourlyRate(): Double", "}"] };

  // when
  const relations = variantTypesOf(base, change);

  // then
  assert.deepEqual(relations, []);
});

test("should write the head of each type with its variant word, its members and its lines for the judge", () => {
  // given
  const base = { [`${HIRE}/KayakHireQuote.kt`]: KAYAK_HIRE_QUOTE };
  const change = { [`${HIRE}/PaddleboardHireQuote.kt`]: PADDLEBOARD_HIRE_QUOTE };
  const [codeUnderReview] = buildVariantTypesCodeUnderReview({ variantTypes: variantTypesOf(base, change) });

  // when
  const text = formatDesignRelationText(codeUnderReview, { repositoryRoot: "/repo" });

  // then
  assert.deepEqual(text.split("\n").filter(line => /^(Path|Name pattern|Type|Members|Named together):/.test(line)), [
    `Path: ${HIRE}/PaddleboardHireQuote.kt`,
    "Name pattern: `*HireQuote`",
    `Type: \`PaddleboardHireQuote\` · ${HIRE}/PaddleboardHireQuote.kt:3 · created · variant word \`paddleboard\``,
    "Members: `paddleboardId` at 3, `startsAt` at 3, `hours` at 3, `price` at 3",
    `Type: \`KayakHireQuote\` · ${HIRE}/KayakHireQuote.kt:3 · unchanged · variant word \`kayak\``,
    "Members: `kayakId` at 3, `startsAt` at 3, `hours` at 3, `price` at 3",
    "Named together: none",
  ]);
});

test("should list the union line of a GraphQL schema as the line that names a day mooring and a season mooring together", () => {
  // given
  const change = {
    [`${SCHEMA}/mooring.graphqls`]: [
      "union Mooring = DayMooring | SeasonMooring",
      "",
      "type DayMooring {", "    slipId: ID!", "    boatName: String!", "    leavesOn: String!", "}",
      "",
      "type SeasonMooring {", "    slipId: ID!", "    boatName: String!", "    season: Int!", "}",
    ],
  };

  // when
  const [relation] = variantTypesOf({}, change);

  // then
  assert.deepEqual(relation.namedTogether, [{ path: `${SCHEMA}/mooring.graphqls`, line: 1, text: "union Mooring = DayMooring | SeasonMooring" }]);
});
