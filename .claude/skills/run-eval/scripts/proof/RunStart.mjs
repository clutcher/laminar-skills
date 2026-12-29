import fs from "node:fs";
import path from "node:path";
import { importFromThePlugin } from "../headless/PlanOfTheFiles.mjs";
import { writeRunFacts } from "../../../../../plugins/laminar/skills/review/scripts/run-files/RunFactsFile.mjs";

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

const CODE_GRAPH_FILE = "code-graph.json";

const SHAPE_MODEL_FILE = "shape-model.json";

const DOCUMENTS_FILE = "documents.json";

const holdsSomething = value => value !== undefined && value !== null && Object.keys(value).length > 0;

const KEYS_LEFT_OUT_WHERE_EMPTY = Object.freeze(["leftOutFiles", "changedLinesOfTheKindBase", "wholeFiles"]);

export function listFilterWords(storedFolder) {
  const { filter } = readJson(path.join(storedFolder, "prepare.json"));
  return Object.entries(filter ?? {}).filter(([, values]) => values.length > 0).flatMap(([name, values]) => [`--${name}`, values.join(",")]);
}

// No stored run holds run-facts.json, which the extract of today writes beside the code graph, so its facts are read from the abstractions file of the run.
export function writeExtractedFiles(storedFolder, runFolder, changeTheFacts = facts => facts) {
  const stored = readJson(path.join(storedFolder, "review-abstractions.json"));
  fs.copyFileSync(path.join(storedFolder, CODE_GRAPH_FILE), path.join(runFolder, CODE_GRAPH_FILE));
  writeRunFacts(runFolder, changeTheFacts({
    mode: stored.mode,
    modeReason: stored.modeReason,
    target: stored.target ?? "",
    counts: stored.counts,
    excluded: stored.excluded ?? [],
    notParsed: stored.notParsed ?? [],
    ...Object.fromEntries(KEYS_LEFT_OUT_WHERE_EMPTY.filter(key => holdsSomething(stored[key])).map(key => [key, stored[key]])),
    dependencies: stored.dependencies,
    publicChangeKinds: stored.publicChangeKinds,
  }));
}

function planTheShape(replay, storedFolder) {
  const givenModel = path.join(storedFolder, "input", SHAPE_MODEL_FILE);
  const { target } = readJson(path.join(storedFolder, "prepare.json"));
  const shape = fs.existsSync(givenModel) ? givenModel : path.join(storedFolder, SHAPE_MODEL_FILE);
  return replay.run(["plan", "--repo", target, "--shape", shape, "--run", replay.runFolder, ...listFilterWords(storedFolder)]);
}

async function planTheDocument(replay, storedFolder) {
  const { form, sourceRoot, documents } = readJson(path.join(storedFolder, DOCUMENTS_FILE));
  if (form !== "document") throw new Error(`the proof starts no document run of the form ${form}`);

  await replay.run(["extract", "--by-judges", "--run", replay.runFolder, "--document", path.join(sourceRoot, documents[0].path)]);
  return replay.run(["plan", "--run", replay.runFolder, ...listFilterWords(storedFolder)]);
}

function planTheFilesOfTheSample(replay, folderWithItsFiles) {
  fs.cpSync(folderWithItsFiles, replay.runFolder, { recursive: true });
  return replay.planFromTheFilesOfTheRun();
}

// A run whose I/O rules came from the cache of the user asked no screen, so the cache of the proof holds the same rules under the key of the scripts of today.
async function cacheTheStoredIoRules({ plugin }, storedFolder) {
  const { ioCachedRules } = readJson(path.join(storedFolder, "prepare.json"));
  const { dependencies } = readJson(path.join(storedFolder, "review-abstractions.json"));
  const { createRuleKey, IoRuleCache } = await importFromThePlugin(plugin, "review/judges/io/IoRuleCache.mjs");
  new IoRuleCache().write(createRuleKey(dependencies), ioCachedRules ?? []);
}

export async function startTheRun(replay, { storedFolder, folderWithItsFiles }, { startsFromTheFiles }) {
  if (startsFromTheFiles) return planTheFilesOfTheSample(replay, folderWithItsFiles);
  if (fs.existsSync(path.join(storedFolder, SHAPE_MODEL_FILE))) return planTheShape(replay, storedFolder);
  if (fs.existsSync(path.join(storedFolder, DOCUMENTS_FILE))) return planTheDocument(replay, storedFolder);

  writeExtractedFiles(storedFolder, replay.runFolder);
  await cacheTheStoredIoRules(replay, storedFolder);
  return replay.run(["plan", "--run", replay.runFolder, ...listFilterWords(storedFolder)]);
}
