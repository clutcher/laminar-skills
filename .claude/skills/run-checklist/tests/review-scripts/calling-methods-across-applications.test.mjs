import test from "node:test";
import assert from "node:assert/strict";
import { removeScratchRepositories } from "./scratch-change.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { readSliceSection } from "./slices-of-the-judges.mjs";

test.after(() => removeScratchRepositories());

const COURIER_BUILD = { "courier/pom.xml": ["<project><artifactId>courier</artifactId></project>"] };
const DEPOT_BUILD = { "depot/pom.xml": ["<project><artifactId>depot</artifactId></project>"] };

const OVERSIZE_POLICY = "courier/src/main/java/com/example/courier/size/OversizePolicy.java";
const LOADING_PLANNER = "depot/src/main/java/com/example/depot/loading/LoadingPlanner.java";
const DEPOT_SIZE_POLICY = "depot/src/main/java/com/example/depot/size/OversizePolicy.java";

const OVERSIZE_POLICY_JAVA = [
  "package com.example.courier.size;",
  "",
  "public class OversizePolicy {",
  "",
  "    public boolean isOversize(Parcel parcel) {",
  "        return parcel.weightInGrams() > 31500 && parcel.lengthInCentimetres() > 120;",
  "    }",
  "}",
];

const LOADING_PLANNER_JAVA = [
  "package com.example.depot.loading;",
  "",
  "public class LoadingPlanner {",
  "",
  "    private final CourierClient courierClient;",
  "",
  "    public LoadingPlanner(CourierClient courierClient) {",
  "        this.courierClient = courierClient;",
  "    }",
  "",
  "    private boolean canLoad(Parcel parcel) {",
  "        if (\"OVERSIZE\".equals(courierClient.sizeCodeOf(parcel.id()))) {",
  "            return false;",
  "        }",
  "        return !isOversize(parcel);",
  "    }",
  "",
  "    private boolean isOversize(Parcel parcel) {",
  "        return parcel.weightInGrams() > 31500 && parcel.lengthInCentimetres() > 120;",
  "    }",
  "}",
];

const planTheReviewOfTheCopy = base => planTheReviewOfAChange(base, { [LOADING_PLANNER]: LOADING_PLANNER_JAVA });

const readTheDecisionJudge = review => review.findJudgeCall("judge-simplicity-decision", "LoadingPlanner#isOversize").text;

test("should show the method of its own file that calls a copy of a rule held in another application, with its lines", () => {
  // given
  const base = { ...COURIER_BUILD, ...DEPOT_BUILD, [OVERSIZE_POLICY]: OVERSIZE_POLICY_JAVA };

  // when
  const text = readTheDecisionJudge(planTheReviewOfTheCopy(base));

  // then
  assert.deepEqual(readSliceSection(text, "callingMethods"), [
    "Caller in this file of `isOversize`: `canLoad` · 11-16",
    "11:     private boolean canLoad(Parcel parcel) {",
    "12:         if (\"OVERSIZE\".equals(courierClient.sizeCodeOf(parcel.id()))) {",
    "13:             return false;",
    "14:         }",
    "15:         return !isOversize(parcel);",
    "16:     }",
  ]);
});

test("should show the decision judge no calling method where every copy of the rule sits in the same application", () => {
  // given
  const base = { ...DEPOT_BUILD, [DEPOT_SIZE_POLICY]: OVERSIZE_POLICY_JAVA.map(line => line.replace("courier", "depot")) };

  // when
  const text = readTheDecisionJudge(planTheReviewOfTheCopy(base));

  // then
  assert.ok(text.includes(`${DEPOT_SIZE_POLICY}:`));
  assert.deepEqual(readSliceSection(text, "callingMethods"), []);
});
