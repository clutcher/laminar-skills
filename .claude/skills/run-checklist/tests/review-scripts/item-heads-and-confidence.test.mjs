import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { formatItem } = await import(path.join(scripts, "review/render/sections/ItemText.mjs"));
const { buildDraftReport } = await import(path.join(scripts, "review/merge/draft/DraftReport.mjs"));

const FACTORY = "lighthouse-rota/src/test/java/com/example/rota/in/graphql/KeeperShiftRequestFactory.java";

const findingOf = ({ possibleFindingId, displayName, from, to, confidence = "high", whatWouldConfirm }) => ({
  possibleFindingId, displayName, file: FACTORY, line: from, ownLines: { from, to }, check: "S2", track: "SIMPLICITY",
  judgeType: "judge-simplicity-method", scale: "METHOD", confidence, whatWouldConfirm,
  summary: "the request factory builds the shift request from 6 loose values", direction: "pass the shift as 1 value",
});

const groupOf = (id, finding) => ({ id, inChange: true, possibleFindings: [finding] });

const readHeads = draft => draft.split("\n").filter(line => /^\d+\. /.test(line));

test("should add the line of the abstraction to the head when 2 items sit on overloads of 1 method in 1 file", () => {
  // given
  const groups = [
    groupOf("G1", findingOf({ possibleFindingId: "U1|S2", displayName: "KeeperShiftRequestFactory#shiftRequestFor", from: 74, to: 83 })),
    groupOf("G2", findingOf({ possibleFindingId: "U2|S2", displayName: "KeeperShiftRequestFactory#shiftRequestFor", from: 85, to: 91 })),
    groupOf("G3", findingOf({ possibleFindingId: "U3|S2", displayName: "KeeperShiftRequestFactory#anyShiftRequestFor", from: 93, to: 97 })),
  ];

  // when
  const heads = readHeads(buildDraftReport(groups));

  // then
  assert.deepEqual(heads, [
    "1. [G1] Method `shiftRequestFor` in `KeeperShiftRequestFactory` · line 74",
    "2. [G2] Method `shiftRequestFor` in `KeeperShiftRequestFactory` · line 85",
    "3. [G3] Method `anyShiftRequestFor` in `KeeperShiftRequestFactory`",
  ]);
});

test("should keep the head as it is when 2 items of different checks sit on the same method", () => {
  // given
  const sameMethod = findingOf({ possibleFindingId: "U6|S2", displayName: "KeeperShiftRequestFactory#shiftRequestFor", from: 74, to: 83 });
  const groups = [groupOf("G1", sameMethod), groupOf("G2", { ...sameMethod, possibleFindingId: "U7|S5", check: "S5", judgeType: "judge-simplicity-comment" })];

  // when
  const heads = readHeads(buildDraftReport(groups));

  // then
  assert.deepEqual(heads, [
    "1. [G1] Method `shiftRequestFor` in `KeeperShiftRequestFactory`",
    "2. [G2] Method `shiftRequestFor` in `KeeperShiftRequestFactory`",
  ]);
});

test("should keep the head as it is when only 1 of 2 items on the same name knows where its abstraction starts", () => {
  // given
  const withItsLines = findingOf({ possibleFindingId: "U8|S2", displayName: "KeeperShiftRequestFactory#shiftRequestFor", from: 74, to: 83 });
  const withAQuotedLineOnly = { ...withItsLines, possibleFindingId: "U9|CD2", check: "CD2", ownLines: null, line: 78 };
  const groups = [groupOf("G1", withItsLines), groupOf("G2", withAQuotedLineOnly)];

  // when
  const heads = readHeads(buildDraftReport(groups));

  // then
  assert.deepEqual(heads, [
    "1. [G1] Method `shiftRequestFor` in `KeeperShiftRequestFactory`",
    "2. [G2] Method `shiftRequestFor` in `KeeperShiftRequestFactory`",
  ]);
});

test("should print only the confidence word when a moderate finding has nothing written on what would confirm it", () => {
  // given
  const finding = findingOf({ possibleFindingId: "U4|S2", displayName: "KeeperShiftRequestFactory#shiftRequestFor", from: 74, to: 83, confidence: "moderate", whatWouldConfirm: "" });

  // when
  const confidenceLine = formatItem([finding], 1).split("\n").find(line => line.includes("Confidence"));

  // then
  assert.equal(confidenceLine.trim(), "- Confidence: Moderate.");
});

test("should print what would confirm a low finding after its confidence word when the judge wrote it", () => {
  // given
  const finding = findingOf({ possibleFindingId: "U5|S2", displayName: "KeeperShiftRequestFactory#shiftRequestFor", from: 74, to: 83, confidence: "low", whatWouldConfirm: "a caller that passes the keeper and the shift apart" });

  // when
  const confidenceLine = formatItem([finding], 1).split("\n").find(line => line.includes("Confidence"));

  // then
  assert.equal(confidenceLine.trim(), "- Confidence: Low. To confirm: a caller that passes the keeper and the shift apart.");
});
