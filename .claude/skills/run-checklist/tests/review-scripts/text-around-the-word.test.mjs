import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { findTextAroundTheWord } = await import(path.join(scripts, "code/inputs/source/text/TextAroundAWord.mjs"));

test("should split a method head at the declared name and not at a longer word that holds it", () => {
  // given
  const head = "public <T> List<T> findOrdersOf(Customer customer, findOrders filter)";

  // when
  const around = findTextAroundTheWord(head, "findOrders");

  // then
  assert.deepEqual(around, { before: "public <T> List<T> findOrdersOf(Customer customer, ", after: " filter)" });
});

test("should find nothing around a name the head does not declare", () => {
  // given
  const head = "fun cancelBooking(bookingId: Long): Booking";

  // when
  const around = findTextAroundTheWord(head, "confirmBooking");

  // then
  assert.equal(around, null);
});
