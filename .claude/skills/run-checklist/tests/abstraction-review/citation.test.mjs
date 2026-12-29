import test from "node:test";
import assert from "node:assert/strict";
import { Citation } from "../../../../../plugins/laminar/skills/review/scripts/results/Citation.mjs";

const SOURCE_PATHS = Object.freeze(["design.md", "contract.md"]);

const createCitationOfFreeShipping = ({ source = "design.md", fromLine = 4, toLine = fromLine, text } = {}) =>
  new Citation({ field: "decision", recordId: "design:/free-shipping", place: { source, fromLine, toLine }, text });

test("should put the earlier source first when 2 citations stand in different sources", () => {
  // given
  const inTheLaterSource = createCitationOfFreeShipping({ source: "contract.md", fromLine: 2 });
  const inTheEarlierSource = createCitationOfFreeShipping({ fromLine: 9 });

  // when
  const citations = Citation.listEachOnceInPlaceOrder([inTheLaterSource, inTheEarlierSource], SOURCE_PATHS);

  // then
  assert.deepEqual(citations, [inTheEarlierSource, inTheLaterSource]);
});

test("should put the earlier line first when 2 citations stand in 1 source", () => {
  // given
  const onTheLaterLine = createCitationOfFreeShipping({ fromLine: 10 });
  const onTheEarlierLines = createCitationOfFreeShipping({ fromLine: 9, toLine: 12 });

  // when
  const citations = Citation.listEachOnceInPlaceOrder([onTheLaterLine, onTheEarlierLines], SOURCE_PATHS);

  // then
  assert.deepEqual(citations, [onTheEarlierLines, onTheLaterLine]);
});

test("should put the shorter place first when 2 citations start on 1 line", () => {
  // given
  const onSeveralLines = createCitationOfFreeShipping({ toLine: 6 });
  const onOneLine = createCitationOfFreeShipping();

  // when
  const citations = Citation.listEachOnceInPlaceOrder([onSeveralLines, onOneLine], SOURCE_PATHS);

  // then
  assert.deepEqual(citations, [onOneLine, onSeveralLines]);
});

test("should list a citation once when 2 findings cite the same text at the same place", () => {
  // given
  const citedText = "orders ship free above 50 euros";
  const citationOfTheFirstFinding = createCitationOfFreeShipping({ text: citedText });
  const citationOfTheSecondFinding = createCitationOfFreeShipping({ text: citedText });

  // when
  const citations = Citation.listEachOnceInPlaceOrder([citationOfTheFirstFinding, citationOfTheSecondFinding], SOURCE_PATHS);

  // then
  assert.deepEqual(citations, [citationOfTheFirstFinding]);
});
