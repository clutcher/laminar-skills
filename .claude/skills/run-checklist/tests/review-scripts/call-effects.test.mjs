import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readCallEffects } = await import(path.join(scripts, "code/extract/finders/LanguageStrategies.mjs"));

test("should read a Java stream map as a loop over the items and a ledger lookup as no loop", () => {
  // given
  const java = readCallEffects("java");

  // when
  const mapLoops = java.isALoopCallee("map");
  const lookupLoops = java.isALoopCallee("findBooking");

  // then
  assert.equal(mapLoops, true);
  assert.equal(lookupLoops, false);
});

test("should keep a Java list in memory and a booking repository outside it", () => {
  // given
  const java = readCallEffects("java");

  // when
  const listInMemory = java.holdsInMemory("ArrayList");
  const repositoryInMemory = java.holdsInMemory("BookingRepository");

  // then
  assert.equal(listInMemory, true);
  assert.equal(repositoryInMemory, false);
});

test("should read the clock of a Java fare quote as a hidden dependency and a static list factory as none", () => {
  // given
  const java = readCallEffects("java");
  const clockLine = "LocalDate departure = LocalDate.now();";
  const listLine = "List<Seat> seats = List.of(window, aisle);";

  // when
  const clockHides = java.holdsAHiddenDependency([clockLine]);
  const listHides = java.holdsAHiddenDependency([listLine]);

  // then
  assert.equal(clockHides, true);
  assert.equal(listHides, false);
});

test("should give a language with no call effects of its own no loop callee and no hidden dependency", () => {
  // given
  const ada = readCallEffects("ada");

  // when
  const forEachLoops = ada.isALoopCallee("forEach");
  const staticCallHides = ada.holdsAHiddenDependency(["Fares.Quote(Route);"]);

  // then
  assert.equal(forEachLoops, false);
  assert.equal(staticCallHides, false);
});
