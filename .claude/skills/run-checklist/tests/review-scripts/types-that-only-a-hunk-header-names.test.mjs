import test from "node:test";
import assert from "node:assert/strict";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAPatch } from "./review-of-a-change-fixture.mjs";

const createPatch = (path, header, lines) => [`diff --git a/${path} b/${path}`, `--- a/${path}`, `+++ b/${path}`, `@@ -40,3 +40,3 @@ ${header}`, ...lines, ""].join("\n");

// The patch shows no line of the type, so the review knows its name and nothing else of it.
const PATCH_BY_CASE_MAP = new Map([
  ["a GraphQL type", { type: "Order", member: "title", patch: createPatch("src/schema.graphqls", "type Order {", ["   id: ID!", "-  name: String", "+  title: String", " }"]) }],
  ["a PHP namespace", { member: "load", patch: createPatch("src/Orders.php", "namespace App\\Orders;", ["     public function load($id) {", "-        return $this->repo->get($id);", "+        return $this->repo->find($id);", " }"]) }],
]);

for (const [name, { type, member, patch }] of PATCH_BY_CASE_MAP) {
  test(`should review a patch whose hunk header alone names ${name}`, async () => {
    // when
    const review = await answerTheReview(planTheReviewOfAPatch(patch));

    // then
    const names = review.given.abstractionsFile.listAbstractionsAndDecisions().map(abstraction => abstraction.name);
    assert.ok(names.includes(member), names.join(", "));
    assert.ok(type === undefined || names.includes(type), names.join(", "));
    assert.ok(review.asked.length > 0);
  });
}
