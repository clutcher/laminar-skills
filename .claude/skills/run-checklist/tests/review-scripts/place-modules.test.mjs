import test from "node:test";
import assert from "node:assert/strict";
import { removeScratchRepositories } from "./scratch-change.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";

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

const decisionCall = planTheReviewOfAChange(BASE, CHANGE).listJudgeCalls("judge-simplicity-decision").find(({ name }) => name === THE_CHANGED_METHOD);
const decisionText = decisionCall.text;
const placeListText = decisionText.slice(decisionText.indexOf("Place list:\n"), decisionText.indexOf("Repository root: "));
const placeLineOf = placePath => placeListText.split("\n").find(line => line.startsWith("- ") && line.includes(placePath));

test.after(removeScratchRepositories);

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

test("should write a place list of 1 page into the code under review and write no list file for it", () => {
  // when
  const inline = decisionText.split("\n").includes("Place list:");

  // then
  assert.equal(inline, true);
  assert.deepEqual(decisionCall.filesBeside, []);
});
