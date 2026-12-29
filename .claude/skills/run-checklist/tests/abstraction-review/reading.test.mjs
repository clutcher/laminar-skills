import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { ReadingBuilder, UnreadReason } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "reading/Reading.mjs"));

const createText = (text, fromLine) => ({ text, fromLine, toLine: fromLine });

test("should list each line that is not blank and that nothing covers as unread", () => {
  // given
  const builder = new ReadingBuilder({ lines: ["flowchart TD", "A[Cart]", "", "A --> B", "%% note", "???"], firstLine: 10 });
  builder.addSkippedLine(10);
  builder.addAbstraction({ key: "A", name: createText("Cart", 11), reason: "box of a flowchart" });
  builder.addRelation({ fromKey: "A", toKey: "B", text: createText("A --> B", 13) });
  builder.addSkippedLine(14);

  // when
  const reading = builder.createReading();

  // then
  assert.deepEqual(reading.unread, [{ fromLine: 15, toLine: 15, reason: UnreadReason.UNKNOWN_LINE }]);
});

test("should leave out the keys that the reader did not state and give an empty list of limits", () => {
  // given
  const builder = new ReadingBuilder();
  builder.addAbstraction({ key: "A", name: createText("Cart", 1), reason: "box of a flowchart" });
  builder.addRelation({ fromKey: "A", toKey: "B", text: createText("A --> B", 2) });

  // when
  const reading = builder.createReading();

  // then
  assert.deepEqual(reading.abstractions, [{ key: "A", name: createText("Cart", 1), limits: [], reason: "box of a flowchart" }]);
  assert.deepEqual(reading.relations, [{ fromKey: "A", toKey: "B", text: createText("A --> B", 2) }]);
});

test("should keep an unread entry that covers no line and still list the unknown line", () => {
  // given
  const builder = new ReadingBuilder({ lines: ["total()"], firstLine: 3 });
  builder.addUnreadLines({ reason: "calls inside the code are not read as relations" });

  // when
  const reading = builder.createReading();

  // then
  assert.deepEqual(reading.unread, [
    { reason: "calls inside the code are not read as relations" },
    { fromLine: 3, toLine: 3, reason: UnreadReason.UNKNOWN_LINE },
  ]);
});
