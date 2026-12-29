import fs from "node:fs";
import path from "node:path";
import { importFromTheSkills } from "../../headless/PlanOfTheFiles.mjs";

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

const listShapeRunFolders = ({ shapeRunList }) => fs.readFileSync(shapeRunList, "utf8").split("\n").filter(Boolean).map(file => path.dirname(file)).filter(folder => fs.existsSync(folder));

const readRunNumber = folder => Number(path.basename(folder));

const DECIDED_REVIEW_FILE = "decided-review.json";

const DecisionState = Object.freeze({ CONFIRMED: "confirmed", CHANGED: "changed", NO_LINES: "no lines" });

// The numbers of the plan: what the review of today finds on the stored decisions that hold a fingerprint of their lines.
const COUNT_BY_DECISION_STATE_MAP = new Map([[DecisionState.CONFIRMED, 185], [DecisionState.CHANGED, 8], [DecisionState.NO_LINES, 1]]);

const DECIDED_SHAPE_RUNS = {
  name: "decided-shape-runs",
  folderNames: ["shapeRunList"],
  listRuns: () => [{ name: "every-decided-shape-run" }],

  async replay(run, { folders, plugin }) {
    const { LinesFingerprintsOfTheRun } = await importFromTheSkills(plugin, "review/scripts/review/render/verdicts/LinesFingerprint.mjs");
    const states = listShapeRunFolders(folders).filter(folder => fs.existsSync(path.join(folder, DECIDED_REVIEW_FILE))).flatMap(folder => {
      const linesOfTheRun = LinesFingerprintsOfTheRun.readFrom(folder);
      return (readJson(path.join(folder, DECIDED_REVIEW_FILE)).decided ?? []).filter(({ linesFingerprint }) => linesFingerprint).map(({ displayName, formerNames = [], scale, file, renameMask = [], linesFingerprint }) => {
        const found = linesOfTheRun.findLinesFingerprint([displayName, ...formerNames], scale.toLowerCase(), file, renameMask);
        if (found === linesFingerprint) return DecisionState.CONFIRMED;
        return found ? DecisionState.CHANGED : DecisionState.NO_LINES;
      });
    });
    return { states };
  },
};

export const DECISIONS = {
  name: "decisions",
  title: "the decisions of a user in the stored shape runs",
  source: DECIDED_SHAPE_RUNS,
  listComparisons: ({ states }) => [...COUNT_BY_DECISION_STATE_MAP].map(([state, count]) => ({ what: state, expected: count, actual: states.filter(each => each === state).length })),
  plantAFault: ({ states }) => ({ states: states.slice(1) }),
};

const Standing = Object.freeze({ BOTH: "unchanged by both rules", ONLY_TODAY: "unchanged only by the rule of today", ONLY_NEW: "unchanged only by the new rule" });

const COUNT_BY_STANDING_MAP = new Map([[Standing.BOTH, 11_315], [Standing.ONLY_TODAY, 46], [Standing.ONLY_NEW, 508]]);

const KEYS_OF_THE_RUN = new Set(["id", "abstractionId", "bytes", "line", "from", "to"]);

const LINE_NUMBER = /(^|[^\w.])\d+(?=:)/g;

// The rule of the review before the move: the whole item of prepare.json, with its ids, its span and the number of each line left out.
const formatItemByTheRuleOfToday = item => JSON.stringify(item, (key, value) => {
  if (KEYS_OF_THE_RUN.has(key) || (key === "lines" && !Array.isArray(value))) return undefined;
  return typeof value === "string" ? value.replace(LINE_NUMBER, "$1#") : value;
});

const createStoredKey = ({ displayName, scale, judgeType }) => [displayName, String(scale).toLowerCase(), judgeType].join("\t");

function listPairsOfShapeRuns(folders) {
  const foldersByResultsFolderMap = Map.groupBy(listShapeRunFolders(folders), folder => path.dirname(folder));
  return [...foldersByResultsFolderMap.values()].flatMap(shapeRuns => {
    const ordered = shapeRuns.sort((left, right) => readRunNumber(left) - readRunNumber(right));
    return ordered.slice(1).map((runFolder, index) => ({ earlierFolder: ordered[index], runFolder }));
  });
}

const PAIRS_OF_SHAPE_RUNS = {
  name: "pairs-of-shape-runs",
  folderNames: ["shapeRunList"],
  listRuns: () => [{ name: "every-pair-of-shape-runs" }],

  async replay(run, { folders, plugin }) {
    const { readPlannedItems } = await importFromTheSkills(plugin, "review/scripts/review/judges/PlannedItems.mjs", "review/scripts/run-files/PlannedItems.mjs");
    const { readTextThatTheJudgeReads } = await importFromTheSkills(plugin, "design/scripts/round/JudgedText.mjs");
    const readItems = folder => {
      const textByIdMap = new Map(readJson(path.join(folder, "prepare.json")).codeUnderReview.map(item => [String(item.id), formatItemByTheRuleOfToday(item)]));
      return readPlannedItems(folder).items.map(item => ({ key: createStoredKey(item), textOfToday: textByIdMap.get(item.id), textOfTheJudge: readTextThatTheJudgeReads(folder, item) }));
    };
    const standings = listPairsOfShapeRuns(folders).flatMap(({ earlierFolder, runFolder }) => {
      const earlierItemsByKeyMap = Map.groupBy(readItems(earlierFolder), ({ key }) => key);
      return readItems(runFolder).map(item => {
        const earlierItems = earlierItemsByKeyMap.get(item.key) ?? [];
        const isUnchangedToday = earlierItems.some(({ textOfToday }) => textOfToday === item.textOfToday);
        const isUnchangedNow = item.textOfTheJudge !== null && earlierItems.some(({ textOfTheJudge }) => textOfTheJudge === item.textOfTheJudge);
        if (isUnchangedToday && isUnchangedNow) return Standing.BOTH;
        if (isUnchangedToday) return Standing.ONLY_TODAY;
        return isUnchangedNow ? Standing.ONLY_NEW : undefined;
      });
    });
    return { standings };
  },
};

export const UNCHANGED_CODE = {
  name: "unchanged-code",
  title: "the code of a design that a shape run before judged as it stands",
  source: PAIRS_OF_SHAPE_RUNS,
  listComparisons: ({ standings }) => [...COUNT_BY_STANDING_MAP].map(([standing, count]) => ({ what: standing, expected: count, actual: standings.filter(each => each === standing).length })),
  plantAFault: ({ standings }) => ({ standings: standings.with(standings.indexOf(Standing.BOTH), undefined) }),
};
