import { BY_FAILURE } from "./rows/ByFailureRow.mjs";
import { FILTERS } from "./rows/FilterRow.mjs";
import { IO_CACHE } from "./rows/IoCacheRow.mjs";
import { LINE_NAMES } from "./rows/LineNamesRow.mjs";
import { PARITY } from "./rows/ParityRow.mjs";
import { SELF_CHECK } from "./rows/SelfCheckRow.mjs";
import { SILENT_SCREEN } from "./rows/SilentScreenRow.mjs";
import { DECISIONS, UNCHANGED_CODE } from "./rows/ShapeRunRows.mjs";
import { AGENTS, COST, FORMS, MESSAGES, REPORTS, SECOND_LOOK } from "./rows/StoredReviewRows.mjs";
import { TRUTHS } from "./rows/TruthRow.mjs";

// A row takes the evidence of 1 run of its source and gives what must be equal. Rows of 1 source share the replay of a run.
export const ROWS = Object.freeze([MESSAGES, SECOND_LOOK, REPORTS, AGENTS, COST, IO_CACHE, SILENT_SCREEN, FILTERS, FORMS, TRUTHS, LINE_NAMES, BY_FAILURE, DECISIONS, UNCHANGED_CODE, SELF_CHECK, PARITY]);

export function listJobs(rows, context) {
  return [...new Set(rows.map(({ source }) => source))].flatMap(source => source.listRuns(context).map(run => ({ sourceName: source.name, run })));
}

export const findRowsOfTheSource = (sourceName, rowNames) => ROWS.filter(({ name, source }) => source.name === sourceName && rowNames.includes(name));
