import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { SliceLines } = await import(path.join(scripts, "review/merge/lines/SliceLines.mjs"));

const MAIN = "lockers/src/main/java/com/example/lockers";
const TESTS = "lockers/src/test/java/com/example/lockers";

const LOCKER_SERVICE = [
  "package com.example.lockers.app;",
  "",
  "public class LockerService {",
  "    public String assign(Parcel parcel) {",
  "        return parcel.size() == CompartmentSize.LARGE ? \"wall\" : \"tower\";",
  "    }",
  "}",
];

const COMPARTMENT_SIZE = [
  "package com.example.lockers.app;",
  "",
  "public enum CompartmentSize {",
  "    SMALL(30),",
  "    LARGE(90),",
  "    ;",
  "    CompartmentSize(int heightInCentimetres) {",
  "    }",
  "}",
];

const LOCKER_FEES = [
  "package com.example.lockers.billing;",
  "",
  "public class LockerFees {",
  "    public int feeFor(CompartmentSize size) {",
  "        switch (size) {",
  "            case LARGE:",
  "                return 9;",
  "            default:",
  "                return 4;",
  "        }",
  "    }",
  "",
  "    public CompartmentSize biggest() {",
  "        return CompartmentSize.LARGE;",
  "    }",
  "}",
];

const SIZE_PROBE = [
  "package com.example.lockers.app;",
  "",
  "class SizeProbe {",
  "    boolean isLarge(CompartmentSize size) {",
  "        if (size == CompartmentSize.LARGE) {",
  "            return true;",
  "        }",
  "        return false;",
  "    }",
  "}",
];

const PARCEL_FACTORY = [
  "package com.example.lockers.app;",
  "",
  "public class ParcelFactory {",
  "    public static final String WALL_LOCKER = \"LK-0042\";",
  "",
  "    public static Parcel parcelOfSize(CompartmentSize size) {",
  "        return new Parcel(size);",
  "    }",
  "}",
];

const OTHER_WALL_LOCKER = [
  "package com.example.lockers.archive;",
  "",
  "public class ArchivedLockers {",
  "    public static final String WALL_LOCKER = \"LK-0001\";",
  "}",
];

const LOCKER_SERVICE_TEST_BASE = [
  "package com.example.lockers.app;",
  "",
  "import static com.example.lockers.app.ParcelFactory.WALL_LOCKER;",
  "import static com.example.lockers.app.ParcelFactory.parcelOfSize;",
  "import static org.assertj.core.api.Assertions.assertThat;",
  "",
  "class LockerServiceTest {",
  "    private static final String TOWER = \"tower\";",
  "",
  "    private final LockerService service = new LockerService();",
  "}",
];

const LOCKER_SERVICE_TEST_CHANGED = [
  ...LOCKER_SERVICE_TEST_BASE.slice(0, 8),
  "    private static final String WALL = \"wall\";",
  ...LOCKER_SERVICE_TEST_BASE.slice(8, -1),
  "",
  "    void shouldAssignTheWallLockerWhenTheParcelIsLarge() {",
  "        // given",
  "        Parcel parcel = parcelOfSize(CompartmentSize.LARGE);",
  "",
  "        // when",
  "        String assigned = service.assign(parcel);",
  "",
  "        // then",
  "        assertThat(assigned).isEqualTo(WALL).isNotEqualTo(TOWER);",
  "        assertThat(WALL_LOCKER).startsWith(\"LK\");",
  "    }",
  "}",
];

const BASE = {
  [`${MAIN}/app/LockerService.java`]: LOCKER_SERVICE,
  [`${MAIN}/app/CompartmentSize.java`]: COMPARTMENT_SIZE,
  [`${MAIN}/billing/LockerFees.java`]: LOCKER_FEES,
  [`${TESTS}/app/SizeProbe.java`]: SIZE_PROBE,
  [`${TESTS}/app/ParcelFactory.java`]: PARCEL_FACTORY,
  [`${TESTS}/archive/ArchivedLockers.java`]: OTHER_WALL_LOCKER,
  [`${TESTS}/app/LockerServiceTest.java`]: LOCKER_SERVICE_TEST_BASE,
};

const CHANGE = { [`${TESTS}/app/LockerServiceTest.java`]: LOCKER_SERVICE_TEST_CHANGED };

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryOf = (base, change) => {
  const repository = createTemporaryFolder("laminar-named-declarations-");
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

const runOf = extract => {
  const runFolder = createTemporaryFolder("laminar-named-declarations-run-");
  const step = new WalkedExtract(extract);
  const extracted = step.writeTo(runFolder, step.run());
  const prepared = new PrepareStep(extracted).run();
  prepared.writeTo(runFolder);
  return { runFolder, extracted, prepared };
};

const TEST_METHOD = "LockerServiceTest#shouldAssignTheWallLockerWhenTheParcelIsLarge";

const testMethodCodeUnderReviewOf = run => run.prepared.codeUnderReview
  .find(codeUnderReview => codeUnderReview.displayName === TEST_METHOD && codeUnderReview.judgeType === "judge-correctness-simplicity-test-method");

const readRunFile = (run, name) => fs.readFileSync(path.join(run.runFolder, "code-under-review", name), "utf8");

const lockers = repositoryOf(BASE, CHANGE);
const lockersRun = runOf(ChangeReader.createFromRevisions(lockers, "main...change", [], []));
const lockersPatch = path.join(os.tmpdir(), `laminar-lockers-${process.pid}.diff`);
fs.writeFileSync(lockersPatch, execFileSync("git", ["diff", "main...change"], { cwd: lockers, encoding: "utf8" }));
const lockersPatchRun = runOf(ChangeReader.createFromPatch(lockersPatch, null, []));

test.after(() => {
  for (const folder of [lockers, lockersRun.runFolder, lockersPatchRun.runFolder, lockersPatch]) fs.rmSync(folder, { recursive: true, force: true });
});

const listedLinesOf = run => {
  const testMethodCodeUnderReview = testMethodCodeUnderReviewOf(run);
  return readRunFile(run, `${testMethodCodeUnderReview.id}-judge-correctness-simplicity-test-method.md`).split("\n").filter(line => line.startsWith("- `"));
};

test("should list the declaration of every constant, enum value and helper method a test body names, in the order the body names them", () => {
  // given
  const run = lockersRun;

  // when
  const listed = listedLinesOf(run);

  // then
  assert.deepEqual(listed, [
    `- \`parcelOfSize\` · ${TESTS}/app/ParcelFactory.java:6: public static Parcel parcelOfSize(CompartmentSize size) {`,
    `- \`LARGE\` · ${MAIN}/app/CompartmentSize.java:5: LARGE(90),`,
    `- \`WALL\` · ${TESTS}/app/LockerServiceTest.java:9: private static final String WALL = "wall";`,
    `- \`TOWER\` · ${TESTS}/app/LockerServiceTest.java:8: private static final String TOWER = "tower";`,
    `- \`WALL_LOCKER\` · ${TESTS}/app/ParcelFactory.java:4: public static final String WALL_LOCKER = "LK-0042";`,
  ]);
});

test("should list no declaration for a call the test file imports from a library outside the repository", () => {
  // given
  const run = lockersRun;

  // when
  const listed = listedLinesOf(run);

  // then
  assert.ok(!listed.some(line => line.startsWith("- `assertThat`")));
  assert.ok(!listed.some(line => line.includes("ArchivedLockers.java")));
});

test("should say the list is part of the code under review and give the repository root to open a declaration", () => {
  // given
  const testMethodCodeUnderReview = testMethodCodeUnderReviewOf(lockersRun);

  // when
  const text = readRunFile(lockersRun, `${testMethodCodeUnderReview.id}-judge-correctness-simplicity-test-method.md`);

  // then
  assert.ok(text.includes(`Repository root: ${lockers}\nDeclarations:\n- `));
});

test("should give the list only to the judge of a test method", () => {
  // given
  const everyCodeUnderReview = lockersRun.prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.judgeType !== "judge-correctness-simplicity-test-method" || codeUnderReview.displayName !== TEST_METHOD);

  // when
  const withAList = everyCodeUnderReview.filter(codeUnderReview => readRunFile(lockersRun, `${codeUnderReview.id}-${codeUnderReview.judgeType}.md`).includes("Declarations:"));

  // then
  assert.deepEqual(withAList, []);
});

test("should read back a line of a listed declaration file for the call that holds the list and for no other call", () => {
  // given
  const prepared = JSON.parse(fs.readFileSync(path.join(lockersRun.runFolder, "prepare.json"), "utf8"));
  const sliceLines = new SliceLines(lockersRun.runFolder, prepared);
  const testMethodCodeUnderReview = testMethodCodeUnderReviewOf(lockersRun);
  const otherCodeUnderReview = prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.id !== testMethodCodeUnderReview.id);
  const enumFile = `${MAIN}/app/CompartmentSize.java`;

  // when
  const read = sliceLines.readTextOfTheCodeUnderReview(testMethodCodeUnderReview.id, enumFile, 7);
  const refused = sliceLines.readTextOfTheCodeUnderReview(otherCodeUnderReview.id, enumFile, 7);

  // then
  assert.equal(read, "CompartmentSize(int heightInCentimetres) {");
  assert.equal(refused, "");
});

test("should list only the declarations the patch holds and open no repository when the change came as a patch", () => {
  // given
  const run = lockersPatchRun;

  // when
  const testMethodCodeUnderReview = testMethodCodeUnderReviewOf(run);
  const text = readRunFile(run, `${testMethodCodeUnderReview.id}-judge-correctness-simplicity-test-method.md`);

  // then
  assert.ok(text.includes("Mode: patch\nDeclarations:\n- "));
  assert.deepEqual(listedLinesOf(run), [
    `- \`WALL\` · ${TESTS}/app/LockerServiceTest.java:9: private static final String WALL = "wall";`,
  ]);
});

const readAtListOf = run => {
  const testMethodCodeUnderReview = testMethodCodeUnderReviewOf(run);
  return readRunFile(run, `${testMethodCodeUnderReview.id}-judge-correctness-simplicity-test-method-read-at.md`).split("\n").filter(Boolean);
};

test("should list the production lines that compare or branch on an enum value the test names, nearest to the test first, each with the lines below it", () => {
  // given
  const run = lockersRun;

  // when
  const readAt = readAtListOf(run);

  // then
  assert.deepEqual(readAt, [
    `Value \`LARGE\` · ${MAIN}/app/CompartmentSize.java:5`,
    `- no module found · ${MAIN}/app/LockerService.java:5: return parcel.size() == CompartmentSize.LARGE ? "wall" : "tower";`,
    "    6: }",
    "    7: }",
    `- no module found · ${MAIN}/billing/LockerFees.java:6: case LARGE:`,
    "    7: return 9;",
    "    8: default:",
    "    9: return 4;",
  ]);
});

test("should leave out a line that only hands the value back and every line of test code", () => {
  // given
  const run = lockersRun;

  // when
  const readAt = readAtListOf(run).join("\n");

  // then
  assert.ok(!readAt.includes("return CompartmentSize.LARGE;"));
  assert.ok(!readAt.includes("SizeProbe.java"));
  assert.ok(!readAt.includes("`WALL`"));
});

test("should point to the list of reading lines under the declarations with its line count and page count", () => {
  // given
  const testMethodCodeUnderReview = testMethodCodeUnderReviewOf(lockersRun);

  // when
  const text = readRunFile(lockersRun, `${testMethodCodeUnderReview.id}-judge-correctness-simplicity-test-method.md`);

  // then
  const readAtFile = path.join(lockersRun.runFolder, "code-under-review", `${testMethodCodeUnderReview.id}-judge-correctness-simplicity-test-method-read-at.md`);
  assert.ok(text.includes(`\nRead at: ${readAtFile} · 8 lines · 1 page\n`));
});

test("should read back a line below a listed reading line for the call that holds the list and for no other call", () => {
  // given
  const prepared = JSON.parse(fs.readFileSync(path.join(lockersRun.runFolder, "prepare.json"), "utf8"));
  const sliceLines = new SliceLines(lockersRun.runFolder, prepared);
  const testMethodCodeUnderReview = testMethodCodeUnderReviewOf(lockersRun);
  const otherCodeUnderReview = prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.id !== testMethodCodeUnderReview.id);
  const feesFile = `${MAIN}/billing/LockerFees.java`;

  // when
  const read = sliceLines.readTextOfTheCodeUnderReview(testMethodCodeUnderReview.id, feesFile, 7);
  const readInTheFile = sliceLines.readTextOfTheCodeUnderReview(testMethodCodeUnderReview.id, feesFile, 14);
  const refused = sliceLines.readTextOfTheCodeUnderReview(otherCodeUnderReview.id, feesFile, 14);

  // then
  assert.equal(read, "return 9;");
  assert.equal(readInTheFile, "return CompartmentSize.LARGE;");
  assert.equal(refused, "");
});

test("should say no line reads a listed value when the change came as a patch that holds no production code", () => {
  // given
  const testMethodCodeUnderReview = testMethodCodeUnderReviewOf(lockersPatchRun);

  // when
  const text = readRunFile(lockersPatchRun, `${testMethodCodeUnderReview.id}-judge-correctness-simplicity-test-method.md`);

  // then
  assert.ok(text.includes("\nRead at: none\n"));
});
