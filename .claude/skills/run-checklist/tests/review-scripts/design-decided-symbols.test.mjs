import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findDecidedVisibilityDefects, findSharedMemberDefects } = await import(path.join(scripts, "check/DecidedSymbols.mjs"));

const LOANS = "src/main/java/library/loans";

const HOLDS = `${LOANS}/holds`;

const SHELF = `${LOANS}/shelf`;

const HOLD_SCHEDULER_FILE = `${LOANS}/HoldScheduler.java`;

const MOVED_HOLD_SCHEDULER_FILE = `${HOLDS}/HoldScheduler.java`;

const SHELF_REPOSITORY_FILE = `${LOANS}/ShelfRepository.java`;

const MOVED_SHELF_REPOSITORY_FILE = `${SHELF}/ShelfRepository.java`;

const SHELF_REPOSITORY_TEXT = "class ShelfRepository {\n  int releaseHeldCopies() {\n    return copies.releaseAt(HoldScheduler.HELD_COPY_RETURN_TIME);\n  }\n}\n";

const HOLD_SCHEDULER_TEXT = "public class HoldScheduler {\n  static final Instant HELD_COPY_RETURN_TIME = Instant.MAX;\n}\n";

const HELD_COPY_RETURN_TIME = { name: "HELD_COPY_RETURN_TIME", type: "Instant" };

const createTheTree = textOfFileMap => ({
  describe: () => "a fake tree",
  readFileText: file => textOfFileMap.get(file) ?? null,
  listFilesThatHoldEveryWord: words => [...textOfFileMap.keys()].filter(file => words.every(word => textOfFileMap.get(file).includes(word))),
});

const createTheHoldScheduler = (file, fields) => ({ file, kindWord: "class", name: "HoldScheduler", exposed: true, fields, methods: [] });

const createTheModel = (classes, folders, decisions = {}) => createDesignModel({ version: 1, folders, classes, decisions });

const SCHEDULER_MOVED = { path: HOLDS, kind: "created", innerAbstractions: [{ name: "HoldScheduler.java", kind: "moved", oldPath: HOLD_SCHEDULER_FILE }] };

const SCHEDULER_MODIFIED = { path: LOANS, kind: "modified", innerAbstractions: [{ name: "HoldScheduler.java", kind: "modified" }] };

const listSentences = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`);

test("should report a defect when a move separates a field without visibility from its reader in the tree", () => {
  // given
  const model = createTheModel([createTheHoldScheduler(MOVED_HOLD_SCHEDULER_FILE, [HELD_COPY_RETURN_TIME])], [SCHEDULER_MOVED]);
  const tree = createTheTree(new Map([[HOLD_SCHEDULER_FILE, HOLD_SCHEDULER_TEXT], [SHELF_REPOSITORY_FILE, SHELF_REPOSITORY_TEXT]]));

  // when
  const defects = findSharedMemberDefects(model, tree);

  // then
  assert.deepEqual(listSentences(defects), [`shared-member-without-visibility false classes[0].fields[0] HoldScheduler#HELD_COPY_RETURN_TIME is read from another folder after the change, by ${SHELF_REPOSITORY_FILE}, and the model gives it no \`visibility\`; give the field the \`visibility\` its readers need, or place the readers or the field so they share a folder`]);
});

test("should report nothing when the model gives the separated field a visibility its readers can read through", () => {
  // given
  const model = createTheModel([createTheHoldScheduler(MOVED_HOLD_SCHEDULER_FILE, [{ ...HELD_COPY_RETURN_TIME, visibility: "public" }])], [SCHEDULER_MOVED]);
  const tree = createTheTree(new Map([[HOLD_SCHEDULER_FILE, HOLD_SCHEDULER_TEXT], [SHELF_REPOSITORY_FILE, SHELF_REPOSITORY_TEXT]]));

  // when
  const defects = findSharedMemberDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report a defect when the model gives the separated field the visibility package-private", () => {
  // given
  const model = createTheModel([createTheHoldScheduler(MOVED_HOLD_SCHEDULER_FILE, [{ ...HELD_COPY_RETURN_TIME, visibility: "package-private" }])], [SCHEDULER_MOVED]);
  const tree = createTheTree(new Map([[HOLD_SCHEDULER_FILE, HOLD_SCHEDULER_TEXT], [SHELF_REPOSITORY_FILE, SHELF_REPOSITORY_TEXT]]));

  // when
  const defects = findSharedMemberDefects(model, tree);

  // then
  assert.match(defects[0].sentence, /gives it the visibility package-private, which a class of another folder cannot read through/);
});

test("should place a reader of the tree at the file the model moves it to", () => {
  // given
  const model = createTheModel([createTheHoldScheduler(HOLD_SCHEDULER_FILE, [HELD_COPY_RETURN_TIME])], [SCHEDULER_MODIFIED, { path: SHELF, kind: "created", innerAbstractions: [{ name: "ShelfRepository.java", kind: "moved", oldPath: SHELF_REPOSITORY_FILE }] }]);
  const tree = createTheTree(new Map([[HOLD_SCHEDULER_FILE, HOLD_SCHEDULER_TEXT], [SHELF_REPOSITORY_FILE, SHELF_REPOSITORY_TEXT]]));

  // when
  const defects = findSharedMemberDefects(model, tree);

  // then
  assert.match(defects[0].sentence, new RegExp(`by ${MOVED_SHELF_REPOSITORY_FILE}, and`));
});

test("should report nothing when a file of the tree already reads the field from another folder", () => {
  // given
  const counterFile = `${SHELF}/ShelfCounter.java`;
  const model = createTheModel([createTheHoldScheduler(MOVED_HOLD_SCHEDULER_FILE, [HELD_COPY_RETURN_TIME])], [SCHEDULER_MOVED]);
  const tree = createTheTree(new Map([[HOLD_SCHEDULER_FILE, HOLD_SCHEDULER_TEXT], [SHELF_REPOSITORY_FILE, SHELF_REPOSITORY_TEXT], [counterFile, "class ShelfCounter {\n  Instant readReturnTime() {\n    return HoldScheduler.HELD_COPY_RETURN_TIME;\n  }\n}\n"]]));

  // when
  const defects = findSharedMemberDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report a defect when a body of the model reads a new field from another folder", () => {
  // given
  const shelfReader = { file: MOVED_SHELF_REPOSITORY_FILE, kindWord: "class", name: "ShelfRepository", exposed: false, fields: [], methods: [{ visibility: "public", name: "releaseHeldCopies", parameters: [], returns: "int", body: "return copies.releaseAt(HoldScheduler.HELD_COPY_RETURN_TIME);" }] };
  const model = createTheModel([createTheHoldScheduler(HOLD_SCHEDULER_FILE, [HELD_COPY_RETURN_TIME]), shelfReader], [SCHEDULER_MODIFIED, { path: SHELF, kind: "created", innerAbstractions: [{ name: "ShelfRepository.java", kind: "created" }] }]);

  // when
  const defects = findSharedMemberDefects(model, null);

  // then
  assert.deepEqual(defects.map(defect => defect.path), ["classes[0].fields[0]"]);
});

test("should report nothing for a constant of an enum, which every reader of the enum reads", () => {
  // given
  const holdState = { file: MOVED_HOLD_SCHEDULER_FILE, kindWord: "enum", name: "HoldScheduler", exposed: true, fields: [HELD_COPY_RETURN_TIME], methods: [] };
  const model = createTheModel([holdState], [SCHEDULER_MOVED]);
  const tree = createTheTree(new Map([[HOLD_SCHEDULER_FILE, HOLD_SCHEDULER_TEXT], [SHELF_REPOSITORY_FILE, SHELF_REPOSITORY_TEXT]]));

  // when
  const defects = findSharedMemberDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when a decided text names a visibility of a field that the model gives none", () => {
  // given
  const model = createTheModel([createTheHoldScheduler(HOLD_SCHEDULER_FILE, [HELD_COPY_RETURN_TIME])], [SCHEDULER_MODIFIED]);
  const decidedList = [{ displayName: "ShelfRepository", check: "CP3", reason: "question to the author", says: "HELD_COPY_RETURN_TIME stays package-private beside its readers.", decidedBy: "user" }];

  // when
  const defects = findDecidedVisibilityDefects(model, decidedList);

  // then
  assert.deepEqual(listSentences(defects), ["decided-visibility-not-in-model true HELD_COPY_RETURN_TIME the decided list on ShelfRepository names a visibility of HELD_COPY_RETURN_TIME, package-private, and the model gives HELD_COPY_RETURN_TIME no `visibility`; give it the visibility the decision names, or answer why another one holds"]);
});

test("should report a recheck case when a decided text gives a renamed field another visibility than the model", () => {
  // given
  const model = createTheModel([createTheHoldScheduler(HOLD_SCHEDULER_FILE, [{ name: "HOLD_RETURN_TIME", oldName: "HELD_COPY_RETURN_TIME", type: "Instant", visibility: "public" }])], [SCHEDULER_MODIFIED], { stops: [{ reason: "fix-changes-the-model", at: "HoldScheduler", says: "`HoldScheduler#HELD_COPY_RETURN_TIME` stays package-private by the recorded decision.", plan: 1, group: 1 }] });

  // when
  const defects = findDecidedVisibilityDefects(model, []);

  // then
  assert.deepEqual(listSentences(defects), ["decided-visibility-not-in-model true HoldScheduler#HELD_COPY_RETURN_TIME decisions.stops at HoldScheduler gives HoldScheduler#HELD_COPY_RETURN_TIME the visibility package-private, and the model gives it public; give the visibility the decision names, or answer why the model differs"]);
});

test("should report nothing when a decided text names no visibility", () => {
  // given
  const model = createTheModel([createTheHoldScheduler(HOLD_SCHEDULER_FILE, [HELD_COPY_RETURN_TIME])], [SCHEDULER_MODIFIED]);
  const decidedList = [{ displayName: "ShelfRepository", check: "S2", reason: "fix apart", says: "HELD_COPY_RETURN_TIME keeps its name until the shelf rework.", decidedBy: "user" }];

  // when
  const defects = findDecidedVisibilityDefects(model, decidedList);

  // then
  assert.deepEqual(defects, []);
});

test("should know the key visibility on a field of the model", () => {
  // given
  const model = createTheModel([createTheHoldScheduler(HOLD_SCHEDULER_FILE, [{ ...HELD_COPY_RETURN_TIME, visibility: "public" }])], [SCHEDULER_MODIFIED]);

  // when
  const unknownKeys = model.unknownKeys;

  // then
  assert.deepEqual(unknownKeys, []);
});
