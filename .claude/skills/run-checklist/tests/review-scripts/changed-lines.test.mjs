import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfTheRepository } from "./review-of-a-change-fixture.mjs";
import { formatEveryItem } from "./settled-findings-fixture.mjs";
import { scripts } from "./scratch-change.mjs";

const { ChangedLinesOfAMessage } = await import(path.join(scripts, "review/judges/messages/ChangedLinesOfAMessage.mjs"));

const TIMETABLE = "ferry/src/main/java/org/harbour/ferry/FerryTimetable.java";
const CROSSING_FARE = "ferry/src/main/java/org/harbour/ferry/CrossingFare.java";

const TIMETABLE_BEFORE = `package org.harbour.ferry;

public class FerryTimetable {
    private final List<Sailing> sailings;

    public List<Sailing> departuresFrom(String pier) {
        if (pier == null) return List.of();
        return sailings.stream().filter(sailing -> sailing.pier().equals(pier)).toList();
    }
}
`;

const TIMETABLE_WITH_THE_LAST_SAILING = `package org.harbour.ferry;

public class FerryTimetable {
    private final List<Sailing> sailings;

    public List<Sailing> departuresFrom(String pier) {
        if (pier == null) return List.of();
        return sailings.stream().filter(sailing -> sailing.pier().equals(pier)).toList();
    }

    public Sailing findLastSailing(String pier) {
        return departuresFrom(pier).getLast();
    }
}
`;

const TIMETABLE_WITHOUT_THE_GUARD = `package org.harbour.ferry;

public class FerryTimetable {
    private final List<Sailing> sailings;

    public List<Sailing> departuresFrom(String pier) {
        return sailings.stream().filter(sailing -> sailing.pier().equals(pier)).toList();
    }
}
`;

const CROSSING_FARE_SOURCE = `package org.harbour.ferry;

public class CrossingFare {
    public int centsFor(Sailing sailing, int passengers) {
        return sailing.baseFareCents() * passengers;
    }
}
`;

const git = (folder, ...words) => execFileSync("git", ["-c", "user.name=Harbour Master", "-c", "user.email=master@harbour.example", ...words], { cwd: folder, stdio: ["ignore", "pipe", "pipe"] });

const writeFile = (folder, relative, text) => {
  fs.mkdirSync(path.dirname(path.join(folder, relative)), { recursive: true });
  fs.writeFileSync(path.join(folder, relative), text);
};

const repositoryWith = (before, after) => {
  const folder = createTemporaryFolder("laminar-changed-lines-");
  git(folder, "init", "-q");
  for (const [relative, text] of Object.entries(before)) writeFile(folder, relative, text);
  git(folder, "add", "-A");
  git(folder, "commit", "-qm", "the timetable before the change");
  for (const [relative, text] of Object.entries(after)) writeFile(folder, relative, text);
  git(folder, "add", "-A");
  git(folder, "commit", "-qm", "the change");
  return folder;
};

const reviewedChange = (before, after, options) => planTheReviewOfTheRepository(repositoryWith(before, after), { source: { revisions: "HEAD~1..HEAD" }, ...options });

const codeUnderReviewFileOf = (planned, shownName, judgeType) => planned.findJudgeCall(judgeType, shownName).text;

const changedLinesLabelOf = text => (/^Changed lines: .*$/m.exec(text) || ["no label"])[0];

test("should name every line of a created class as changed when the change writes the class whole", () => {
  // given
  const reviewed = reviewedChange({ [TIMETABLE]: TIMETABLE_BEFORE }, { [CROSSING_FARE]: CROSSING_FARE_SOURCE });

  // when
  const label = changedLinesLabelOf(codeUnderReviewFileOf(reviewed, "CrossingFare", "judge-simplicity-class"));

  // then
  assert.equal(label, "Changed lines: 3-7");
});

test("should name only the lines of the added method when the change adds one method to an existing class", () => {
  // given
  const reviewed = reviewedChange({ [TIMETABLE]: TIMETABLE_BEFORE }, { [TIMETABLE]: TIMETABLE_WITH_THE_LAST_SAILING });

  // when
  const methodLabel = changedLinesLabelOf(codeUnderReviewFileOf(reviewed, "FerryTimetable#findLastSailing", "judge-simplicity-method"));
  const classLabel = changedLinesLabelOf(codeUnderReviewFileOf(reviewed, "FerryTimetable", "judge-simplicity-class"));

  // then
  assert.equal(methodLabel, "Changed lines: 11-13");
  assert.equal(classLabel, "Changed lines: 10-13");
});

test("should name the line after which the change removed a guard when the removal leaves no changed line in the method", () => {
  // given
  const reviewed = reviewedChange({ [TIMETABLE]: TIMETABLE_BEFORE }, { [TIMETABLE]: TIMETABLE_WITHOUT_THE_GUARD });

  // when
  const label = changedLinesLabelOf(codeUnderReviewFileOf(reviewed, "FerryTimetable#departuresFrom", "judge-simplicity-method"));

  // then
  assert.equal(label, "Changed lines: none · removed after 6");
});

test("should say none when no line of the slice was added, altered or removed by the change", () => {
  // given
  const reviewed = reviewedChange({ [TIMETABLE]: TIMETABLE_BEFORE }, { [TIMETABLE]: TIMETABLE_WITH_THE_LAST_SAILING });
  const linesOfTheDepartures = [6, 7, 8].map(fromLine => ({ source: TIMETABLE, fromLine }));

  // when
  const label = new ChangedLinesOfAMessage(reviewed.enrichments).formatLine(TIMETABLE, linesOfTheDepartures);

  // then
  assert.equal(label, "Changed lines: none");
});

const aNameFinding = fields => ({
  about: ["judge-simplicity-class", "FerryTimetable"], check: "S2",
  evidence: [{ file: TIMETABLE, lines: [3] }],
  summary: "The class name promises a timetable while the class also picks the last sailing of a pier.",
  confidence: "high",
  prediction: "the sailings of the ferry by time", found: "the sailings and a choice among them",
  ...fields,
});

const aStepFinding = fields => ({
  about: ["judge-simplicity-method", "FerryTimetable#findLastSailing"], check: "S2",
  evidence: [{ file: TIMETABLE, lines: [12] }],
  summary: "The method name promises the last sailing while the body reads every departure twice.",
  confidence: "moderate",
  whatWouldConfirm: "the size of the departure list",
  prediction: "the last sailing from the pier", found: "the last departure after two reads",
  ...fields,
});

const reviewTheLastSailing = ({ findings, verdicts = [] }) => {
  const planned = reviewedChange({ [TIMETABLE]: TIMETABLE_BEFORE }, { [TIMETABLE]: TIMETABLE_WITH_THE_LAST_SAILING }, { judges: ["judge-simplicity-class", "judge-simplicity-method"] });
  const answers = findings.map(({ about, ...finding }) => ({ ...finding, judgeCallId: planned.findJudgeCall(...about).id }));
  return answerTheReview(planned, { findings: answers, verdicts, refutes: () => true });
};

const findItemOf = (out, shownName) => out.groups.find(group => group.shownName === shownName);

test("should keep the judge's mark of existing code through the merge into the draft the verifier reads", async () => {
  // given
  const answers = { findings: [aNameFinding({ inChange: false }), aStepFinding({ inChange: true })] };

  // when
  const out = await reviewTheLastSailing(answers);

  // then
  const nameItem = findItemOf(out, "FerryTimetable");
  const stepItem = findItemOf(out, "FerryTimetable#findLastSailing");
  assert.equal(nameItem.inChange, false);
  assert.equal(stepItem.inChange, true);
  assert.equal(out.findItem("FerryTimetable#findLastSailing").changedLines, `${TIMETABLE}:11-13`);
  assert.match(formatEveryItem(out.groups), /^\d+\. \[G\d+\] Class `FerryTimetable` · existing code$/m);
  assert.match(formatEveryItem(out.groups), /^\d+\. \[G\d+\] Method `findLastSailing` in `FerryTimetable`$/m);
});

test("should name the changed lines of a quoted file once, beside its path, in the text the verifier reads", async () => {
  // given
  const answers = { findings: [aNameFinding({ inChange: false }), aStepFinding({ inChange: true })] };

  // when
  const out = await reviewTheLastSailing(answers);

  // then
  const fileLines = out.listFilesOf("verifier").join("\n").split("\n").filter(line => line.startsWith("File: "));
  assert.ok(fileLines.includes(`File: ${TIMETABLE} · Changed lines: 11-13`));
  assert.match(out.listFilesOf("verifier").join("\n"), /^Item: G\d+ · `FerryTimetable#findLastSailing`\nChecks: [^\n]+\nTo consider: none\nJudge type: [^\n]+\nIn change: yes · changed quoted lines: ferry\/src\/main\/java\/org\/harbour\/ferry\/FerryTimetable\.java:12$/m);
  assert.match(out.listFilesOf("verifier").join("\n"), /^Item: G\d+ · `FerryTimetable`\nChecks: [^\n]+\nTo consider: none\nJudge type: [^\n]+\nIn change: no · changed quoted lines: none$/m);
});

test("should move a finding to existing code when the verifier's verdict sets the mark the other way", async () => {
  // given
  const findings = [aNameFinding({ inChange: true }), aStepFinding({ inChange: true })];
  const answers = { findings, verdicts: [{ shownName: "FerryTimetable", check: "S2", decision: "keep", inChange: false }] };

  // when
  const out = await reviewTheLastSailing(answers);

  // then
  assert.match(out.review, /^\d+\. Class `FerryTimetable` · existing code$/m);
  assert.match(out.evidence, /Cause: existing code, set by the verifier/);
});

test("should mark a finding in the change where a line of its evidence changed and in existing code where none did and the judge set no mark", async () => {
  // given
  const answers = { findings: [aNameFinding({}), aStepFinding({ inChange: false })] };

  // when
  const out = await reviewTheLastSailing(answers);

  // then
  const nameItem = findItemOf(out, "FerryTimetable");
  const stepItem = findItemOf(out, "FerryTimetable#findLastSailing");
  assert.deepEqual([nameItem.inChange, stepItem.inChange], [false, true]);
  assert.match(out.banner, /1 kept \(0 high, 1 moderate, 0 low\), 1 to consider \(1 in existing code\)/);
});

test("should keep the judge's mark of a finding in the change whose cause changed while no line of its evidence did", async () => {
  // given
  const answers = { findings: [aNameFinding({ inChange: true })] };

  // when
  const out = await reviewTheLastSailing(answers);

  // then
  assert.equal(out.groups[0].inChange, true);
  assert.equal(out.findItem("FerryTimetable").changedQuotedLines, "none");
});

test("should print a finding in existing code under To consider as a question, after the findings, with no confidence", async () => {
  // given
  const answers = { findings: [aNameFinding({ inChange: false }), aStepFinding({ inChange: true })] };

  // when
  const out = await reviewTheLastSailing(answers);

  // then
  const heads = out.review.split("\n").filter(line => /^\d+\. /.test(line));
  assert.deepEqual(heads, ["1. Method `findLastSailing` in `FerryTimetable`", "2. Class `FerryTimetable` · existing code"]);
  const toConsider = out.review.split("## To consider\n\n")[1].split("\n\n## ")[0];
  assert.match(toConsider, /^2\. Class `FerryTimetable` · existing code\n   - Prediction Failure: The change did not touch this code\. Should it change now, in a later change, or stay as it is\?\n   - Found: The class name promises a timetable/);
  assert.doesNotMatch(toConsider, /Confidence/);
});

test("should count the findings and the items to consider apart in the banner", async () => {
  // given
  const answers = { findings: [aNameFinding({ inChange: false }), aStepFinding({ inChange: true })] };

  // when
  const out = await reviewTheLastSailing(answers);

  // then
  assert.match(out.banner, /findings: 1 kept \(0 high, 1 moderate, 0 low\), 1 to consider \(1 in existing code\), 0 rejected/);
  assert.match(out.evidence, /Cause: in the change\n/);
  assert.match(out.evidence, /Cause: existing code\nTo consider: The change did not touch this code/);
});

test("should set the SARIF baseline state to new in the change and to unchanged in existing code", async () => {
  // given
  const answers = { findings: [aNameFinding({ inChange: false }), aStepFinding({ inChange: true })] };

  // when
  const out = await reviewTheLastSailing(answers);

  // then
  const stateByName = Object.fromEntries(out.sarif.runs[0].results
    .map(result => [result.locations[0].logicalLocations[0].fullyQualifiedName, result.baselineState]));
  assert.deepEqual(stateByName, { "FerryTimetable#findLastSailing": "new", FerryTimetable: "unchanged" });
  const levelByName = Object.fromEntries(out.sarif.runs[0].results
    .map(result => [result.locations[0].logicalLocations[0].fullyQualifiedName, result.level]));
  assert.deepEqual(levelByName, { "FerryTimetable#findLastSailing": "warning", FerryTimetable: "note" });
});
