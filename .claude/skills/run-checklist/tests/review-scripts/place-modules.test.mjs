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

const MAIN = "bikes/src/main/java/com/example/bikes";
const APPLICATION = `${MAIN}/BikesApplication.java`;
const FEES = `${MAIN}/fees/FeeResolver.java`;
const FEE_NOTICES = `${MAIN}/fees/internal/FeeNotices.java`;
const ZONE_NOTICES = `${MAIN}/zones/MembershipNotices.java`;
const SHARED_NOTICES = "bikes/src/main/java/com/example/SharedMembership.java";

const THE_FEES_MODULE = `${MAIN}/fees`;
const THE_ZONES_MODULE = `${MAIN}/zones`;

const THE_CHANGED_METHOD = "waiveLateFeeWhenMembershipExpired";

const BASE = {
  [APPLICATION]: [
    "package com.example.bikes;",
    "import org.springframework.modulith.Modulithic;",
    "@Modulithic",
    "@SpringBootApplication",
    "public class BikesApplication {",
    "}",
  ],
  [FEES]: [
    "package com.example.bikes.fees;",
    "",
    "public class FeeResolver {",
    "",
    "    public List<Notice> resolve(List<Notice> notices) {",
    "        return notices;",
    "    }",
    "}",
  ],
  [FEE_NOTICES]: [
    "package com.example.bikes.fees.internal;",
    "",
    "final class FeeNotices {",
    "    static boolean isMembershipExpired(List<Notice> notices) {",
    "        return notices.stream().anyMatch(MembershipExpired.class::isInstance);",
    "    }",
    "}",
  ],
  [ZONE_NOTICES]: [
    "package com.example.bikes.zones;",
    "",
    "public final class MembershipNotices {",
    "    public static boolean holdsExpiredMembership(List<Notice> notices) {",
    "        return notices.stream().anyMatch(MembershipExpired.class::isInstance);",
    "    }",
    "}",
  ],
  [SHARED_NOTICES]: [
    "package com.example;",
    "",
    "public final class SharedMembership {",
    "    public static boolean hasExpiredMembership(List<Notice> notices) {",
    "        return notices.stream().anyMatch(MembershipExpired.class::isInstance);",
    "    }",
    "}",
  ],
};

const CHANGE = {
  [FEES]: [
    "package com.example.bikes.fees;",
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
    "        return notices.stream().filter(notice -> !(notice instanceof LateFeeCharged)).toList();",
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
  const repository = createTemporaryFolder("laminar-place-modules-test-");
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
  const runFolder = createTemporaryFolder("laminar-place-modules-run-");
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const extracted = step.writeTo(runFolder, step.run());
  const prepared = new PrepareStep(extracted).run();
  const returned = prepared.buildPreparedReturn(prepared.writeTo(runFolder));
  return { runFolder, prepared, returned };
};

const repository = bikeShareRepository();
const run = runOf(repository);
const decisionCode = run.prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.track === "DECISION" && codeUnderReview.name === THE_CHANGED_METHOD);
const decisionText = fs.readFileSync(path.join(run.runFolder, "code-under-review", `${decisionCode.id}-judge-simplicity-decision.md`), "utf8");
const placeListText = decisionText.slice(decisionText.indexOf("Place list:\n"), decisionText.indexOf("Repository root: "));
const placeLineOf = placePath => placeListText.split("\n").find(line => line.startsWith("- ") && line.includes(placePath));

test.after(() => {
  fs.rmSync(repository, { recursive: true, force: true });
  fs.rmSync(run.runFolder, { recursive: true, force: true });
});

test("should name the module of the changed code in the head of the decision file when an application class marks the modules", () => {
  // given
  const lines = decisionText.split("\n");

  // when
  const moduleLine = lines.find(line => line.startsWith("Module: "));

  // then
  assert.equal(moduleLine, `Module: \`${THE_FEES_MODULE}\``);
});

test("should mark a place as in the same module when it sits in the internals of the module of the changed code", () => {
  // given
  const placePath = FEE_NOTICES;

  // when
  const line = placeLineOf(placePath);

  // then
  assert.equal(line, `- same module · ${FEE_NOTICES}:4: static boolean isMembershipExpired(List<Notice> notices) {`);
});

test("should name the other module of a place when it sits in a different module", () => {
  // given
  const placePath = ZONE_NOTICES;

  // when
  const line = placeLineOf(placePath);

  // then
  assert.equal(line, `- module \`${THE_ZONES_MODULE}\` · ${ZONE_NOTICES}:4: public static boolean holdsExpiredMembership(List<Notice> notices) {`);
});

test("should say no module was found when a place sits outside every module", () => {
  // given
  const placePath = SHARED_NOTICES;

  // when
  const line = placeLineOf(placePath);

  // then
  assert.ok(line.startsWith("- no module found · "));
});

test("should keep the places and their modules out of the object the prepare step returns to the workflow", () => {
  // given
  const returnedText = JSON.stringify(run.returned);

  // when
  const holdsAPlace = returnedText.includes("MembershipNotices") || returnedText.includes("homeModule") || returnedText.includes("sameDecisionAt");

  // then
  assert.equal(holdsAPlace, false);
});

test("should write a place list of 1 page into the code under review and write no list file for it", () => {
  // given
  const listFile = path.join(run.runFolder, "code-under-review", `${decisionCode.id}-judge-simplicity-decision-places.md`);

  // when
  const inline = decisionText.split("\n").includes("Place list:");

  // then
  assert.equal(inline, true);
  assert.equal(fs.existsSync(listFile), false);
});
