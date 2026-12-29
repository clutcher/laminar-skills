import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstraction, createAbstractionsFile, createChange, createStatedText, REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "../abstraction-review/abstractionsFixture.mjs";

const { PartialMarks } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../abstractions/PartialMarks.mjs"));

const SLOT_ID = "design:/slot";

const DAY_ID = "design:/slot/day";

const createSlot = overrides => createAbstraction({ id: SLOT_ID, name: "Slot", ...overrides });

const createDay = () => createAbstraction({ id: DAY_ID, enclosingAbstractionId: SLOT_ID });

const createSlotChange = overrides => createChange(SLOT_ID, "modified", createStatedText("adds a field"), overrides);

const createFile = (abstractions, changes) => createAbstractionsFile(abstractions, [], changes);

const listMarkedIds = (abstractions, changes) => new PartialMarks(createFile(abstractions, changes)).listAbstractionIdsToMarkPartial();

test("should mark a modified abstraction partial when it states no inner abstraction and no internals", () => {
  // given
  const file = createFile([createSlot()], [createSlotChange()]);

  // when
  const marked = new PartialMarks(file).createAbstractionsFileWithThePartialMarks();

  // then
  assert.equal(marked.changes[0].isStatedOnlyInPart, true);
});

test("should keep a modified abstraction whole when it states an inner abstraction", () => {
  // given
  const changes = [createSlotChange(), createChange(DAY_ID, "created", createStatedText("adds a field"))];

  // when
  const ids = listMarkedIds([createSlot(), createDay()], changes);

  // then
  assert.deepEqual(ids, []);
});

test("should keep a modified abstraction whole when it states internals", () => {
  // given
  const slot = createSlot({ internals: createStatedText("holds a day and a window") });

  // when
  const ids = listMarkedIds([slot], [createSlotChange()]);

  // then
  assert.deepEqual(ids, []);
});

test("should mark a modified abstraction partial when its only inner abstraction is removed", () => {
  // given
  const changes = [createSlotChange(), createChange(DAY_ID, "removed", createStatedText("removes the field"))];

  // when
  const ids = listMarkedIds([createSlot(), createDay()], changes);

  // then
  assert.deepEqual(ids, [SLOT_ID]);
});

test("should mark no abstraction that is created, unchanged, removed or has no change", () => {
  // given
  const abstractions = ["design:/a", "design:/b", "design:/c", "design:/d"].map(id => createAbstraction({ id }));
  const changes = [
    createChange("design:/a", "created", createStatedText("adds it")),
    createChange("design:/b", "unchanged", createStatedText("stays")),
    createChange("design:/c", "removed", createStatedText("removes it")),
  ];

  // when
  const ids = listMarkedIds(abstractions, changes);

  // then
  assert.deepEqual(ids, []);
});

for (const [condition, isStatedOnlyInPart] of [["marked partial already", true], ["said not to be partial by a person", false]]) {
  test(`should not change a change that is ${condition}`, () => {
    // given
    const changes = [createSlotChange({ isStatedOnlyInPart })];

    // when
    const ids = listMarkedIds([createSlot()], changes);

    // then
    assert.deepEqual(ids, []);
  });
}
