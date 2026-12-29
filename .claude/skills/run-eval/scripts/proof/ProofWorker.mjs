import { formatFirstDifferentLine, isTheSameValue } from "./Difference.mjs";
import { findKnownDifference } from "./KnownDifferences.mjs";
import { findRowsOfTheSource } from "./ProofRows.mjs";

let context;

function compareTheRow(row, run, givenEvidence) {
  const evidence = context.plantsAFault ? row.plantAFault(givenEvidence, context) : givenEvidence;
  const comparisons = row.listComparisons(evidence, context);
  const differing = comparisons.filter(({ expected, actual }) => !isTheSameValue(expected, actual));
  return {
    rowName: row.name,
    compared: comparisons.length,
    differences: differing.map(difference => ({ run: run.name, what: difference.what, detail: formatFirstDifferentLine(difference.expected, difference.actual), knownAs: findKnownDifference(row.name, { run, ...difference })?.name })),
  };
}

// A row can read more from a run than its source gives to every row.
async function compareOrStop(row, run, evidence) {
  try {
    const isWithFurtherEvidence = row.readFurtherEvidence !== undefined;
    return compareTheRow(row, run, isWithFurtherEvidence ? { ...evidence, ...(await row.readFurtherEvidence(evidence, context)) } : evidence);
  } catch (error) {
    return createStop(row, run, error);
  }
}

const createStop = (row, run, error) => ({ rowName: row.name, compared: 1, differences: [{ run: run.name, what: "the run stopped", detail: String(error.stack ?? error).slice(0, 900) }] });

async function proveTheRun({ sourceName, run }) {
  const rows = findRowsOfTheSource(sourceName, context.rowNames);
  try {
    const evidence = await rows[0].source.replay(run, context, { needsAReport: rows.some(({ needsAReport }) => needsAReport === true) });
    return await Promise.all(rows.map(row => compareOrStop(row, run, evidence)));
  } catch (error) {
    return rows.map(row => createStop(row, run, error));
  }
}

process.on("message", async message => {
  if (message.context !== undefined) {
    context = message.context;
    process.send({ isReady: true });
    return;
  }
  process.send({ results: await proveTheRun(message) });
});
