import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { FOLDER_KINDS, buildModuleInput, findCandidateFolders, isProductionFile } from "../scripts/ordinary-folders/choose-folders.mjs";

const LARGE_FOLDER = "src/main/java/shop/order";
const CREATED_FOLDER = "src/main/java/shop/shipment";

function runGit(repository, ...args) {
  execFileSync("git", ["-C", repository, "-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { stdio: "pipe" });
}

function commitClasses(repository, folder, classNames, date) {
  fs.mkdirSync(path.join(repository, folder), { recursive: true });

  for (const className of classNames) {
    fs.writeFileSync(path.join(repository, folder, `${className}.java`), `package shop;\n\npublic class ${className} {}\n`);
  }

  runGit(repository, "add", "-A");
  runGit(repository, "commit", "-q", "-m", `add ${classNames[0]}`, `--date=${date}`);
}

function createShopRepository() {
  const repository = fs.mkdtempSync(path.join(os.tmpdir(), "ordinary-folders-"));
  runGit(repository, "init", "-q");
  commitClasses(repository, LARGE_FOLDER, ["Order", "OrderLine", "OrderStatus", "OrderNumber", "OrderTotal", "OrderDate", "OrderNote"], "2026-01-01T10:00:00Z");
  commitClasses(repository, LARGE_FOLDER, ["OrderRepository"], "2026-01-02T10:00:00Z");
  commitClasses(repository, LARGE_FOLDER, ["OrderService"], "2026-01-03T10:00:00Z");
  commitClasses(repository, CREATED_FOLDER, ["Shipment", "ShipmentLine", "Carrier", "Parcel"], "2026-01-04T10:00:00Z");
  commitClasses(repository, "src/test/java/shop/order", ["OrderTest", "OrderLineTest", "OrderTotalTest", "OrderDateTest"], "2026-01-05T10:00:00Z");

  return repository;
}

test("a test, sample or migration file is no production file", () => {
  assert.equal(isProductionFile("src/main/java/shop/order/Order.java", "Java"), true);
  assert.equal(isProductionFile("src/androidTest/java/shop/Order.java", "Java"), false);
  assert.equal(isProductionFile("shop/order/migrations/0001_initial.py", "Python"), false);
  assert.equal(isProductionFile("samples/cart/cart.ts", "TypeScript"), false);
  assert.equal(isProductionFile("src/cart/cart.test.ts", "TypeScript"), false);
  assert.equal(isProductionFile("src/cart/README.md", "TypeScript"), false);
});

test("a file added to a folder of 8 files makes the folder a candidate and a folder of 7 does not", () => {
  const repository = createShopRepository();

  const candidates = [...findCandidateFolders(repository, "Java", FOLDER_KINDS.FILE_ADDED)];

  assert.deepEqual(candidates.map(candidate => [candidate.path, candidate.date.length]), [[LARGE_FOLDER, 10]]);
});

test("a commit that creates a folder of 4 production files makes it a candidate", () => {
  const repository = createShopRepository();

  const candidates = [...findCandidateFolders(repository, "Java", FOLDER_KINDS.FOLDER_CREATED)];

  assert.deepEqual(candidates.map(candidate => candidate.path), [CREATED_FOLDER]);
});

test("the module input of a candidate comes from the review of its commit", () => {
  const repository = createShopRepository();
  const runsFolder = fs.mkdtempSync(path.join(os.tmpdir(), "ordinary-runs-"));
  process.env.XDG_CACHE_HOME = path.join(runsFolder, "cache");
  const [candidate] = findCandidateFolders(repository, "Java", FOLDER_KINDS.FOLDER_CREATED);

  const input = buildModuleInput(repository, candidate, runsFolder);

  assert.match(input, /^### U\d+ · module `src\/main\/java\/shop\/shipment`/);
  assert.match(input, /^inner abstractions: 4 · files: 4 · folders: 0$/m);
  assert.match(input, /^Changed lines: /m);
});
