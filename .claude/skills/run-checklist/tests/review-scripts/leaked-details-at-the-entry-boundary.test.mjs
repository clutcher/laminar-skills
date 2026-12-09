import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { applyTheConfidenceCeilings } = await import(path.join(scripts, "review/merge/filing/ConfidenceCeilings.mjs"));
const { placeTheFindingsByTheirCodeUnderReview } = await import(path.join(scripts, "review/merge/abstractions/AbstractionOfTheCodeUnderReview.mjs"));

const SCHEMA_FILE = "harbour-api/src/main/resources/graphql/berth.graphqls";
const BERTH_CARD = "harbour-web/src/berth/BerthCard.tsx";

const THE_BERTH_CLASS = { path: SCHEMA_FILE, line: 9, to: 9, sameNameOnOtherTypes: ["Mooring"], stopped: ["read place limit in harbour-web"] };

const THE_ENTRY_BOUNDARY_CALL = { id: "U7", track: "ENTRY_BOUNDARY", path: SCHEMA_FILE, lines: { from: 5, to: 5 }, boundaries: [THE_BERTH_CLASS] };

const ruleDecidedByTheCaller = check => ({
  codeUnderReviewId: "U7", check, confidence: "high",
  abstractionPlace: { file: BERTH_CARD, line: 14 }, evidence: [{ file: BERTH_CARD, lines: [14] }],
  summary: "The berth card decides whether a vessel may moor from the berth class it receives.",
});

test("should keep a Leaked Details finding of the entry boundary judge on the caller line it names", () => {
  // given
  const findings = [ruleDecidedByTheCaller("D3")];

  // when
  const placed = placeTheFindingsByTheirCodeUnderReview(findings, [THE_ENTRY_BOUNDARY_CALL]);

  // then
  assert.deepEqual(placed[0].abstractionPlace, { file: BERTH_CARD, line: 14 });
});

test("should move a repeated decision of the entry boundary judge onto its 1 entry boundary", () => {
  // given
  const findings = [ruleDecidedByTheCaller("S1")];

  // when
  const placed = placeTheFindingsByTheirCodeUnderReview(findings, [THE_ENTRY_BOUNDARY_CALL]);

  // then
  assert.deepEqual(placed[0].abstractionPlace, { file: SCHEMA_FILE, line: 9 });
});

test("should hold a Leaked Details finding of the entry boundary judge at moderate and say more callers may exist where its caller search was limited", () => {
  // given
  const findings = [ruleDecidedByTheCaller("D3")];

  // when
  const capped = applyTheConfidenceCeilings(findings, [THE_ENTRY_BOUNDARY_CALL]);

  // then
  assert.equal(capped[0].confidence, "moderate");
  assert.equal(capped[0].whatWouldConfirm, "More callers may exist, because the search stopped at the read place limit in harbour-web.");
});
