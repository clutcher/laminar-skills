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
const { ChangedLinesText } = await import(path.join(scripts, "review/prepare/formats/ChangedLinesText.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { MergeStep } = await import(path.join(scripts, "review/merge/MergeStep.mjs"));
const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));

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

    public Sailing lastSailingFrom(String pier) {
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

const reviewedChange = (before, after) => {
  const repository = repositoryWith(before, after);
  const runFolder = createTemporaryFolder("laminar-changed-lines-run-");
  const extract = new WalkedExtract(ChangeReader.createFromRevisions(repository, "HEAD~1..HEAD", [], []));
  extract.writeTo(runFolder, extract.run());
  const prepared = JSON.parse(fs.readFileSync(path.join(runFolder, "review-abstractions.json"), "utf8"));
  const step = new PrepareStep(prepared).run();
  step.writeTo(runFolder);
  return { repository, runFolder, step };
};

const codeUnderReviewFileOf = (reviewed, displayName, judgeType) => {
  const codeUnderReview = reviewed.step.codeUnderReview.find(listedCodeUnderReview => listedCodeUnderReview.displayName === displayName && listedCodeUnderReview.judgeType === judgeType);
  assert.ok(codeUnderReview, `no code under review for ${displayName} and ${judgeType}`);
  return fs.readFileSync(path.join(reviewed.runFolder, "code-under-review", `${codeUnderReview.id}-${codeUnderReview.judgeType}.md`), "utf8");
};

const changedLinesLabelOf = text => (/^Changed lines: .*$/m.exec(text) || ["no label"])[0];

const removed = reviewed => {
  fs.rmSync(reviewed.repository, { recursive: true, force: true });
  fs.rmSync(reviewed.runFolder, { recursive: true, force: true });
};

test("should name every line of a created class as changed when the change writes the class whole", () => {
  // given
  const reviewed = reviewedChange({ [TIMETABLE]: TIMETABLE_BEFORE }, { [CROSSING_FARE]: CROSSING_FARE_SOURCE });

  // when
  const label = changedLinesLabelOf(codeUnderReviewFileOf(reviewed, "CrossingFare", "judge-simplicity-class"));

  // then
  assert.equal(label, "Changed lines: 3-7");
  removed(reviewed);
});

test("should name only the lines of the added method when the change adds one method to an existing class", () => {
  // given
  const reviewed = reviewedChange({ [TIMETABLE]: TIMETABLE_BEFORE }, { [TIMETABLE]: TIMETABLE_WITH_THE_LAST_SAILING });

  // when
  const methodLabel = changedLinesLabelOf(codeUnderReviewFileOf(reviewed, "FerryTimetable#lastSailingFrom", "judge-simplicity-method"));
  const classLabel = changedLinesLabelOf(codeUnderReviewFileOf(reviewed, "FerryTimetable", "judge-simplicity-class"));

  // then
  assert.equal(methodLabel, "Changed lines: 11-13");
  assert.equal(classLabel, "Changed lines: 10-13");
  removed(reviewed);
});

test("should name the line after which the change removed a guard when the removal leaves no changed line in the method", () => {
  // given
  const reviewed = reviewedChange({ [TIMETABLE]: TIMETABLE_BEFORE }, { [TIMETABLE]: TIMETABLE_WITHOUT_THE_GUARD });

  // when
  const label = changedLinesLabelOf(codeUnderReviewFileOf(reviewed, "FerryTimetable#departuresFrom", "judge-simplicity-method"));

  // then
  assert.equal(label, "Changed lines: none · removed after 6");
  removed(reviewed);
});

test("should say none when no line of the slice was added, altered or removed by the change", () => {
  // given
  const changedLines = new ChangedLinesText({ [TIMETABLE]: { lines: [[11, 13]], removedAfter: [] } });
  const departures = {
    id: "U1", abstractionId: "A1", displayName: "FerryTimetable#departuresFrom", scale: "METHOD", track: "SIMPLICITY",
    judgeType: "judge-simplicity-method", changeKind: "INTERNALS_CHANGED", path: TIMETABLE, boundaryRank: "DOMAIN_MODEL", isTest: false,
    checks: [{ id: "S2", name: "Prediction Failure", fields: [] }],
    slice: { need: "THE_MEMBER_AND_ITS_TYPE_HEADS", sections: [{ section: "ownLines", lines: [
      "6:     public List<Sailing> departuresFrom(String pier) {",
      "7:         return sailings.stream().filter(sailing -> sailing.pier().equals(pier)).toList();",
      "8:     }",
    ] }] },
  };

  // when
  const text = formatCodeUnderReviewText(departures, { changedLines });

  // then
  assert.equal(changedLinesLabelOf(text), "Changed lines: none");
  assert.ok(text.endsWith("```\n\nChanged lines: none\n"));
});

const THE_SLICE = [
  "3: public class FerryTimetable {",
  "6:     public List<Sailing> departuresFrom(String pier) {",
  "11:     public Sailing lastSailingFrom(String pier) {",
  "12:         return departuresFrom(pier).getLast();",
];

const THE_TIMETABLE_UNDER_REVIEW = {
  id: "U1", abstractionId: "A1", displayName: "FerryTimetable", name: "FerryTimetable", enclosing: "", path: TIMETABLE, lines: { from: 3, to: 14 },
  scale: "CLASS", track: "SIMPLICITY", judgeType: "judge-simplicity-class", isTest: false,
  checks: [{ id: "S2", name: "Prediction Failure", fields: [] }, { id: "S5", name: "Unnamed Part Failure", fields: [] }],
};

const THE_LAST_SAILING_UNDER_REVIEW = {
  id: "U2", abstractionId: "A2", displayName: "FerryTimetable#lastSailingFrom", name: "lastSailingFrom", enclosing: "FerryTimetable", path: TIMETABLE, lines: { from: 11, to: 13 },
  scale: "METHOD", track: "SIMPLICITY", judgeType: "judge-simplicity-method", isTest: false,
  checks: [{ id: "S2", name: "Prediction Failure", fields: [] }],
};

const aNameFinding = fields => ({
  codeUnderReviewId: "U1", check: "S2",
  evidence: [{ file: TIMETABLE, lines: [3] }],
  summary: "The class name promises a timetable while the class also picks the last sailing of a pier.",
  direction: "move the choice of a sailing to the owner of the pier",
  confidence: "high",
  prediction: "the sailings of the ferry by time", found: "the sailings and a choice among them",
  ...fields,
});

const aStepFinding = fields => ({
  codeUnderReviewId: "U2", check: "S2",
  evidence: [{ file: TIMETABLE, lines: [12] }],
  summary: "The method name promises the last sailing while the body reads every departure twice.",
  direction: "read the departures once",
  confidence: "moderate",
  whatWouldConfirm: "the size of the departure list",
  prediction: "the last sailing from the pier", found: "the last departure after two reads",
  ...fields,
});

const runFolderWith = ({ findings, verdicts }) => {
  const folder = createTemporaryFolder("laminar-changed-lines-merge-");
  fs.mkdirSync(path.join(folder, "returns"), { recursive: true });
  fs.mkdirSync(path.join(folder, "code-under-review"), { recursive: true });
  const changedLines = { [TIMETABLE]: { lines: [[10, 13]], removedAfter: [] } };
  const everyCodeUnderReview = [THE_TIMETABLE_UNDER_REVIEW, THE_LAST_SAILING_UNDER_REVIEW]
    .map(codeUnderReview => ({ ...codeUnderReview, slice: { need: "THE_MEMBER_AND_ITS_TYPE_HEADS", sections: [{ section: "ownLines", lines: THE_SLICE }] } }));
  fs.writeFileSync(path.join(folder, "review-abstractions.json"), JSON.stringify({
    mode: "REPOSITORY", modeReason: "the tree holds every path of the change", counts: { files: 1, abstractions: 2 }, excluded: [],
    abstractions: [{ id: "A1", path: TIMETABLE, children: [], slice: { need: "THE_MEMBER_AND_ITS_TYPE_HEADS", sections: [{ section: "ownLines", lines: THE_SLICE }] } }],
    abstractionsOfTheChange: [], changedLines,
  }));
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ mode: "REPOSITORY", target: "/tmp/laminar-review/harbour", notAnswered: [], counts: { codeUnderReview: 2 }, codeUnderReview: everyCodeUnderReview }));
  for (const codeUnderReview of everyCodeUnderReview) {
    fs.writeFileSync(path.join(folder, "code-under-review", `${codeUnderReview.id}-${codeUnderReview.judgeType}.md`), formatCodeUnderReviewText(codeUnderReview, { changedLines: new ChangedLinesText(changedLines) }));
  }
  fs.writeFileSync(path.join(folder, "returns", "possible-findings.json"), JSON.stringify({ findings, notRun: [] }));
  fs.writeFileSync(path.join(folder, "returns", "verdicts.json"), JSON.stringify({ verifierVerdict: "The change adds the last sailing of a pier to the timetable. It reads the departures twice.", verdicts }));
  return folder;
};

const mergedAndRendered = folder => {
  new MergeStep(folder, path.join(folder, "returns", "possible-findings.json")).run().writeTo();
  const written = new RenderStep(folder, path.join(folder, "returns", "verdicts.json")).run().writeTo();
  return {
    written,
    merged: JSON.parse(fs.readFileSync(path.join(folder, "merge.json"), "utf8")),
    draftLines: JSON.parse(fs.readFileSync(path.join(folder, "merge.json"), "utf8")).draftLines,
    draftLinesText: fs.readFileSync(path.join(folder, "draft-lines.md"), "utf8"),
    draft: fs.readFileSync(path.join(folder, "draft.md"), "utf8"),
    review: fs.readFileSync(path.join(folder, "review.md"), "utf8"),
    evidence: fs.readFileSync(path.join(folder, "review-evidence.md"), "utf8"),
    sarif: JSON.parse(fs.readFileSync(path.join(folder, "review.sarif"), "utf8")),
  };
};

const itemIdOf = (merged, displayName) => merged.groups.find(group => group.displayName === displayName).id;

test("should keep the judge's mark of existing code through the merge into the draft the verifier reads", () => {
  // given
  const folder = runFolderWith({ findings: [aNameFinding({ inChange: false }), aStepFinding({ inChange: true })], verdicts: [] });

  // when
  const out = mergedAndRendered(folder);

  // then
  const nameItem = out.draftLines.items.find(item => item.displayName === "FerryTimetable");
  const stepItem = out.draftLines.items.find(item => item.displayName === "FerryTimetable#lastSailingFrom");
  assert.equal(nameItem.inChange, false);
  assert.equal(stepItem.inChange, true);
  assert.equal(stepItem.changedLines, `${TIMETABLE}:11-12`);
  assert.match(out.draft, /^\d+\. \[G\d+\] Class `FerryTimetable` · existing code$/m);
  assert.match(out.draft, /^\d+\. \[G\d+\] Method `lastSailingFrom` in `FerryTimetable`$/m);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should name the changed lines of a quoted file once, beside its path, in the text the verifier reads", () => {
  // given
  const folder = runFolderWith({ findings: [aNameFinding({ inChange: false }), aStepFinding({ inChange: true })], verdicts: [] });

  // when
  const out = mergedAndRendered(folder);

  // then
  const fileLines = out.draftLinesText.split("\n").filter(line => line.startsWith("File: "));
  assert.ok(fileLines.includes(`File: ${TIMETABLE} · Changed lines: 11-12`));
  assert.match(out.draftLinesText, /^Item: G\d+ · `FerryTimetable#lastSailingFrom`\nChecks: [^\n]+\nTo consider: none\nJudge type: [^\n]+\nIn change: yes · changed quoted lines: ferry\/src\/main\/java\/org\/harbour\/ferry\/FerryTimetable\.java:12$/m);
  assert.match(out.draftLinesText, /^Item: G\d+ · `FerryTimetable`\nChecks: [^\n]+\nTo consider: none\nJudge type: [^\n]+\nIn change: no · changed quoted lines: none$/m);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should move a finding to existing code when the verifier's verdict sets the mark the other way", () => {
  // given
  const findings = [aNameFinding({ inChange: true }), aStepFinding({ inChange: true })];
  const first = runFolderWith({ findings, verdicts: [] });
  const groupId = itemIdOf(mergedAndRendered(first).merged, "FerryTimetable");
  const folder = runFolderWith({ findings, verdicts: [{ itemId: groupId, decision: "keep", inChange: false }] });

  // when
  const out = mergedAndRendered(folder);

  // then
  assert.match(out.review, /^\d+\. Class `FerryTimetable` · existing code$/m);
  assert.match(out.evidence, /Cause: existing code, set by the verifier/);
  fs.rmSync(first, { recursive: true, force: true });
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should mark a finding in the change where a line of its evidence changed and in existing code where none did and the judge set no mark", () => {
  // given
  const folder = runFolderWith({ findings: [aNameFinding({}), aStepFinding({ inChange: false })], verdicts: [] });

  // when
  const out = mergedAndRendered(folder);

  // then
  const nameItem = out.draftLines.items.find(item => item.displayName === "FerryTimetable");
  const stepItem = out.draftLines.items.find(item => item.displayName === "FerryTimetable#lastSailingFrom");
  assert.deepEqual([nameItem.inChange, stepItem.inChange], [false, true]);
  assert.match(out.written.banner, /1 kept \(0 high, 1 moderate, 0 low\), 1 to consider \(1 in existing code\)/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should keep the judge's mark of a finding in the change whose cause changed while no line of its evidence did", () => {
  // given
  const folder = runFolderWith({ findings: [aNameFinding({ inChange: true })], verdicts: [] });

  // when
  const out = mergedAndRendered(folder);

  // then
  assert.equal(out.draftLines.items[0].inChange, true);
  assert.equal(out.draftLines.items[0].changedQuotedLines, "none");
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should print a finding in existing code under To consider as a question, after the findings, with no confidence", () => {
  // given
  const folder = runFolderWith({ findings: [aNameFinding({ inChange: false }), aStepFinding({ inChange: true })], verdicts: [] });

  // when
  const out = mergedAndRendered(folder);

  // then
  const heads = out.review.split("\n").filter(line => /^\d+\. /.test(line));
  assert.deepEqual(heads, ["1. Method `lastSailingFrom` in `FerryTimetable`", "2. Class `FerryTimetable` · existing code"]);
  const toConsider = out.review.split("## To consider\n\n")[1].split("\n\n## ")[0];
  assert.match(toConsider, /^2\. Class `FerryTimetable` · existing code\n   - Prediction Failure: The change did not touch this code\. Should it change now, in a later change, or stay as it is\?\n   - Found: The class name promises a timetable/);
  assert.doesNotMatch(toConsider, /Confidence/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should count the findings and the items to consider apart in the banner", () => {
  // given
  const folder = runFolderWith({ findings: [aNameFinding({ inChange: false }), aStepFinding({ inChange: true })], verdicts: [] });

  // when
  const out = mergedAndRendered(folder);

  // then
  assert.match(out.written.banner, /findings: 1 kept \(0 high, 1 moderate, 0 low\), 1 to consider \(1 in existing code\), 0 rejected/);
  assert.match(out.evidence, /Cause: in the change\n/);
  assert.match(out.evidence, /Cause: existing code\nTo consider: The change did not touch this code/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should set the SARIF baseline state to new in the change and to unchanged in existing code", () => {
  // given
  const folder = runFolderWith({ findings: [aNameFinding({ inChange: false }), aStepFinding({ inChange: true })], verdicts: [] });

  // when
  const out = mergedAndRendered(folder);

  // then
  const stateByName = Object.fromEntries(out.sarif.runs[0].results
    .map(result => [result.locations[0].logicalLocations[0].fullyQualifiedName, result.baselineState]));
  assert.deepEqual(stateByName, { "FerryTimetable#lastSailingFrom": "new", FerryTimetable: "unchanged" });
  const levelByName = Object.fromEntries(out.sarif.runs[0].results
    .map(result => [result.locations[0].logicalLocations[0].fullyQualifiedName, result.level]));
  assert.deepEqual(levelByName, { "FerryTimetable#lastSailingFrom": "warning", FerryTimetable: "note" });
  fs.rmSync(folder, { recursive: true, force: true });
});
