#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ChangeReader, readTopFolderOf, CODE_GRAPH_FILE, ReviewWorktree, sweepUnusedReviewWorktreesBeside, WorktreeStop, findHeadOfRevisions, ExtractOutput, ExtractStep, listWhatTheShapeShows, readShapeModel, ShapeModelStop, WholeFiles } from "./code/index.mjs";
import { PrepareStep, REVIEW_ABSTRACTIONS_FILE } from "./review/prepare/PrepareStep.mjs";
import { CodeGraphWalks } from "./review/prepare/abstractions/CodeGraphWalks.mjs";
import { ShapeAbstractions } from "./review/prepare/abstractions/shape/ShapeAbstractions.mjs";
import { FilterStop, ReviewFilter } from "./review/prepare/selection/ReviewFilter.mjs";
import { MergeStep } from "./review/merge/MergeStep.mjs";
import { ReturnsOfAnotherPrepareStop } from "./review/merge/returns/ReturnsOfAnotherPrepare.mjs";
import { formatSweepWords } from "./review/merge/draft/Sweep.mjs";
import { RenderStep } from "./review/render/RenderStep.mjs";
import { formatConstantsNotRead, formatConstantsWithNoValue, formatLeftOutByThePaths, formatTestBodiesLeftOut } from "./review/render/sections/ScopeLine.mjs";
import { convertToRepositoryPath, isSamePath, resolveAbsolutePath } from "./files/paths.mjs";
import { readJsonFile, writeJsonFile } from "./files/jsonFile.mjs";
import { writeWorkflowReturnFile } from "./files/workflowReturnFile.mjs";
import { RunFileStop } from "./files/runFile.mjs";

const SUBCOMMANDS = ["extract", "prepare", "merge", "render"];

const USAGE = "usage: runReview.mjs <extract|prepare|merge|render> --run <folder> [--repo <path> --range <a>..<b> | --repo <path> --files <list> | --repo <path> --uncommitted <file,...> | --diff <patch>] [prepare --repo <path> --shape <shape model>] [--kind-base <revision>] [--whole-files <path ...>] [--exclude <list>] [--judges <type,...>] [--paths <prefix,...>] [--scales <scale,...>] [--findings <file>[,<file>...]] [--verdicts <file>[,<file>...]] [render --decided-review <file> [--repo <path> --range <a>..<b>]]";

const PREPARE_RETURN_FILE = "prepare-return.json";

const MERGE_RETURN_FILE = "merge-return.json";

const PREPARE_RETURN_WORKFLOW_FILE = "prepare-return.workflow.js";

const MERGE_RETURN_WORKFLOW_FILE = "merge-return.workflow.js";

// The copy of the shape model a shape run judged, so the design check can pair the names of 2 shape runs, methods with no body included.
const SHAPE_MODEL_FILE = "shape-model.json";

const PREPARE_RETURN_META = { name: "prepare-return", description: "The prepare return of 1 run" };

const MERGE_RETURN_META = { name: "merge-return", description: "The merge return of 1 run" };

const splitList = given => String(given || "").split(",").map(piece => piece.trim()).filter(Boolean);

function parseArguments(argv) {
  const parsed = { files: [], wholeFiles: [], uncommitted: [], exclude: [], judges: [], paths: [], scales: [], findings: [], verdicts: [] };
  for (let index = 0; index < argv.length; index++) {
    const name = argv[index];
    if (name === "--run") parsed.run = argv[++index];
    else if (name === "--repo") parsed.repo = argv[++index];
    else if (name === "--range") parsed.revisions = argv[++index];
    else if (name === "--kind-base") parsed.kindBase = argv[++index];
    else if (name === "--diff") parsed.diff = argv[++index];
    else if (name === "--uncommitted") parsed.uncommitted = splitList(argv[++index]);
    else if (name === "--shape") parsed.shape = argv[++index];
    else if (name === "--findings") parsed.findings.push(...splitList(argv[++index]));
    else if (name === "--verdicts") parsed.verdicts.push(...splitList(argv[++index]));
    else if (name === "--decided-review") parsed.decidedReview = argv[++index];
    else if (name === "--exclude") parsed.exclude = splitList(argv[++index]);
    else if (name === "--judges") parsed.judges = splitList(argv[++index]);
    else if (name === "--paths") parsed.paths = splitList(argv[++index]);
    else if (name === "--scales") parsed.scales = splitList(argv[++index]);
    else if (name === "--files") { while (index + 1 < argv.length && !argv[index + 1].startsWith("--")) parsed.files.push(argv[++index]); }
    else if (name === "--whole-files") { while (index + 1 < argv.length && !argv[index + 1].startsWith("--")) parsed.wholeFiles.push(...splitList(argv[++index])); }
    else { console.error(`unknown argument ${name}`); process.exit(2); }
  }
  return parsed;
}

const printResult = result => console.log(`RESULT ${JSON.stringify(result)}`);

function runOrStopOnAWorktreeStop(run) {
  try {
    return run();
  } catch (error) {
    if (!(error instanceof WorktreeStop)) throw error;
    console.error(`extract: ${error.message}`);
    return process.exit(2);
  }
}

const buildTheKindRevisions = (kindBase, revisions) => {
  const head = findHeadOfRevisions(revisions);
  return head ? `${kindBase}..${head}` : kindBase;
};

function readChangeOfRevisions(repository, parsed) {
  const head = findHeadOfRevisions(parsed.revisions);
  const headTree = head ? runOrStopOnAWorktreeStop(() => {
    const worktree = new ReviewWorktree(repository, head);
    sweepUnusedReviewWorktreesBeside(worktree);
    return worktree.prepareAtTheHead();
  }) : null;
  const change = ChangeReader.createFromRevisions(repository, parsed.revisions, parsed.files, parsed.exclude, headTree);
  const kindChange = parsed.kindBase ? ChangeReader.createFromRevisions(repository, buildTheKindRevisions(parsed.kindBase, parsed.revisions), parsed.files, parsed.exclude, headTree) : null;
  return { change, kindChange };
}

function readChangeOfUncommittedFiles(repository, parsed) {
  const top = readTopFolderOf(repository);
  if (!top) { console.error("extract: --uncommitted needs --repo inside a git working tree"); process.exit(2); }
  const namedFiles = parsed.uncommitted.map(given => convertToRepositoryPath(path.relative(top, path.resolve(repository, given))));
  return ChangeReader.createFromUncommittedFiles(top, namedFiles, parsed.exclude);
}

function readChangeOfOneSide(parsed, repository) {
  if (parsed.kindBase) { console.error("extract: --kind-base needs --range"); process.exit(2); }
  if (parsed.uncommitted.length) return readChangeOfUncommittedFiles(repository, parsed);
  if (parsed.diff) return ChangeReader.createFromPatch(parsed.diff, repository, parsed.exclude);
  if (parsed.files.length) return ChangeReader.createFromNamedFiles(repository, parsed.files, parsed.exclude);
  console.error(USAGE);
  return process.exit(2);
}

function readChange(parsed) {
  const repository = parsed.repo ? resolveAbsolutePath(parsed.repo) : null;
  if (!repository && !parsed.diff) { console.error(USAGE); process.exit(2); }
  if (readsTheRevisions(parsed)) return readChangeOfRevisions(repository, parsed);
  return { change: readChangeOfOneSide(parsed, repository), kindChange: null };
}

function printTheExtractSummary(runFolder, written, indexUse, filesWithNoLanguageDriver) {
  console.log(`run folder: ${resolveAbsolutePath(runFolder)}`);
  const byScale = Object.entries(written.counts.byScale).map(([scale, count]) => `${scale} ${count}`).join(", ");
  console.log(`extract: mode ${written.mode} because ${written.modeReason}, ${written.counts.files} file(s), ${written.counts.hunks} hunk(s), ${written.counts.abstractions} abstraction(s) (${byScale}), ${written.counts.trivialHunks} trivial hunk(s), ${written.counts.droppedAsTrivial} file(s) dropped as trivial, ${written.counts.noLanguageDriver} file(s) with no language driver, ${written.counts.buildFiles} build file(s) left out, written to ${CODE_GRAPH_FILE}`);
  if (filesWithNoLanguageDriver.length) console.log(`extract: no language driver reads ${filesWithNoLanguageDriver.join(", ")}`);
  if (indexUse) console.log(`extract: search index read from the cache for ${indexUse.read.length} language famil${indexUse.read.length === 1 ? "y" : "ies"} and built for ${indexUse.built.length}, cache folder ${indexUse.folder}`);
}

const readsTheRevisions = parsed => Boolean(parsed.revisions) && !parsed.diff && !parsed.uncommitted.length;

function stopOnWholeFilesThatCannotBeJudged(parsed) {
  if (!parsed.wholeFiles.length) return;
  if (!readsTheRevisions(parsed)) { console.error("extract: --whole-files needs --range"); process.exit(2); }
  const outside = WholeFiles.listPathsOutsideTheFiles(parsed.wholeFiles, parsed.files);
  if (outside.length) { console.error(`extract: --whole-files names ${outside.join(", ")}, which lies inside no path of --files`); process.exit(2); }
}

function extract(parsed) {
  stopOnWholeFilesThatCannotBeJudged(parsed);
  const { change, kindChange } = readChange(parsed);
  const step = new ExtractStep(change, { kindBase: parsed.kindBase || null, kindChange, wholeFilePaths: parsed.wholeFiles });
  const tree = step.run();
  const written = new ExtractOutput(step, tree).writeAndSummarize(parsed.run);
  printTheExtractSummary(parsed.run, written, step.cachedSourceIndex.readIndexUse(), step.listFilesWithNoLanguageDriver());
  printResult({ step: "extract", runFolder: resolveAbsolutePath(parsed.run), mode: written.mode, counts: written.counts });
}

function filterOrStop(parsed, createFilter = given => new ReviewFilter(given)) {
  try {
    return createFilter({ judges: parsed.judges, paths: parsed.paths, scales: parsed.scales });
  } catch (error) {
    if (!(error instanceof FilterStop)) throw error;
    console.error(`prepare: ${error.message}`);
    return process.exit(2);
  }
}

function printThePrepareSummary(runFolder, written) {
  console.log(`run folder: ${resolveAbsolutePath(runFolder)}`);
  const byTrack = Object.entries(written.counts.byTrack).map(([track, count]) => `${track} ${count}`).join(", ");
  console.log(`prepare: ${written.counts.codeUnderReview} abstraction(s) under review (${byTrack}), ${written.counts.checks} check(s), ${written.counts.screenBatches} screen batch(es), ${written.counts.endCalls} end call(s), ${written.counts.ioRuleScreenCalls} I/O rule screen call(s), ${written.counts.ioEndMethods} I/O end method(s), ${written.counts.codeUnderReview} file(s) written to code-under-review/, written to ${REVIEW_ABSTRACTIONS_FILE}, prepare.json, ${PREPARE_RETURN_FILE} and ${PREPARE_RETURN_WORKFLOW_FILE}`);
  console.log(`prepare: ${written.costPlan}, written to cost-plan.json`);
  if (written.leftOutByThePaths) console.log(`prepare: ${formatLeftOutByThePaths(written.leftOutByThePaths)}`);
  if (written.testBodiesLeftOut) console.log(`prepare: ${formatTestBodiesLeftOut(written.testBodiesLeftOut)}`);
  if (written.constantsWithNoValue) console.log(`prepare: ${formatConstantsWithNoValue(written.constantsWithNoValue)}`);
  if (written.constantsNotRead) console.log(`prepare: ${formatConstantsNotRead(written.constantsNotRead)}`);
  for (const note of written.notAnswered) {
    console.log(`prepare: ${note.reason}`);
    for (const type of note.classes) console.log(`prepare: - ${type.name}, ${type.path}`);
  }
}

const prepareReturnOf = (runFolder, written) => ({
  step: "prepare",
  runFolder: resolveAbsolutePath(runFolder),
  mode: written.mode,
  counts: written.counts,
  costPlan: written.costPlan,
  prepareFingerprint: written.prepareFingerprint,
  notAnswered: written.notAnswered,
  screenBatches: written.screenBatches,
  fileForm: written.fileForm,
  codeUnderReview: written.codeUnderReview,
  gate: written.gate,
  checkNames: written.checkNames,
  ioRuleScreenCall: written.ioRuleScreenCall,
  ioCachedRules: written.ioCachedRules,
  ioGroups: written.ioGroups,
  ioPaths: written.ioPaths,
  waves: written.waves,
  ...(written.leftOutByThePaths ? { leftOutByThePaths: written.leftOutByThePaths } : {}),
  ...(written.testBodiesLeftOut ? { testBodiesLeftOut: written.testBodiesLeftOut } : {}),
  ...(written.constantsWithNoValue ? { constantsWithNoValue: written.constantsWithNoValue } : {}),
  ...(written.constantsNotRead ? { constantsNotRead: written.constantsNotRead } : {}),
});

function readShapeModelOrStop(shapeModelPath) {
  try {
    return readShapeModel(readJsonFile(shapeModelPath));
  } catch (error) {
    if (!(error instanceof ShapeModelStop) && !(error instanceof SyntaxError)) throw error;
    console.error(`prepare: ${error.message}`);
    return process.exit(2);
  }
}

function prepareTheShapeRun(parsed) {
  if (!parsed.repo) { console.error(USAGE); process.exit(2); }
  const shapeModel = readShapeModelOrStop(parsed.shape);
  const filter = filterOrStop(parsed, given => ReviewFilter.createForAShapeRun(given, listWhatTheShapeShows(shapeModel)));
  const reviewAbstractions = new ShapeAbstractions(shapeModel, resolveAbsolutePath(parsed.repo), resolveAbsolutePath(parsed.shape)).buildReviewAbstractions();
  fs.copyFileSync(parsed.shape, path.join(parsed.run, SHAPE_MODEL_FILE));
  return { filter, reviewAbstractions };
}

function prepareTheWalkedRun(parsed) {
  const filter = filterOrStop(parsed);
  const walked = new CodeGraphWalks(readJsonFile(path.join(parsed.run, CODE_GRAPH_FILE))).walkEveryAbstraction();
  return { filter, reviewAbstractions: walked.buildReviewAbstractions() };
}

function prepare(parsed) {
  const { filter, reviewAbstractions } = parsed.shape ? prepareTheShapeRun(parsed) : prepareTheWalkedRun(parsed);
  writeJsonFile(path.join(parsed.run, REVIEW_ABSTRACTIONS_FILE), reviewAbstractions);
  const step = new PrepareStep(reviewAbstractions, { filter }).run();
  const costPlanLine = step.writeTo(parsed.run);
  const written = step.buildPreparedReturn(costPlanLine);
  printThePrepareSummary(parsed.run, written);
  const returned = prepareReturnOf(parsed.run, written);
  writeJsonFile(path.join(parsed.run, PREPARE_RETURN_FILE), returned);
  writeWorkflowReturnFile(path.join(parsed.run, PREPARE_RETURN_WORKFLOW_FILE), PREPARE_RETURN_META, returned);
  printResult(returned);
}

const formatDroppedWithNoCodeUnderReviewWords = counts => (counts.droppedWithNoCodeUnderReview
  ? `, ${counts.droppedWithNoCodeUnderReview} dropped as their code under review is not in prepare.json`
  : "");

const formatReturnsFilesTakenUncheckedWords = counts => (counts.returnsFilesTakenUnchecked
  ? `, ${counts.returnsFilesTakenUnchecked} judge returns file(s) with no prepare fingerprint taken unchecked`
  : "");

function runTheMergeOrStopOnTheReturnsOfAnotherPrepare(parsed) {
  try {
    return new MergeStep(parsed.run, parsed.findings).run();
  } catch (error) {
    if (!(error instanceof ReturnsOfAnotherPrepareStop)) throw error;
    console.error(`merge: ${error.message}`);
    return process.exit(2);
  }
}

function merge(parsed) {
  if (!parsed.findings.length) { console.error(USAGE); process.exit(2); }
  const written = runTheMergeOrStopOnTheReturnsOfAnotherPrepare(parsed).writeTo();
  console.log(`merge: ${written.counts.possibleFindings} possible finding(s), ${written.counts.dropped} dropped by the line check${formatDroppedWithNoCodeUnderReviewWords(written.counts)}, ${written.counts.refiled} re-filed under the check their decision names, ${written.counts.filedUnderAnotherCheck} dropped as filed under a check their call did not answer, ${written.counts.linesNotInTheCode} named line(s) not in the code, ${written.counts.items} item(s) in the draft, ${formatSweepWords(written.sweep)}${formatReturnsFilesTakenUncheckedWords(written.counts)}, written to merge.json and draft.md`);
  console.log(`merge: ${written.counts.refuterCalls} refuter call(s), ${written.counts.excludedFromRefutation} possible finding(s) left out of the refuter, ${written.counts.verifyWaves} verify wave(s), written to refute/, verify/, ${MERGE_RETURN_FILE} and ${MERGE_RETURN_WORKFLOW_FILE}`);
  const returned = { step: "merge", runFolder: resolveAbsolutePath(parsed.run), counts: written.counts, draft: written.draft, draftLines: written.draftLines, verify: written.verify };
  writeJsonFile(path.join(parsed.run, MERGE_RETURN_FILE), returned);
  writeWorkflowReturnFile(path.join(parsed.run, MERGE_RETURN_WORKFLOW_FILE), MERGE_RETURN_META, returned);
  printResult(returned);
}

function render(parsed) {
  if (!parsed.verdicts.length) { console.error(USAGE); process.exit(2); }
  const reviewedRevisions = parsed.decidedReview && parsed.repo && parsed.revisions ? { repository: resolveAbsolutePath(parsed.repo), revisions: parsed.revisions } : null;
  const written = new RenderStep(parsed.run, parsed.verdicts, parsed.decidedReview || "", reviewedRevisions).run().writeTo();
  console.log(written.banner);
  console.log(`render: review.md, review-evidence.md and review.sarif written to ${resolveAbsolutePath(parsed.run)}`);
  printResult({ step: "render", runFolder: resolveAbsolutePath(parsed.run), banner: written.banner, counts: written.counts, review: written.review, reviewEvidence: written.reviewEvidence, reviewSarif: written.reviewSarif });
}

const STEPS = { extract, prepare, merge, render };

function runOrStop(subcommand, parsed) {
  try {
    STEPS[subcommand](parsed);
  } catch (error) {
    if (!(error instanceof RunFileStop)) throw error;
    console.error(`${subcommand}: ${error.message}`);
    process.exit(2);
  }
}

const SHAPE_RUN_FOLDER_PREFIX = "laminar-shape-run-";

const liesInsideTheFolder = (given, folder) => {
  const relative = path.relative(folder, given);
  return isSamePath(given, folder) || (!relative.startsWith("..") && !path.isAbsolute(relative));
};

function chooseRunFolder(subcommand, parsed) {
  const startsAShapeRun = subcommand === "prepare" && Boolean(parsed.shape);
  if (!parsed.run && !startsAShapeRun) { console.error(USAGE); process.exit(2); }
  const runFolder = parsed.run || fs.mkdtempSync(path.join(os.tmpdir(), SHAPE_RUN_FOLDER_PREFIX));
  if (startsAShapeRun && parsed.repo && liesInsideTheFolder(path.resolve(runFolder), path.resolve(parsed.repo))) {
    console.error("prepare: a shape run writes nothing into the repository, so --run must name a folder outside --repo");
    process.exit(2);
  }
  return runFolder;
}

function runReview() {
  const [subcommand, ...rest] = process.argv.slice(2);
  if (!SUBCOMMANDS.includes(subcommand)) { console.error(USAGE); process.exit(2); }
  const parsed = parseArguments(rest);
  parsed.run = chooseRunFolder(subcommand, parsed);
  fs.mkdirSync(parsed.run, { recursive: true });
  runOrStop(subcommand, parsed);
}

runReview();
