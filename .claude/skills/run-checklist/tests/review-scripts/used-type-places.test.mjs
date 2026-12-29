import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));

const RENTALS = "bikes/src/main/java/com/example/bikes/rentals";
const DESK = `${RENTALS}/CounterDesk.java`;
const RENTAL_PRICE = `${RENTALS}/RentalPrice.java`;
const RENTAL_QUOTE = `${RENTALS}/RentalQuote.java`;
const DOCK_STORE = `${RENTALS}/DockStore.java`;
const JDBC_DOCK_STORE = `${RENTALS}/JdbcDockStore.java`;
const LATE_RETURN_RULES = `${RENTALS}/LateReturnRules.java`;

const THE_CHANGED_METHOD = "priceRental";

const BASE = {
  [DESK]: [
    "package com.example.bikes.rentals;",
    "",
    "public class CounterDesk {",
    "}",
  ],
  [RENTAL_PRICE]: [
    "package com.example.bikes.rentals;",
    "",
    "public record RentalPrice(int totalCents, String plan) {",
    "}",
  ],
  [RENTAL_QUOTE]: [
    "package com.example.bikes.rentals;",
    "",
    "public class RentalQuote {",
    "    private final int cents;",
    "",
    "    public RentalQuote(int cents) {",
    "        this.cents = cents;",
    "    }",
    "}",
  ],
  [DOCK_STORE]: [
    "package com.example.bikes.rentals;",
    "",
    "public interface DockStore {",
    "    boolean isFull(String dockId);",
    "}",
  ],
  [JDBC_DOCK_STORE]: [
    "package com.example.bikes.rentals;",
    "",
    "public class JdbcDockStore implements DockStore {",
    "    public boolean isFull(String dockId) { return false; }",
    "}",
  ],
  [LATE_RETURN_RULES]: [
    "package com.example.bikes.rentals;",
    "",
    "public class LateReturnRules {",
    "    public int dockedRentalSurchargeCents(int minutesLate) {",
    "        return minutesLate > 30 ? 200 : 0;",
    "    }",
    "}",
  ],
};

const CHANGE = {
  [DESK]: [
    "package com.example.bikes.rentals;",
    "",
    "public class CounterDesk {",
    `    public RentalPrice ${THE_CHANGED_METHOD}(DockStore docks, String dockId, int minutes) {`,
    "        RentalQuote quote = new RentalQuote(minutes * 10);",
    "        int surcharge = docks.isFull(dockId) ? 0 : 150;",
    "        return new RentalPrice(minutes * 10 + surcharge, \"standard\");",
    "    }",
    "}",
  ],
};

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const bikeRentalRepository = () => {
  const repository = createTemporaryFolder("laminar-used-type-test-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, BASE);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, CHANGE);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return repository;
};

const flatten = abstractions => {
  const found = [];
  const visit = abstraction => { found.push(abstraction); for (const innerAbstraction of abstraction.innerAbstractions) visit(innerAbstraction); };
  for (const root of abstractions) visit(root);
  return found;
};

const repository = bikeRentalRepository();
const runFolder = createTemporaryFolder("laminar-used-type-run-");
const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
const extracted = step.writeTo(runFolder, step.run());
const changedMethod = flatten(extracted.abstractions).find(abstraction => abstraction.name === THE_CHANGED_METHOD);
const placesByNameWords = () => changedMethod.sameDecisionAt
  .filter(occurrence => occurrence.kind === "NAME_STEMS")
  .flatMap(occurrence => occurrence.places);

test.after(() => {
  fs.rmSync(repository, { recursive: true, force: true });
  fs.rmSync(runFolder, { recursive: true, force: true });
});

test("should leave out the declaration of a type the changed lines return when its name shares words with the changed name", () => {
  // given
  const places = placesByNameWords();

  // when
  const atTheReturnedType = places.filter(place => place.path === RENTAL_PRICE);

  // then
  assert.deepEqual(atTheReturnedType, []);
});

test("should leave out a type the changed lines create and its constructor when both share words with the changed name", () => {
  // given
  const places = placesByNameWords();

  // when
  const atTheCreatedType = places.filter(place => place.path === RENTAL_QUOTE);

  // then
  assert.deepEqual(atTheCreatedType, []);
});

test("should leave out a declaration when it shares words only with the types the changed lines use and none with the changed name", () => {
  // given
  const places = placesByNameWords();

  // when
  const atTheStoreImplementation = places.filter(place => place.path === JDBC_DOCK_STORE);

  // then
  assert.deepEqual(atTheStoreImplementation, []);
});

test("should keep a declaration when it shares one word with the changed name and one with a type the changed lines use", () => {
  // given
  const places = placesByNameWords();

  // when
  const atTheSurchargeRule = places.filter(place => place.path === LATE_RETURN_RULES).map(place => place.line);

  // then
  assert.deepEqual(atTheSurchargeRule, [4]);
});
