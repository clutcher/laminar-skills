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
const { readAtListLinesOf } = await import(path.join(scripts, "review/prepare/formats/ListFileText.mjs"));

const MAIN = "bikes/src/main/java/com/example/bikes";
const TESTS = "bikes/src/test/java/com/example/bikes";
const THE_RENTALS_MODULE = `${MAIN}/rentals`;

const BASE = {
  [`${MAIN}/BikesApplication.java`]: [
    "package com.example.bikes;",
    "import org.springframework.modulith.Modulithic;",
    "@Modulithic",
    "@SpringBootApplication",
    "public class BikesApplication {",
    "}",
  ],
  [`${MAIN}/rentals/RideEndReason.java`]: [
    "package com.example.bikes.rentals;",
    "",
    "public enum RideEndReason {",
    "    DOCK_FULL,",
    "    RETURNED,",
    "}",
  ],
  [`${MAIN}/rentals/RideService.java`]: [
    "package com.example.bikes.rentals;",
    "",
    "public class RideService {",
    "    public Ride end(Ride ride, RideEndReason reason) {",
    "        return ride.endedFor(reason);",
    "    }",
    "}",
  ],
  [`${MAIN}/rentals/closing/policy/grace/RideClosing.java`]: [
    "package com.example.bikes.rentals.closing.policy.grace;",
    "",
    "public class RideClosing {",
    "    public Minutes graceFor(RideEndReason reason) {",
    "        if (reason == RideEndReason.DOCK_FULL) {",
    "            return Minutes.of(15);",
    "        }",
    "        return Minutes.of(0);",
    "    }",
    "}",
  ],
  [`${MAIN}/billing/FeeRules.java`]: [
    "package com.example.bikes.billing;",
    "",
    "public class FeeRules {",
    "    private static final Map<RideEndReason, Integer> CREDITS = Map.of(",
    "        RideEndReason.RETURNED, 0);",
    "",
    "    public boolean waivesFee(RideEndReason reason) {",
    "        return RideEndReason.DOCK_FULL.equals(reason);",
    "    }",
    "}",
  ],
  [`${TESTS}/rentals/RideServiceTest.java`]: [
    "package com.example.bikes.rentals;",
    "",
    "class RideServiceTest {",
    "    private final RideService service = new RideService();",
    "}",
  ],
};

const CHANGE = {
  [`${TESTS}/rentals/RideServiceTest.java`]: [
    "package com.example.bikes.rentals;",
    "",
    "class RideServiceTest {",
    "    private final RideService service = new RideService();",
    "",
    "    void shouldGiveGraceMinutesWhenTheDockIsFull() {",
    "        // given",
    "        Ride ride = new Ride(\"BK-2041\");",
    "",
    "        // when",
    "        Ride ended = service.end(ride, RideEndReason.DOCK_FULL);",
    "",
    "        // then",
    "        assertThat(ended.graceMinutes()).isEqualTo(15);",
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

const repositoryOf = (base, change) => {
  const repository = createTemporaryFolder("laminar-reading-lines-");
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

const bikes = repositoryOf(BASE, CHANGE);
const runFolder = createTemporaryFolder("laminar-reading-lines-run-");
const step = new WalkedExtract(ChangeReader.createFromRevisions(bikes, "main...change", [], []));
const prepared = new PrepareStep(step.writeTo(runFolder, step.run())).run();
prepared.writeTo(runFolder);

test.after(() => {
  for (const folder of [bikes, runFolder]) fs.rmSync(folder, { recursive: true, force: true });
});

const methodCodeUnderReview = prepared.codeUnderReview
  .find(codeUnderReview => codeUnderReview.displayName === "RideServiceTest#shouldGiveGraceMinutesWhenTheDockIsFull" && codeUnderReview.judgeType === "judge-correctness-simplicity-test-method");

const readAtList = () => fs.readFileSync(path.join(runFolder, "code-under-review", `${methodCodeUnderReview.id}-judge-correctness-simplicity-test-method-read-at.md`), "utf8").split("\n").filter(Boolean);

test("should list the reading lines of the test's own module before a nearer line of another module", () => {
  // given
  const expectedOrder = [
    `- same module · ${MAIN}/rentals/closing/policy/grace/RideClosing.java:5: if (reason == RideEndReason.DOCK_FULL) {`,
    `- module \`${MAIN}/billing\` · ${MAIN}/billing/FeeRules.java:8: return RideEndReason.DOCK_FULL.equals(reason);`,
  ];

  // when
  const placeLines = readAtList().filter(line => line.startsWith("- "));

  // then
  assert.deepEqual(placeLines, expectedOrder);
  assert.equal(methodCodeUnderReview.namedDeclarations.homeRoot, THE_RENTALS_MODULE);
});

test("should show the result a reading line leads to on the lines below it", () => {
  // given
  const list = readAtList();

  // when
  const below = list.slice(list.findIndex(line => line.includes("RideClosing.java:5")) + 1, list.findIndex(line => line.includes("FeeRules.java:8")));

  // then
  assert.deepEqual(below, ["    6: return Minutes.of(15);", "    7: }", "    8: return Minutes.of(0);"]);
});

