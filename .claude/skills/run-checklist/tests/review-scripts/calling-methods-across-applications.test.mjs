import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));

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

const theCopyOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const tree = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], [])).run();
  return tree.listEveryAbstraction().find(abstraction => abstraction.displayName === "LoadingPlanner#isOversize");
};

const placesOf = abstraction => abstraction.sameDecisionAt.flatMap(occurrence => occurrence.places).map(place => place.path);

const sectionReadByTheDecisionJudge = (abstraction, sectionName) => {
  const { slice } = selectSectionsReadByTheChecks({ judgeType: "judge-simplicity-decision", checks: [{ id: "S1" }], slice: abstraction.slice });
  return (slice.sections.find(section => section.section === sectionName) || { lines: [] }).lines;
};

test("should show the method of its own file that calls a copy of a rule held in another application, with its lines", () => {
  // given
  const base = { ...COURIER_BUILD, ...DEPOT_BUILD, [OVERSIZE_POLICY]: OVERSIZE_POLICY_JAVA };

  // when
  const copy = theCopyOf(base, { [LOADING_PLANNER]: LOADING_PLANNER_JAVA });

  // then
  assert.deepEqual(sectionReadByTheDecisionJudge(copy, "callingMethods"), [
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
  const copy = theCopyOf(base, { [LOADING_PLANNER]: LOADING_PLANNER_JAVA });

  // then
  assert.ok(placesOf(copy).includes(DEPOT_SIZE_POLICY));
  assert.deepEqual(sectionReadByTheDecisionJudge(copy, "callingMethods"), []);
});
