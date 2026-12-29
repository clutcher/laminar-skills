import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { importFromThePlugin } from "../../headless/PlanOfTheFiles.mjs";
import { STORED_REVIEW_RUNS } from "../sources/StoredReviewRuns.mjs";

const LINES_BEHIND_THE_LAST_ABSTRACTION = 5;

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

const importFromThePresent = (present, script) => import(pathToFileURL(path.join(present, "plugins/laminar/skills/review/scripts", script)).href);

const listTree = abstractions => abstractions.flatMap(abstraction => [abstraction, ...listTree(abstraction.innerAbstractions ?? [])]);

function countLinesByFile(placed) {
  const lastLineByFileMap = new Map();
  for (const { file, lastLine } of placed.filter(({ file }) => file)) lastLineByFileMap.set(file, Math.max(lastLineByFileMap.get(file) ?? 1, lastLine ?? 1));
  return lastLineByFileMap;
}

const readCodeGraph = folder => (fs.existsSync(path.join(folder, "code-graph.json")) ? readJson(path.join(folder, "code-graph.json")) : { abstractions: [] });

const listNames = (lineCount, readNameAndScale) => Array.from({ length: lineCount + LINES_BEHIND_THE_LAST_ABSTRACTION }, (_, index) => readNameAndScale(index + 1));

export const LINE_NAMES = {
  name: "line-names",
  title: "the name and the scale of every line of each file that a run holds",
  source: STORED_REVIEW_RUNS,
  folderNames: ["present"],

  async readFurtherEvidence({ run, runFolder }, { folders, plugin }) {
    const stored = readJson(path.join(run.storedFolder, "review-abstractions.json"));
    const { AbstractionsAtPlaces } = await importFromThePresent(folders.present, "review/merge/abstractions/AbstractionsAtPlaces.mjs");
    const { chooseRepositoryToRead } = await importFromThePresent(folders.present, "code/index.mjs");
    const { NamesOfLines } = await importFromThePlugin(plugin, "review/findings/names/NamesOfLines.mjs");
    const { readAbstractionsWithTheirEnrichments } = await importFromThePlugin(plugin, "run-files/abstractions/AbstractionsWithTheirEnrichments.mjs", "abstractions/AbstractionsWithTheirEnrichments.mjs");
    const { AbstractionsFile } = await importFromThePlugin(plugin, "abstractions/file/AbstractionsFile.mjs");
    const list = stored.abstractionsOfTheChange ?? [];
    const placed = [
      ...list.map(({ path: file, to }) => ({ file, lastLine: to })),
      ...listTree(stored.abstractions ?? []).map(({ path: file, lines }) => ({ file, lastLine: lines?.to })),
      ...readCodeGraph(run.storedFolder).abstractions.map(({ place }) => ({ file: place?.file, lastLine: place?.endLine ?? place?.startLine })),
    ];
    const given = { runFacts: readJson(path.join(runFolder, "run-facts.json")), abstractionsFile: new AbstractionsFile(readAbstractionsWithTheirEnrichments(runFolder)) };
    const [ofToday, present] = [new AbstractionsAtPlaces(run.storedFolder, chooseRepositoryToRead(stored.mode, stored.target) || "", list), new NamesOfLines(runFolder, given)];
    return {
      namesByFile: [...countLinesByFile(placed)].map(([file, lineCount]) => ({
        file,
        expected: listNames(lineCount, line => { const name = ofToday.readDisplayNameAt(file, line); return `${name} ${String(ofToday.readScaleAt(file, line, name)).toLowerCase()}`; }),
        actual: listNames(lineCount, line => { const name = present.readShownNameAt(file, line); return `${name} ${String(present.readScaleAt(file, line, name)).toLowerCase()}`; }),
      })),
    };
  },

  listComparisons: ({ namesByFile }) => namesByFile.map(({ file, expected, actual }) => ({ what: "names of a file", expected: [file, ...expected].join("\n"), actual: [file, ...actual].join("\n") })),
  plantAFault: ({ namesByFile, ...evidence }) => ({ ...evidence, namesByFile: namesByFile.map(each => ({ ...each, actual: ["planted", ...each.actual.slice(1)] })) }),
};
