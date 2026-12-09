import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { findCallsOnLine } = await import(path.join(scripts, "code/extract/abstractions/method/generic/calls/CallReading.mjs"));
const { isAnExpressionQualifier, namesAQualifier } = await import(path.join(scripts, "code/graph/relations/Reference.mjs"));

const qualifierOfTheCall = (line, callee) => findCallsOnLine(line, "java").find(call => call.callee === callee).qualifier;

test("should mark the qualifier as an expression when the receiver of a booking follows the result of a call", () => {
  // given
  const line = "String city = findBooking(bookingId).guest.getHomeCity();";

  // when
  const qualifier = qualifierOfTheCall(line, "getHomeCity");

  // then
  assert.equal(isAnExpressionQualifier(qualifier), true);
  assert.equal(namesAQualifier(qualifier), false);
});

test("should name the qualifier when the receiver of a booking follows a named booking", () => {
  // given
  const line = "String city = booking.guest.getHomeCity();";

  // when
  const qualifier = qualifierOfTheCall(line, "getHomeCity");

  // then
  assert.equal(qualifier, "booking");
  assert.equal(isAnExpressionQualifier(qualifier), false);
  assert.equal(namesAQualifier(qualifier), true);
});

test("should name no qualifier when a guest is called on directly", () => {
  // given
  const line = "String city = guest.getHomeCity();";

  // when
  const qualifier = qualifierOfTheCall(line, "getHomeCity");

  // then
  assert.equal(isAnExpressionQualifier(qualifier), false);
  assert.equal(namesAQualifier(qualifier), false);
});
