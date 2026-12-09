import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { findMethodsOfTheNearestSupertype, walkSupertypeSteps } = await import(path.join(scripts, "code/extract/calls/resolution/SupertypeWalk.mjs"));

const SUPERTYPES = new Map([
  ["ExpressTicket", ["Ticket", "Refundable"]],
  ["Ticket", ["Document"]],
  ["Refundable", []],
  ["Document", []],
]);

const METHODS = new Map([
  ["Ticket", ["price", "validate"]],
  ["Refundable", ["refund", "validate"]],
  ["Document", ["print", "validate"]],
]);

const stepsFrom = start => walkSupertypeSteps(start, { readName: name => name, listSupertypes: name => SUPERTYPES.get(name), resolve: type => type.simple });

const methodsNamed = name => supertype => (METHODS.get(supertype) || []).filter(method => method === name).map(method => `${supertype}.${method}`);

test("should take a method from the nearest supertype that declares it", () => {
  // given
  const start = "ExpressTicket";

  // when
  const found = findMethodsOfTheNearestSupertype(stepsFrom(start), methodsNamed("validate"));

  // then
  assert.deepEqual(found, ["Ticket.validate"]);
});

test("should walk past the supertypes that do not declare the method", () => {
  // given
  const start = "ExpressTicket";

  // when
  const found = findMethodsOfTheNearestSupertype(stepsFrom(start), methodsNamed("print"));

  // then
  assert.deepEqual(found, ["Document.print"]);
});

test("should find nothing when no supertype declares the method", () => {
  // given
  const start = "ExpressTicket";

  // when
  const found = findMethodsOfTheNearestSupertype(stepsFrom(start), methodsNamed("cancel"));

  // then
  assert.deepEqual(found, []);
});
