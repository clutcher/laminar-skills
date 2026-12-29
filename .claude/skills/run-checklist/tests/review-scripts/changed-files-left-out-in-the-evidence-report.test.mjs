import test from "node:test";
import assert from "node:assert/strict";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange, REVISIONS_OF_THE_SCRATCH_CHANGE } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const MARINA_POM = "marina/pom.xml";
const BERTH_RATES = "marina/config/berth-rates.csv";
const MARINA_GUIDE = "marina/README.md";
const BERTH_REQUEST = "marina/src/main/java/com/example/marina/berths/BerthRequest.java";
const BERTH_LIST = "marina/src/main/java/com/example/marina/berths/BerthList.java";
const BERTH_GUARD = "marina/src/main/java/com/example/marina/berths/BerthGuard.java";

const MARINA_BASE = {
  [MARINA_POM]: ["<project>", "  <artifactId>marina</artifactId>", "  <version>1.0.0</version>", "</project>"],
  [BERTH_RATES]: ["length,rate", "10,40"],
  [MARINA_GUIDE]: ["# Marina", "", "Boats book a berth by length."],
  [BERTH_REQUEST]: ["package com.example.marina.berths;", "", "public record BerthRequest(String boatName) {", "}"],
  [BERTH_LIST]: ["package com.example.marina.berths;", "", "import java.util.List;", "", "public class BerthList {", "    public List<String> listFreeBerths(List<String> berths) {", "        return berths;", "    }", "}"],
  [BERTH_GUARD]: ["package com.example.marina.berths;", "", "public class BerthGuard {", "    public boolean isLongEnough(int berthLength, int boatLength) {", "        return berthLength >= boatLength;", "    }", "}"],
};

const MARINA_CHANGE = {
  [MARINA_POM]: ["<project>", "  <artifactId>marina</artifactId>", "  <version>1.1.0</version>", "</project>"],
  [BERTH_RATES]: ["length,rate", "10,40", "20,75"],
  [MARINA_GUIDE]: ["# Marina", "", "Boats book a berth by length and by the night."],
  [BERTH_REQUEST]: ["package com.example.marina.berths;", "", "public record BerthRequest(String boatName, int lengthInMetres) {", "}"],
  [BERTH_LIST]: ["package com.example.marina.berths;", "", "import java.util.ArrayList;", "import java.util.List;", "", "public class BerthList {", "    public List<String> listFreeBerths(List<String> berths) {", "        return berths;", "    }", "}"],
  [BERTH_GUARD]: ["package com.example.marina.berths;", "", "public class BerthGuard {", "    // A boat fits a berth of the same length.", "    public boolean isLongEnough(int berthLength, int boatLength) {", "        return berthLength >= boatLength;", "    }", "}"],
};

const MARINA_HISTORY = "marina/docs/history.md";

const planTheMarinaReview = ({ change = MARINA_CHANGE, ...options } = {}) => planTheReviewOfAChange(MARINA_BASE, change, options);

const readTheNotCheckedSectionOf = async planned => {
  const { evidence } = await answerTheReview(planned);
  return evidence.slice(evidence.indexOf("## Not checked"), evidence.indexOf("## Not scheduled"));
};

test("should list every changed file the review leaves out with the reason it was left out", async () => {
  // given
  const planned = planTheMarinaReview();

  // when
  const notChecked = await readTheNotCheckedSectionOf(planned);

  // then
  assert.equal(notChecked, [
    "## Not checked",
    "",
    "The caller excluded no path.",
    "",
    "The review did not check these changed files:",
    "",
    "- `marina/README.md`: this file holds text and no code, so the review did not check it",
    "- `marina/config/berth-rates.csv`: the review cannot read files of this kind, so it did not check this file",
    "- `marina/pom.xml`: this is a build file, so the review did not read its code",
    "- `marina/src/main/java/com/example/marina/berths/BerthList.java`: the change to this file is trivial, which means it changes only things such as spaces, comments, imports or a version number, or it moves lines, so the review did not check it",
    "",
    "",
  ].join("\n"));
});

test("should name the paths the caller excluded apart from the changed files the review left out", async () => {
  // given
  const planned = planTheMarinaReview({ change: { ...MARINA_CHANGE, [MARINA_HISTORY]: ["# History"] }, source: { revisions: REVISIONS_OF_THE_SCRATCH_CHANGE, exclude: [MARINA_HISTORY] } });

  // when
  const notChecked = await readTheNotCheckedSectionOf(planned);

  // then
  assert.equal(notChecked, [
    "## Not checked",
    "",
    "The caller excluded these paths, so nobody reviewed them: `marina/docs/history.md`",
    "",
    "The review did not check these changed files:",
    "",
    "- `marina/README.md`: this file holds text and no code, so the review did not check it",
    "- `marina/config/berth-rates.csv`: the review cannot read files of this kind, so it did not check this file",
    "- `marina/pom.xml`: this is a build file, so the review did not read its code",
    "- `marina/src/main/java/com/example/marina/berths/BerthList.java`: the change to this file is trivial, which means it changes only things such as spaces, comments, imports or a version number, or it moves lines, so the review did not check it",
    "",
    "",
  ].join("\n"));
});

test("should keep the berth guard out of the list when the comment added to it is checked", async () => {
  // given
  const planned = planTheMarinaReview();

  // when
  const notChecked = await readTheNotCheckedSectionOf(planned);

  // then
  assert.equal(notChecked.includes(BERTH_GUARD), false);
});

test("should say the caller excluded no path when the review left out no changed file", async () => {
  // given
  const planned = planTheReviewOfAChange({ [BERTH_REQUEST]: MARINA_BASE[BERTH_REQUEST] }, { [BERTH_REQUEST]: MARINA_CHANGE[BERTH_REQUEST] });

  // when
  const notChecked = await readTheNotCheckedSectionOf(planned);

  // then
  assert.equal(notChecked, ["## Not checked", "", "The caller excluded no path.", "", ""].join("\n"));
});

test("should still review the berth request the change widens beside the files it leaves out", () => {
  // given
  const planned = planTheMarinaReview();

  // when
  const judged = planned.listJudgedAbstractions();

  // then
  assert.equal(judged.some(abstraction => abstraction.path === BERTH_REQUEST), true);
});
