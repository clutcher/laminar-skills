const LINE_BREAK = "\n";

const PATH_SEPARATOR = /( \/ |^\s*- In: |^\s*"abstractionPath": "| · |",?$)/;

// Whether 2 texts are the same but for pieces that isAllowed takes, cut in the same way.
function differsOnlyIn(expected, actual, separator, isAllowed) {
  if (expected === undefined || actual === undefined) return false;
  const [expectedPieces, actualPieces] = [expected, actual].map(text => text.split(LINE_BREAK).flatMap(line => line.split(separator)));
  return expectedPieces.length === actualPieces.length && expectedPieces.every((piece, index) => piece === actualPieces[index] || isAllowed(piece, actualPieces[index]));
}

const isAFileNameWithItsExtension = (former, present) => present.split(".").length > 1 && (present.startsWith(`${former}.`) || present.endsWith(`.${former}`));

const LINE_OF_A_PLACE = /("(?:fromLine|toLine)": |(?<=[\w.]):(?=\d))/;

const isTheNextNameLine = (former, present) => /^\d+\b/.test(former) && /^\d+\b/.test(present) && former.replace(/^\d+/, "") === present.replace(/^\d+/, "");

const LINE_OF_NO_ANSWER_OF_THE_FINDER = "Answer: no answer finder call answered, so this stays as it was";

// The review of today asks the finder in these runs too, once in each, with the stored answers of the refuter and the verifier.
const RUNS_THAT_ASK_THE_FINDER_ON_A_LOWERED_FINDING = Object.freeze(["suite/case-031", "suite/case-394", "suite/case-414"]);

const leaveOutTheLineOfTheFinder = text => text.split(LINE_BREAK).filter(line => line !== LINE_OF_NO_ANSWER_OF_THE_FINDER).join(LINE_BREAK);

const VERSION_OF_THE_PLUGIN = /("name": "laminar-review",\s*"version": )"\d+\.\d+\.\d+"/;

const leaveOutTheVersionOfThePlugin = text => text.replace(VERSION_OF_THE_PLUGIN, "$1\"\"");

const NO_OWN_LINE = "E6 no own line stands in the abstraction";

const LINES_OF_THE_PYTHON_PROPERTY = Object.freeze(["openConstructs A13"]);

// In a patch the extraction of today gives lines of 1 method to another, and the enrichments repeat them. A repair changes messages, so it waits for the 2 tickets.
const WRONG_LINES_BY_RUN_MAP = new Map([
  ...["suite/case-353", "fixture/refund-guarded-inside-in-python-with-no-checker-set-up", "planted/refund-guarded-inside-in-python-with-no-checker-set-up-fixture",
    ...["MOVED", "application", "class", "variable", "module", "method", "whole"].map(name => `planted/case-353-${name}`)].map(runName => [runName, LINES_OF_THE_PYTHON_PROPERTY]),
  ["planted/planted-shop-order.rb", ["slice A7", "slice A8"]],
  ["planted/planted-shop-excluded", ["slice A56", "slice A57"]],
  ["planted/planted-shop-files", ["slice A77", "slice A78"]],
  ["planted/planted-shop-created-patch", ["slice A77", "slice A78"]],
]);

const holdsOnlyTheWrongLinesOfTheRun = (runName, untruths) => {
  const wrongLines = WRONG_LINES_BY_RUN_MAP.get(runName);
  return wrongLines !== undefined && untruths.length === wrongLines.length && wrongLines.every((line, index) => untruths[index].endsWith(`: ${NO_OWN_LINE}: ${line}`));
};

const LIMIT_OF_THE_JUDGES = /^(- )?The (?:review does not ask yet|judges do not ask) whether several places hold the same decision, .*$/m;

const leaveOutTheLimitOfTheJudges = text => text.replace(LIMIT_OF_THE_JUDGES, "");

// Each difference that the plan of the move names, and the version of the plugin, which each release moves, with the row in which it can stand. Every other difference fails the proof.
export const KNOWN_DIFFERENCES = Object.freeze([
  {
    name: "the refuter is not asked where the proving line does not stand",
    rows: ["second-look"],
    holds: ({ role, expected, actual }) => role === "refuter" && actual === undefined && expected.includes("\nLine the review found after the judge wrote the claim: "),
  },
  {
    name: "the name of a file has its extension",
    rows: ["by-failure"],
    holds: ({ expected, actual }) => differsOnlyIn(expected, actual, PATH_SEPARATOR, isAFileNameWithItsExtension),
  },
  {
    name: "a place is the line in which the name stands",
    rows: ["by-failure"],
    holds: ({ expected, actual }) => differsOnlyIn(expected, actual, LINE_OF_A_PLACE, isTheNextNameLine),
  },
  {
    name: "the report names the version of the plugin that wrote it",
    rows: ["reports"],
    holds: ({ what, expected, actual }) => what === "review.sarif" && expected !== undefined && actual !== undefined && leaveOutTheVersionOfThePlugin(expected) === leaveOutTheVersionOfThePlugin(actual),
  },
  {
    name: "the report of a document says that the review by failure asks what the judges do not, by D524 (aaa)",
    rows: ["reports"],
    holds: ({ what, expected, actual }) => what === "review.md" && expected !== undefined && actual !== undefined && expected !== actual && leaveOutTheLimitOfTheJudges(expected) === leaveOutTheLimitOfTheJudges(actual),
  },
  {
    name: "the stored run is older than the answer finder, so the report says that no call of it answered",
    rows: ["reports"],
    holds: ({ what, holdsAnAnswerOfTheFinder, expected, actual }) => what === "review-evidence.md" && !holdsAnAnswerOfTheFinder && expected !== undefined && actual !== undefined && leaveOutTheLineOfTheFinder(actual) === expected,
  },
  {
    name: "the review of today asks the answer finder about this lowered finding too, and the stored run is older",
    rows: ["second-look", "reports"],
    holds: ({ run, role, what, expected, actual }) => RUNS_THAT_ASK_THE_FINDER_ON_A_LOWERED_FINDING.includes(run.name)
      && ((role === "answer-finder" && expected === undefined) || (what === "calls with no stored answer" && actual === 1)),
  },
  {
    name: "the extraction of a patch gives lines of 1 method to another, by tickets 3 (Python) and 4 (Ruby) for after the switch",
    rows: ["truths"],
    holds: ({ run, what, mode, actual }) => what === "enrichments.json" && mode === "PATCH" && holdsOnlyTheWrongLinesOfTheRun(run.name, actual),
  },
]);

export const findKnownDifference = (rowName, difference) => KNOWN_DIFFERENCES.find(({ rows, holds }) => rows.includes(rowName) && holds(difference));
