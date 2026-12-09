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
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));

const WATER_METER = [
  "pub struct WaterMeter {",
  "    litres: u32,",
  "}",
  "",
  "impl WaterMeter {",
  "    pub fn reading(&self) -> u32 {",
  "        self.litres",
  "    }",
  "}",
  "",
  "#[cfg(test)]",
  "mod tests {",
  "    use super::*;",
  "",
  "    #[test]",
  "    fn reads_the_stored_litres() {",
  "        let meter = WaterMeter { litres: 7 };",
  "        assert_eq!(meter.reading(), 7);",
  "    }",
  "",
  "    fn meter_of(litres: u32) -> WaterMeter {",
  "        WaterMeter { litres }",
  "    }",
  "}",
];

const WATER_METER_CHANGED = WATER_METER.map(line => line === "        self.litres"
  ? "        if self.litres > 9000 { return 9000; }\n        self.litres"
  : line);

const WATER_BILL = [
  "use crate::meter::WaterMeter;",
  "",
  "pub fn bill_for(meter: &WaterMeter) -> u32 {",
  "    meter.reading() * 2",
  "}",
  "",
  "#[cfg(test)]",
  "mod tests {",
  "    use super::bill_for;",
  "    use crate::meter::WaterMeter;",
  "",
  "    #[test]",
  "    fn bills_twice_the_litres() {",
  "        let usage = WaterMeter { litres: 3 };",
  "        assert_eq!(bill_for(&usage), 6);",
  "    }",
  "}",
];

const SEWER_TARIFF = [
  "pub fn sewer_tariff() -> u32 {",
  "    3",
  "}",
  "",
  "#[cfg(test)]",
  "mod tests {",
  "    #[test]",
  "    fn charges_three_per_cubic_metre() {",
  "        assert_eq!(super::sewer_tariff(), 3, \"no meter is read here\");",
  "    }",
  "}",
];

const BASE = { "utility/src/meter.rs": WATER_METER, "utility/src/bill.rs": WATER_BILL, "utility/src/sewer.rs": SEWER_TARIFF };

const CHANGE = { "utility/src/meter.rs": WATER_METER_CHANGED };

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryOf = (base, change) => {
  const repository = createTemporaryFolder("laminar-rust-inline-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, base);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return repository;
};

const utility = repositoryOf(BASE, CHANGE);
const runFolder = createTemporaryFolder("laminar-rust-inline-run-");
const step = new WalkedExtract(ChangeReader.createFromRevisions(utility, "main...change", [], []));
const extracted = step.writeTo(runFolder, step.run());
const prepared = new PrepareStep(extracted).run();
prepared.writeTo(runFolder);
const testPlan = prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.track === "TEST_PLAN" && codeUnderReview.boundaries.some(boundary => boundary.path === "utility/src/meter.rs"));
const plannedTestAt = filePath => testPlan.tests.find(test => test.path === filePath);

test.after(() => {
  for (const folder of [utility, runFolder]) fs.rmSync(folder, { recursive: true, force: true });
});

test("should read the test module and the test functions of a Rust file that keeps its tests inline", () => {
  // given
  const driver = findDriver("utility/src/meter.rs");

  // when
  const inline = driver.findInlineTests(WATER_METER);

  // then
  assert.deepEqual(inline, { regions: [{ from: 11, to: 24 }], names: ["reads_the_stored_litres"] });
});

test("should read no inline tests in a language that keeps its tests in files of their own", () => {
  // given
  const driver = findDriver("utility/src/Meter.java");

  // when
  const inline = driver.findInlineTests(WATER_METER);

  // then
  assert.equal(inline, null);
});

test("should link the inline tests of the changed type's own file, with only the test functions as its test names", () => {
  // given
  const own = plannedTestAt("utility/src/meter.rs");

  // when
  const names = own.methods;

  // then
  assert.equal(own.changedInTheChange, true);
  assert.deepEqual(names, ["reads_the_stored_litres"]);
});

test("should link an inline test module of another file that names the changed code", () => {
  // given
  const bill = plannedTestAt("utility/src/bill.rs");

  // when
  const names = bill.methods;

  // then
  assert.equal(bill.kind, "NAME");
  assert.deepEqual(names, ["bills_twice_the_litres"]);
});

test("should link no inline test module that names the changed code only inside a text value", () => {
  // given
  const sewer = plannedTestAt("utility/src/sewer.rs");

  // when
  const isReached = Boolean(sewer);

  // then
  assert.equal(isReached, false);
});
