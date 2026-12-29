import fs from "node:fs";
import path from "node:path";
import { FILES_OF_AN_EARLIER_REVIEW } from "../FirstCommands.mjs";
import { UsageStop } from "../UsageStop.mjs";
import { CHANGE_MODES, ChangeReader, CODE_GRAPH_FILE, ExtractOutput, ExtractStep, findHeadOfRevisions, readTopFolderOf, ReviewWorktree, sweepUnusedReviewWorktreesBeside, WholeFiles, WorktreeStop } from "../../code/index.mjs";
import { DOCUMENTS_FILE } from "../../document/DocumentFiles.mjs";
import { createAbstractionsOfTheDocuments, writeDocumentsFile } from "../../document/DocumentOutput.mjs";
import { DocumentForm, DocumentSourceStop, readDocumentSource } from "../../document/DocumentSource.mjs";
import { formatTheReadEnrichmentsFile } from "../../enrichments/declarations/SourceEnrichments.mjs";
import { convertToRepositoryPath, resolveAbsolutePath } from "../../files/paths.mjs";
import { RunFileStop } from "../../files/runFile.mjs";
import { RUN_FACTS_FILE, writeRunFacts } from "../../run-files/RunFactsFile.mjs";
import { chooseRunFolderOfTheFirstCommand, stopOnARunFolderThatIsAFile } from "../RunFolders.mjs";
import { DocumentSectionAbstractions } from "../../review/prepare/abstractions/document/DocumentSectionAbstractions.mjs";
import { CopiesOfTheSources } from "../../review/prepare/CopiesOfTheSources.mjs";
import { createFactsOfTheExtract } from "../../review/prepare/FactsOfTheRun.mjs";

const TEXT_WITH_NO_NAME_WARNING = "the text has no name, so the review did not ask what a name promises; give its name to ask that too";

// The files of another review in the folder, such as its report, would stand beside those of the new one.
const FILES_OF_AN_EARLIER_RUN = Object.freeze([CODE_GRAPH_FILE, DOCUMENTS_FILE, RUN_FACTS_FILE, ...FILES_OF_AN_EARLIER_REVIEW]);

function removeTheFilesOfAnEarlierExtract(runFolder) {
  FILES_OF_AN_EARLIER_RUN.forEach(file => fs.rmSync(path.join(runFolder, file), { force: true }));
  new CopiesOfTheSources(runFolder).removeTheEarlierCopies();
}

const readsTheRevisions = ({ revisions, diff, uncommitted }) => revisions !== undefined && diff === undefined && uncommitted === undefined;

function stopOnWholeFilesThatCannotBeJudged(options) {
  const { wholeFiles, files = [] } = options;
  if (wholeFiles === undefined) return;
  if (!readsTheRevisions(options)) throw new UsageStop("--whole-files needs --range");
  const outside = WholeFiles.listPathsOutsideTheFiles(wholeFiles, files);
  if (outside.length) throw new UsageStop(`--whole-files names ${outside.join(", ")}, which lies inside no path of --files`);
}

function prepareTheWorktree(repository, head) {
  try {
    const worktree = new ReviewWorktree(repository, head);
    sweepUnusedReviewWorktreesBeside(worktree);
    return worktree.prepareAtTheHead();
  } catch (error) {
    if (!(error instanceof WorktreeStop)) throw error;
    throw new RunFileStop(error.message);
  }
}

function readChangeOfRevisions(repository, { revisions, kindBase, files = [], exclude = [] }) {
  const head = findHeadOfRevisions(revisions);
  const headTree = head ? prepareTheWorktree(repository, head) : null;
  const readRevisions = given => ChangeReader.createFromRevisions(repository, given, files, exclude, headTree);
  const kindChange = kindBase === undefined ? null : readRevisions(head ? `${kindBase}..${head}` : kindBase);
  return { change: readRevisions(revisions), kindChange };
}

function readChangeOfUncommittedFiles(repository, { uncommitted, exclude = [] }) {
  const top = readTopFolderOf(repository);
  if (!top) throw new UsageStop("--uncommitted needs --repo inside a git working tree");
  const namedFiles = uncommitted.map(given => convertToRepositoryPath(path.relative(top, path.resolve(repository, given))));
  return ChangeReader.createFromUncommittedFiles(top, namedFiles, exclude);
}

function readChangeOfThePatch(patchFile, repository, exclude) {
  if (!fs.existsSync(patchFile) || !fs.statSync(patchFile).isFile()) throw new RunFileStop(`no patch stands at ${patchFile}`);
  return ChangeReader.createFromPatch(patchFile, repository, exclude);
}

function readChangeOfOneSide(repository, options, workingFolder) {
  const { kindBase, uncommitted, diff, files, exclude = [] } = options;
  if (kindBase !== undefined) throw new UsageStop("--kind-base needs --range");
  if (uncommitted !== undefined) return readChangeOfUncommittedFiles(repository, options);
  if (diff !== undefined) return readChangeOfThePatch(path.resolve(workingFolder, diff), repository, exclude);
  return ChangeReader.createFromNamedFiles(repository, files, exclude);
}

function readChange(options, workingFolder) {
  const repository = options.repository === undefined ? null : resolveAbsolutePath(path.resolve(workingFolder, options.repository));
  if (repository === null && options.diff === undefined) throw new UsageStop("extract needs --repo <path>, or --diff <patch>");
  if (readsTheRevisions(options)) return readChangeOfRevisions(repository, options);
  return { change: readChangeOfOneSide(repository, options, workingFolder), kindChange: null };
}

const formatCountsByScale = byScale => Object.entries(byScale).map(([scale, count]) => `${scale} ${count}`).join(", ");

function formatTheIndexUse(indexUse) {
  if (!indexUse) return [];
  const families = `${indexUse.read.length} language famil${indexUse.read.length === 1 ? "y" : "ies"}`;
  return [`extract: search index read from the cache for ${families} and built for ${indexUse.built.length}, cache folder ${indexUse.folder}`];
}

function createSummaryOfTheCode(runFolder, { mode, modeReason, counts }, step) {
  const withNoDriver = step.listFilesWithNoLanguageDriver();
  return [
    `run folder: ${resolveAbsolutePath(runFolder)}`,
    `extract: mode ${mode} because ${modeReason}, ${counts.files} file(s), ${counts.hunks} hunk(s), ${counts.abstractions} abstraction(s) (${formatCountsByScale(counts.byScale)}), ${counts.trivialHunks} trivial hunk(s), ${counts.droppedAsTrivial} dropped as trivial, ${counts.noLanguageDriver} file(s) with no language driver, ${counts.buildFiles} build file(s) left out, written to ${CODE_GRAPH_FILE}`,
    ...(withNoDriver.length ? [`extract: no language driver reads ${withNoDriver.join(", ")}`] : []),
    ...formatTheIndexUse(step.cachedSourceIndex.readIndexUse()),
  ];
}

// A run of the judges keeps the folder that the user names, also with files in it. A run by failure starts in a folder of its own, as its first command always did.
function chooseRunFolder({ run, isAskedByFailure }, reviewedFolder, workingFolder) {
  if (isAskedByFailure) return chooseRunFolderOfTheFirstCommand(run === undefined ? undefined : path.resolve(workingFolder, run), { sourceFolder: reviewedFolder ?? workingFolder, reviewedFolder });
  const runFolder = path.resolve(workingFolder, run);
  stopOnARunFolderThatIsAFile(runFolder);
  fs.mkdirSync(runFolder, { recursive: true });
  return runFolder;
}

// Reads a change, named files or a patch of code and writes code-graph.json and the facts of the extract into the run folder. With isAskedByFailure it writes this choice into the facts.
// options: run, repository, revisions, files, uncommitted, diff, kindBase, wholeFiles, exclude, isAskedByFailure. It gives { lines, result }, as each command does.
export function extractTheCode(options, workingFolder) {
  stopOnWholeFilesThatCannotBeJudged(options);
  const runFolder = chooseRunFolder(options, options.repository === undefined ? undefined : path.resolve(workingFolder, options.repository), workingFolder);
  const { change, kindChange } = readChange(options, workingFolder);
  const step = new ExtractStep(change, { kindBase: options.kindBase ?? null, kindChange, wholeFilePaths: options.wholeFiles ?? [] });
  const output = new ExtractOutput(step, step.run());
  removeTheFilesOfAnEarlierExtract(runFolder);
  const summary = output.writeAndSummarize(runFolder);
  writeRunFacts(runFolder, createFactsOfTheExtract({ ...change.toJSON(), target: change.target, ...output.getOrBuildReviewedChange().toJSON().extractedReview, mode: summary.mode, modeReason: summary.modeReason }, options));
  return { lines: createSummaryOfTheCode(runFolder, summary, step), result: { step: "extract", runFolder: resolveAbsolutePath(runFolder), mode: summary.mode, counts: summary.counts } };
}

function readSourceOrStop(options, runFolder, readStandardInput) {
  try {
    return readDocumentSource(options, runFolder, readStandardInput);
  } catch (error) {
    if (!(error instanceof DocumentSourceStop)) throw error;
    throw new RunFileStop(error.message);
  }
}

function createSummaryOfTheDocuments(runFolder, documentSource, counts) {
  const { form, enrichments, abstractionsPath, leftOut, nameOfTheText } = documentSource;
  return [
    `run folder: ${resolveAbsolutePath(runFolder)}`,
    `extract: mode ${CHANGE_MODES.DOCUMENT}, ${counts.documents.length} document(s), ${counts.sections} section(s), ${counts.leftOut} file(s) left out, written to ${DOCUMENTS_FILE}`,
    ...(form === DocumentForm.ABSTRACTIONS ? [`extract: ${formatTheReadEnrichmentsFile(enrichments, abstractionsPath)}`] : []),
    ...counts.documents.map(document => `extract: ${document.path}, ${document.sections} section(s)`),
    ...leftOut.map(({ path: leftOutPath, reason }) => `extract: left out ${leftOutPath}, ${reason}`),
    ...(form === DocumentForm.TEXT && !nameOfTheText ? [`extract: ${TEXT_WITH_NO_NAME_WARNING}`] : []),
  ];
}

function createFactsOfTheDocuments(documentSource) {
  const { abstractionsFile, enrichments } = createAbstractionsOfTheDocuments(documentSource);
  const linesByPathMap = new Map(documentSource.documents.map(document => [document.path, document.lines]));
  return createFactsOfTheExtract(new DocumentSectionAbstractions(abstractionsFile, enrichments, documentSource, documentPath => linesByPathMap.get(documentPath)).buildReviewAbstractions());
}

// Reads the documents of a source and writes documents.json and the facts of the extract. options: run, document, documents, text, title, abstractions, exclude.
export function extractTheDocuments(options, workingFolder, readStandardInput) {
  const runFolder = chooseRunFolder(options, undefined, workingFolder);
  const documentSource = readSourceOrStop(options, runFolder, readStandardInput);
  removeTheFilesOfAnEarlierExtract(runFolder);
  const counts = writeDocumentsFile(runFolder, documentSource);
  writeRunFacts(runFolder, createFactsOfTheDocuments(documentSource));
  return {
    lines: createSummaryOfTheDocuments(runFolder, documentSource, counts),
    result: { step: "extract", runFolder: resolveAbsolutePath(runFolder), mode: CHANGE_MODES.DOCUMENT, counts: { files: counts.documents.length, sections: counts.sections, leftOut: counts.leftOut } },
  };
}
