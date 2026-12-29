#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { DocumentGradeStop, readTheResultsFile } from "../../../../plugins/laminar/evals/grade-document.mjs";
import { ABSTRACTIONS_FILE, Scale } from "../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";
import { readAbstractionsFile } from "../../../../plugins/laminar/skills/review/scripts/enrichments/file/AbstractionsFileReading.mjs";
import { FOLDER_LISTING_FILE } from "../../../../plugins/laminar/skills/review/scripts/review/abstractions/FolderListing.mjs";
import { CheckState } from "../../../../plugins/laminar/skills/review/scripts/checks/check-result/CheckState.mjs";
import { AbstractionPaths } from "../../../../plugins/laminar/skills/review/scripts/report/AbstractionPaths.mjs";

const USAGE = [
  "usage: write-engine-review.mjs --run <run folder of a review by failure> [--out <file>]",
  "writes the findings and the questions of results.json as a review.md that grade.mjs reads, by default into the run folder",
].join("\n");

export const REVIEW_FILE = "review.md";

const KIND_BY_SCALE_MAP = Object.freeze({
  [Scale.MODULE]: "Module",
  [Scale.CLASS]: "Class",
  [Scale.METHOD]: "Method",
  [Scale.VARIABLE]: "Variable",
});

const SUB_POINT_INDENT = "   ";

const EXIT_CODE_OF_A_USAGE_ERROR = 2;

const hasAKind = ({ scale }) => KIND_BY_SCALE_MAP[scale] !== undefined;

function findNamedAbstraction(abstractionId, abstractionPaths) {
  const chain = abstractionPaths.listAbstractionsOfThePath(abstractionId);
  const position = chain.findLastIndex(hasAKind);
  if (position === -1) return undefined;

  const abstraction = chain[position];
  const isAModule = abstraction.scale === Scale.MODULE;
  const holders = isAModule ? [] : chain.slice(0, position).filter(holder => hasAKind(holder) && holder.scale !== Scale.MODULE);
  return { kind: KIND_BY_SCALE_MAP[abstraction.scale], name: abstraction.name, enclosing: holders.map(({ name }) => name).join("#") };
}

const formatReference = ({ name, enclosing }) => (enclosing === "" ? name : `${enclosing}#${name}`);

const formatHead = ({ kind, name, enclosing }) => `${kind} \`${name}\`${enclosing === "" ? "" : ` in \`${enclosing}\``}`;

function listOtherReferences(entry, named, abstractionPaths) {
  const references = entry.joinedRecordIds
    .map(abstractionId => findNamedAbstraction(abstractionId, abstractionPaths))
    .filter(other => other !== undefined)
    .map(formatReference);
  return [...new Set(references)].filter(reference => reference !== formatReference(named));
}

const listPlacesInTheRepository = ({ citations }) => [...new Set(citations
  .map(({ place }) => place)
  .filter(({ source }) => source !== FOLDER_LISTING_FILE)
  .map(({ source, fromLine }) => `\`${source}:${fromLine}\``))];

function formatItem({ entry, named }, order, abstractionPaths) {
  const otherReferences = listOtherReferences(entry, named, abstractionPaths);
  const places = listPlacesInTheRepository(entry);
  const points = [
    entry.failure,
    `Why: ${entry.claim.replace(/\s+/g, " ").trim()}`,
    ...(places.length === 0 ? [] : [`Place: ${places.join("; ")}`]),
    ...(otherReferences.length === 0 ? [] : [`Also in ${otherReferences.map(reference => `\`${reference}\``).join("; ")}`]),
  ];
  return [`${order + 1}. ${formatHead(named)}`, ...points.map(point => `${SUB_POINT_INDENT}- ${point}`)].join("\n");
}

function formatSection(title, entries, abstractionPaths) {
  const items = entries
    .map(entry => ({ entry, named: findNamedAbstraction(entry.reportedAt.recordId, abstractionPaths) }))
    .filter(({ named }) => named !== undefined)
    .map((item, order) => formatItem(item, order, abstractionPaths));
  return [`## ${title}`, ...items].join("\n\n");
}

function formatEntriesWithNoKind(entries, abstractionPaths) {
  const lines = entries
    .filter(entry => findNamedAbstraction(entry.reportedAt.recordId, abstractionPaths) === undefined)
    .map(({ failure, reportedAt }) => `- ${failure}: \`${reportedAt.recordId}\``);
  return lines.length === 0 ? [] : [["## Left out of the form", ...lines].join("\n")];
}

export function formatTheReview(resultsFile, abstractionsFile) {
  const abstractionPaths = new AbstractionPaths(abstractionsFile);
  const findings = resultsFile.standingFindings.filter(({ state }) => state === CheckState.FAIL);
  const considerations = resultsFile.standingFindings.filter(({ state }) => state === CheckState.TO_CONSIDER);
  return `${[
    formatSection("Findings", findings, abstractionPaths),
    formatSection("To consider", considerations, abstractionPaths),
    ...formatEntriesWithNoKind([...findings, ...considerations], abstractionPaths),
  ].join("\n\n")}\n`;
}

export function writeTheReview(runFolder, reviewFile = path.join(runFolder, REVIEW_FILE)) {
  const review = formatTheReview(readTheResultsFile(runFolder), readAbstractionsFile(path.join(runFolder, ABSTRACTIONS_FILE)));
  fs.writeFileSync(reviewFile, review);
  return reviewFile;
}

function writeTheGivenReview(argv) {
  let values;
  try {
    values = parseArgs({ args: argv, options: { run: { type: "string" }, out: { type: "string" }, help: { type: "boolean" } } }).values;
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }
  if (values.help) {
    console.log(USAGE);
    return 0;
  }
  if (values.run === undefined) {
    console.error(USAGE);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }

  try {
    console.log(writeTheReview(path.resolve(values.run), values.out === undefined ? undefined : path.resolve(values.out)));
    return 0;
  } catch (error) {
    if (!(error instanceof DocumentGradeStop)) throw error;
    console.error(error.message);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = writeTheGivenReview(process.argv.slice(2));
