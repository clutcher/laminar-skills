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

const FEES = "bikes/src/main/java/com/example/bikes/fees/FeeResolver.java";
const ALERTS = "bikes/src/main/java/com/example/bikes/alerts/AlertBook.java";
const OWNER = "bikes/src/main/java/com/example/bikes/zones/MembershipNotices.java";
const WAIVER_LOG = "bikes/src/main/java/com/example/bikes/billing/WaiverLog.java";
const WAIVER_TEST = "bikes/src/test/java/com/example/bikes/billing/WaiverLogTest.java";
const FEE_RULE = "bikes/src/main/java/com/example/bikes/rules/FeeRule.java";
const RIDE_CODES = "bikes/src/main/java/com/example/bikes/rides/RideCodes.java";

const THE_CHANGED_METHOD = "waiveLateFeeWhenMembershipExpired";

const FARE_PAGE = "bikes-web/src/fares.ts";
const VENDOR_BUNDLE = "bikes-web/src/vendor.min.js";
const ONE_LINE_SCRIPT = "bikes-web/src/app.js";
const GENERATED_CODES = "bikes/src/main/java/com/example/bikes/generated/FeeCodes.java";
const A_LINE_PAST_THE_LIMIT = `public class FeeCodes { String[] codes = { ${Array.from({ length: 80 }, () => "\"LATE_FEE_WAIVED\"").join(", ")} }; }`;

const linesHolding = (count, lineOf) => Array.from({ length: count }, (unused, index) => lineOf(index + 1));

const BASE = {
  [FARE_PAGE]: ["export const waived = \"LATE_FEE_WAIVED\";"],
  [VENDOR_BUNDLE]: ["var a=\"LATE_FEE_WAIVED\";"],
  [ONE_LINE_SCRIPT]: [`var codes=[${Array.from({ length: 80 }, () => "\"LATE_FEE_WAIVED\"").join(",")}];`],
  [GENERATED_CODES]: ["package com.example.bikes.generated;", "", A_LINE_PAST_THE_LIMIT],
  [FEES]: [
    "package com.example.bikes.fees;",
    "",
    "import java.util.List;",
    "",
    "public class FeeResolver {",
    "",
    "    public List<Notice> resolve(List<Notice> notices) {",
    "        return notices;",
    "    }",
    "}",
  ],
  [ALERTS]: [
    "package com.example.bikes.alerts;",
    "",
    "public class AlertBook {",
    "    public String noticeForMembership() { return \"membership\"; }",
    "    public String expiredNotice() { return \"expired\"; }",
    "    public String lateNotice() { return \"late\"; }",
    "    public String membershipNoticeText() { return \"text\"; }",
    "    public String waiverNotice() { return \"waiver\"; }",
    "    public String lateNoticeSent() { return \"sent\"; }",
    "}",
  ],
  [OWNER]: [
    "package com.example.bikes.zones;",
    "",
    "import java.util.List;",
    "",
    "public final class MembershipNotices {",
    "",
    "    public static boolean holdsExpiredMembership(List<Notice> notices) {",
    "        return notices.stream().anyMatch(MembershipExpired.class::isInstance);",
    "    }",
    "}",
  ],
  [WAIVER_LOG]: [
    "package com.example.bikes.billing;",
    "",
    "public class WaiverLog {",
    ...linesHolding(25, number => `    private final String waiver${number} = "LATE_FEE_WAIVED";`),
    "}",
  ],
  [WAIVER_TEST]: [
    "package com.example.bikes.billing;",
    "",
    "class WaiverLogTest {",
    "    void shouldLogTheWaiverWhenTheFeeIsWaived() {",
    "        String expected = \"LATE_FEE_WAIVED\";",
    "    }",
    "}",
  ],
  [FEE_RULE]: [
    "package com.example.bikes.rules;",
    "",
    "public class FeeRule implements Waiver {",
    "    public List<Notice> waiveLateFeeWhenMembershipExpired(List<Notice> notices) {",
    "        return notices;",
    "    }",
    "}",
  ],
  [RIDE_CODES]: [
    "package com.example.bikes.rides;",
    "",
    "public class RideCodes {",
    ...linesHolding(210, number => `    private final String code${number} = "RIDE_ENDED_AT_DOCK";`),
    "}",
  ],
};

const CHANGE = {
  [FEES]: [
    "package com.example.bikes.fees;",
    "",
    "import java.util.List;",
    "",
    "public class FeeResolver {",
    "",
    "    public List<Notice> resolve(List<Notice> notices) {",
    `        return ${THE_CHANGED_METHOD}(notices);`,
    "    }",
    "",
    `    private static List<Notice> ${THE_CHANGED_METHOD}(List<Notice> notices) {`,
    "        boolean expired = notices.stream().anyMatch(MembershipExpired.class::isInstance);",
    "        if (!expired) {",
    "            return notices;",
    "        }",
    "        String rideCode = \"RIDE_ENDED_AT_DOCK\";",
    "        return notices.stream().filter(notice -> !\"LATE_FEE_WAIVED\".equals(notice.code())).toList();",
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

const bikeShareRepository = () => {
  const repository = createTemporaryFolder("laminar-same-rule-test-");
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

const runOf = repository => {
  const runFolder = createTemporaryFolder("laminar-same-rule-run-");
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const extracted = step.writeTo(runFolder, step.run());
  const prepared = new PrepareStep(extracted).run();
  prepared.writeTo(runFolder);
  return { runFolder, extracted, prepared };
};

const flatten = abstractions => {
  const found = [];
  const visit = abstraction => { found.push(abstraction); for (const child of abstraction.children) visit(child); };
  for (const root of abstractions) visit(root);
  return found;
};

const repository = bikeShareRepository();
const run = runOf(repository);
const changedMethod = flatten(run.extracted.abstractions).find(abstraction => abstraction.name === THE_CHANGED_METHOD);
const occurrenceOf = (kind, key) => changedMethod.sameDecisionAt.find(occurrence => occurrence.kind === kind && (!key || occurrence.key === key));
const decisionCode = run.prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.track === "DECISION" && codeUnderReview.name === THE_CHANGED_METHOD);
const decisionText = fs.readFileSync(path.join(run.runFolder, "code-under-review", `${decisionCode.id}-judge-simplicity-decision.md`), "utf8");
const placeListFile = path.join(run.runFolder, "code-under-review", `${decisionCode.id}-judge-simplicity-decision-places.md`);
const placeListText = fs.readFileSync(placeListFile, "utf8");

test.after(() => {
  fs.rmSync(repository, { recursive: true, force: true });
  fs.rmSync(run.runFolder, { recursive: true, force: true });
});

test("should rank the declaration that shares the most words with the changed name first when other names sharing fewer come earlier in the files", () => {
  // given
  const byNameStems = occurrenceOf("NAME_STEMS");

  // when
  const first = byNameStems.places[0];

  // then
  assert.equal(first.path, OWNER);
  assert.equal(first.line, 7);
  assert.ok(byNameStems.places.slice(1).some(place => place.path === ALERTS));
});

test("should keep every declaration that shares name words when more than five share them", () => {
  // given
  const byNameStems = occurrenceOf("NAME_STEMS");

  // when
  const alertPlaces = byNameStems.places.filter(place => place.path === ALERTS).map(place => place.line);

  // then
  assert.deepEqual(alertPlaces.sort((left, right) => left - right), [4, 5, 6, 7, 8, 9]);
  assert.ok(byNameStems.places.length > 5);
  assert.ok(!byNameStems.stopped);
});

test("should leave out a declaration of the same name when another type implements the same interface", () => {
  // given
  const byNameStems = occurrenceOf("NAME_STEMS");

  // when
  const sameNamed = byNameStems.places.filter(place => place.path === FEE_RULE);

  // then
  assert.deepEqual(sameNamed, []);
});

test("should keep every place of a literal and leave out test code when the literal stands in more than twenty places", () => {
  // given
  const literal = occurrenceOf("LITERAL", "LATE_FEE_WAIVED");

  // when
  const paths = new Set(literal.places.map(place => place.path));

  // then
  assert.equal(literal.places.length, 25);
  assert.deepEqual([...paths], [WAIVER_LOG]);
  assert.ok(!literal.stopped);
});

test("should say the search stopped when a literal stands on more lines than the search reads", () => {
  // given
  const literal = occurrenceOf("LITERAL", "RIDE_ENDED_AT_DOCK");

  // when
  const stoppedNote = placeListText.split("\n").find(line => line === "Stopped: line limit");

  // then
  assert.equal(literal.stopped, true);
  assert.ok(literal.places.length < 210);
  assert.ok(stoppedNote);
});

test("should give the decision judge 1 line per place in a file of its own, named with its line count and the repository root", () => {
  // given
  const lines = decisionText.split("\n");

  // when
  const firstPlace = placeListText.split("\n").find(line => line.startsWith("- "));
  const rootLine = lines.find(line => line.startsWith("Repository root"));
  const pagingLine = lines.find(line => line.startsWith("Place list: "));

  // then
  assert.equal(firstPlace, `- no module found · ${OWNER}:7: public static boolean holdsExpiredMembership(List<Notice> notices) {`);
  assert.equal(rootLine, `Repository root: ${run.extracted.target}`);
  assert.ok(pagingLine.startsWith(`Place list: ${placeListFile} · ${placeListText.trimEnd().split("\n").length} lines · `));
  assert.ok(!decisionText.includes("holdsExpiredMembership"));
  assert.ok(!placeListText.includes("anyMatch(MembershipExpired.class::isInstance)"));
});

test("should give each place its module, path, line and line text and never the name of the declaration that holds it", () => {
  // given
  const places = placeListText.split("\n").filter(line => line.startsWith("- "));

  // when
  const namedLines = places.filter(line => /^- `[^`]*#?[^`]*` · /.test(line));

  // then
  assert.ok(places.length > 0);
  assert.deepEqual(namedLines, []);
  assert.ok(places.every(line => /^- (same module|no module found|module `[^`]+`) · \S+:\d+: /.test(line)));
});

test("should give the place list to the decision judge only when the same abstraction also goes to other judges", () => {
  // given
  const otherCode = run.prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.abstractionId === decisionCode.abstractionId && codeUnderReview.track !== "DECISION");

  // when
  const otherTexts = otherCode.map(codeUnderReview => fs.readFileSync(path.join(run.runFolder, "code-under-review", `${codeUnderReview.id}-${codeUnderReview.judgeType}.md`), "utf8"));

  // then
  assert.ok(otherCode.length > 0);
  assert.ok(otherTexts.every(text => !text.includes("Place list: ")));
  assert.ok(otherCode.every(codeUnderReview => codeUnderReview.sameDecisionAt.length === 0));
});

test("should search only the language family of the changed file and skip minified files, and say so in the place list", () => {
  // given
  const literal = occurrenceOf("LITERAL", "LATE_FEE_WAIVED");

  // when
  const firstLine = placeListText.split("\n")[0];

  // then
  assert.ok(literal.places.every(place => place.path === WAIVER_LOG));
  assert.equal(firstLine, "Language family: jvm · minified skipped: 3");
});
