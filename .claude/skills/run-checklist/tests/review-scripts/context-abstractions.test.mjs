import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { ContextAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/ContextAbstractions.mjs"));
const { EnclosingFolders } = await import(path.join(scripts, "review/prepare/abstractions/EnclosingFolders.mjs"));

const createListedPlace = heading => ({ source: "folders.txt", heading, fromLine: 1, toLine: 1 });

const createContextAbstractions = () => new ContextAbstractions({ createFolderPlace: createListedPlace, createFilePlace: createListedPlace, countLines: () => 9 });

const createModule = (id, folderPath) => ({ id, path: folderPath, isASystem: false });

const createSystem = (id, folderPath) => ({ id, path: folderPath, isASystem: true });

const listContexts = contextAbstractions => contextAbstractions.list().map(({ abstraction }) => [abstraction.id, abstraction.enclosingAbstractionId]);

test("should enclose a folder by the folder record above it and make no context folder", () => {
  // given
  const contextAbstractions = createContextAbstractions();
  const folders = new EnclosingFolders([createModule("A1", "shop"), createModule("A2", "shop/order")]);

  // when
  const enclosingId = folders.findEnclosingIdOf(createModule("A2", "shop/order"), contextAbstractions);

  // then
  assert.deepEqual([enclosingId, listContexts(contextAbstractions)], ["A1", []]);
});

test("should make a context folder for each folder between a folder and the folder record above it", () => {
  // given
  const contextAbstractions = createContextAbstractions();
  const deep = createModule("A2", "shop/app/domain/order");
  const folders = new EnclosingFolders([createModule("A1", "shop"), deep]);

  // when
  const enclosingId = folders.findEnclosingIdOf(deep, contextAbstractions);

  // then
  assert.equal(enclosingId, "context:folders.txt:shop/app/domain");
  assert.deepEqual(listContexts(contextAbstractions), [["context:folders.txt:shop/app", "A1"], ["context:folders.txt:shop/app/domain", "context:folders.txt:shop/app"]]);
  assert.deepEqual(folders.listFoldersBetween([deep]), ["shop/app/domain", "shop/app"]);
});

test("should give no enclosing folder to a folder directly in a system and to the folder of a system", () => {
  // given
  const contextAbstractions = createContextAbstractions();
  const folders = new EnclosingFolders([createSystem("A1", "shop"), createModule("A2", "shop/order"), createModule("A3", "shop")]);
  const directlyInTheSystem = new EnclosingFolders([createSystem("A1", "shop"), createModule("A2", "shop/order")]);

  // when
  const enclosingIds = [
    directlyInTheSystem.findEnclosingIdOf(createModule("A2", "shop/order"), contextAbstractions),
    folders.findEnclosingIdOf(createModule("A3", "shop"), contextAbstractions),
  ];

  // then
  assert.deepEqual([enclosingIds, listContexts(contextAbstractions)], [[undefined, undefined], []]);
});

test("should make no context folder when only a system stands above the folder", () => {
  // given
  const contextAbstractions = createContextAbstractions();
  const deep = createModule("A2", "shop/app/order");
  const folders = new EnclosingFolders([createSystem("A1", "shop"), deep]);

  // when
  folders.findEnclosingIdOf(deep, contextAbstractions);

  // then
  assert.deepEqual(listContexts(contextAbstractions), []);
});

test("should give no enclosing folder to a folder with no folder record and no system above it", () => {
  const contextAbstractions = createContextAbstractions();
  const folders = new EnclosingFolders([createModule("A1", "shop/order")]);

  const enclosingId = folders.findEnclosingIdOf(createModule("A1", "shop/order"), contextAbstractions);

  assert.deepEqual([enclosingId, listContexts(contextAbstractions)], [undefined, []]);
});

test("should make 1 context type for each declaration of a name at another line", () => {
  // given
  const contextAbstractions = createContextAbstractions();
  const createDeclaration = fromLine => ({ source: "shop/order.py", name: "Line", qualifiedName: "Line", fromLine, toLine: fromLine + 2 });

  // when
  const ids = [3, 3, 20].map(fromLine => contextAbstractions.addType(createDeclaration(fromLine)));

  // then
  assert.deepEqual(ids, ["context:shop/order.py:Line", "context:shop/order.py:Line", "context:shop/order.py:Line~2"]);
});
