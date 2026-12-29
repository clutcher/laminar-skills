import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { ContextAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/ContextAbstractions.mjs"));
const { DeclaredAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/DeclaredAbstractions.mjs"));

const createRecord = (id, scale, name, fromLine, toLine) => ({ id, scale, name, places: [{ source: "OrderStore.java", fromLine, toLine }] });

const createContexts = (...abstractions) => new ContextAbstractions({ abstractionsOfTheRun: new DeclaredAbstractions(abstractions) });

const createMethod = (changes = {}) => ({ scale: "method", source: "OrderStore.java", name: "save", fullName: "OrderStore#save", fromLine: 5, toLine: 8, ...changes });

for (const [condition, declaration] of [
  ["a method at its lines", createMethod()],
  ["a method that starts at its line and ends elsewhere", createMethod({ toLine: 9 })],
  ["a type whose lines cross those of the abstraction", { scale: "class", source: "OrderStore.java", name: "OrderStore", fullName: "OrderStore", fromLine: 3, toLine: 20 }],
]) {
  test(`should give the id of the abstraction of the run for ${condition}`, () => {
    // given
    const contexts = createContexts(createRecord("A1", "class", "OrderStore", 1, 20), createRecord("A2", "method", "save", 5, 8));

    // when
    const id = contexts.giveIdOf(declaration);

    // then
    assert.equal(id, declaration.scale === "class" ? "A1" : "A2");
    assert.deepEqual(contexts.list(), []);
  });
}

test("should make 1 context abstraction for a method that has no abstraction and number a second one of its name", () => {
  // given
  const contexts = createContexts(createRecord("A2", "method", "save", 30, 33));

  // when
  const ids = [createMethod(), createMethod(), createMethod({ fromLine: 12, toLine: 14 })].map(method => contexts.giveIdOf(method));

  // then
  assert.deepEqual(ids, ["context:OrderStore.java:OrderStore#save", "context:OrderStore.java:OrderStore#save", "context:OrderStore.java:OrderStore#save~2"]);
  assert.deepEqual(contexts.list().map(({ abstraction }) => [abstraction.name, abstraction.reviewScope, abstraction.places[0].fromLine]), [["save", "context only", 5], ["save", "context only", 12]]);
});
