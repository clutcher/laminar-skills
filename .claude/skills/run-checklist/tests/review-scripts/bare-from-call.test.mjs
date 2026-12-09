import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { findCallsOnLine } = await import(path.join(scripts, "code/extract/abstractions/method/generic/calls/CallReading.mjs"));

const calleesOf = (code, diffDriver) => findCallsOnLine(code, diffDriver).map(call => call.callee);

test("should read a bare call named from as a call in Java, where it is an ordinary method name", () => {
  // given
  const code = "        return from(session).or(() -> fromRequest(request)).orElseGet(HireWindow::standard);";

  // when
  const callees = calleesOf(code, "java");

  // then
  assert.deepEqual(callees.slice(0, 2), ["from", "or"]);
});

test("should never read from as a call in Python or SQL, where it is a keyword", () => {
  // given
  const python = "from (rental.desk) import HireWindow";
  const sql = "select count(*) from (select bike_code from hires) counted";

  // when
  const callees = [...calleesOf(python, "python"), ...calleesOf(sql, "sql")];

  // then
  assert.ok(!callees.includes("from"));
});

test("should read a bare call that shares its name with a built-in member of every object as an ordinary call", () => {
  // given
  const code = "    const label = toString(hire.window); const fresh = constructor(hire.bike);";

  // when
  const callees = calleesOf(code, "javascript");

  // then
  assert.ok(callees.includes("toString"));
  assert.ok(callees.includes("constructor"));
});
