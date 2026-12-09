import fs from "node:fs";
import path from "node:path";

// Splits the weighted items into batches of about even weight: the heaviest item goes first, each to the lightest batch.
export function splitIntoEvenBatches(weightedItems, batchCount) {
  const batches = Array.from({ length: batchCount }, () => ({ weight: 0, items: [] }));
  const heaviestFirst = [...weightedItems].sort((left, right) => right.weight - left.weight);
  for (const { item, weight } of heaviestFirst) {
    const lightest = batches.reduce((lighter, batch) => (batch.weight < lighter.weight ? batch : lighter));
    lightest.items.push(item);
    lightest.weight += weight;
  }

  return batches.map(batch => batch.items);
}

// The compact args of 1 batch: the folder that holds the run folders, their names, and the waves of each run with more than 1.
function getCompactArgs(items) {
  if (!items.length) return { root: "", cases: [] };

  const root = path.dirname(items[0].runFolder);
  if (items.some(item => path.dirname(item.runFolder) !== root)) return null;

  const waveCountsMap = {};
  for (const item of items.filter(item => item.waves > 1)) waveCountsMap[path.basename(item.runFolder)] = item.waves;
  const cases = items.map(item => path.basename(item.runFolder));
  return Object.keys(waveCountsMap).length ? { root, cases, waves: waveCountsMap } : { root, cases };
}

// Writes <stem>-items-N.json and <stem>-args-N.json for N from 1 to the batch count, and names any older batch file of a higher number, which it never deletes.
export function writeBatchFiles(suite, stem, weightedItems, batchCount) {
  const staleFiles = fs.readdirSync(suite).filter(name => {
    const found = new RegExp(`^${stem}-(?:items|args)-(\\d+)\\.json$`).exec(name);
    return found && Number(found[1]) > batchCount;
  });
  if (staleFiles.length) console.error(`batch files of an earlier call stay and are not current: ${staleFiles.join(", ")}`);

  const batches = splitIntoEvenBatches(weightedItems, batchCount);
  batches.forEach((items, index) => {
    fs.writeFileSync(path.join(suite, `${stem}-items-${index + 1}.json`), `${JSON.stringify(items, null, 2)}\n`);
    const compactArgs = getCompactArgs(items);
    if (compactArgs) fs.writeFileSync(path.join(suite, `${stem}-args-${index + 1}.json`), `${JSON.stringify(compactArgs, null, 2)}\n`);
    else console.error(`the runs of ${stem}-items-${index + 1}.json stand in more than 1 folder, so it has no ${stem}-args-${index + 1}.json`);
  });
  return batches.map(items => items.length);
}
