import fs from "node:fs";
import path from "node:path";
import { listFiles } from "../../stored-runs/RunComparison.mjs";
import { PresentReview } from "../../pass-sample/PresentReview.mjs";
import { createWriterOfThePresentIds, removeTheSourcePrefix } from "../FormerIds.mjs";
import { comparePairOfRuns, PairOfRuns, plantAFaultInThePair } from "../PairOfRuns.mjs";
import { writeExtractedFiles } from "../RunStart.mjs";
import { createAnswerFinder } from "../StoredAnswers.mjs";

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

const START_FOLDER = "start";

const SOURCE_FOLDER = "source";

const STORED_RUN_NAME = /^run-\d+$/;

const listCodeRuns = ({ runsByFailureOnCode }) => readJson(path.join(runsByFailureOnCode, "origins.json"))
  .map(({ name, origin }) => ({ name: `by-failure-on-code/${name}`, storedRun: path.join(runsByFailureOnCode, name, "run"), codeRunFolder: path.join(origin, "..", "code") }))
  .filter(({ codeRunFolder }) => fs.existsSync(path.join(codeRunFolder, "code-graph.json")));

const listDocumentRuns = ({ runsByFailureOnDocuments }) => fs.readdirSync(runsByFailureOnDocuments).filter(name => STORED_RUN_NAME.test(name)).sort()
  .map(name => ({ name: `by-failure-on-documents/${name}`, storedRun: path.join(runsByFailureOnDocuments, name, "run") }));

const listChosenChecks = ({ filter: { checkIds } }) => (checkIds.length === 0 ? [] : ["--checks", checkIds.join(",")]);

async function extractTheDocument({ former, review, workFolder }, storedRun) {
  const sourceFolder = path.join(workFolder, SOURCE_FOLDER);
  fs.cpSync(path.join(storedRun, "..", SOURCE_FOLDER), sourceFolder, { recursive: true });
  const document = path.join(sourceFolder, listFiles(sourceFolder)[0]);
  const findAnswer = createAnswerFinder(path.join(storedRun, "extraction", "answers"));
  await former.askEachTextStage(await former.run(["outline", "--run", former.runFolder, "--source", document]), ["abstractions"], findAnswer);
  await review.askEachTextStage(await review.run(["extract", "--by-failure", "--run", review.runFolder, "--document", document]), ["extract", "--by-failure"], findAnswer);
}

async function extractTheCode({ former, review, workFolder }, codeRunFolder, present) {
  const convertedFolder = path.join(workFolder, "code");
  fs.cpSync(codeRunFolder, convertedFolder, { recursive: true });
  await new PresentReview(present).convertTheStoredFile(convertedFolder);
  await former.run(["abstractions", "--run", former.runFolder, "--from-code-run", convertedFolder]);
  writeExtractedFiles(codeRunFolder, review.runFolder, facts => ({ ...facts, isAskedByFailure: true }));
}

function chooseWorkingFolder(storedRun, workFolder) {
  const startFolder = path.join(workFolder, START_FOLDER);
  const storedStart = path.join(storedRun, "..", START_FOLDER);
  fs.mkdirSync(startFolder, { recursive: true });
  if (fs.existsSync(storedStart)) fs.cpSync(storedStart, startFolder, { recursive: true });
  return startFolder;
}

const RUNS_BY_FAILURE = {
  name: "runs-by-failure",
  folderNames: ["present", "runsByFailureOnCode", "runsByFailureOnDocuments"],
  listRuns: ({ folders }) => [...listCodeRuns(folders), ...listDocumentRuns(folders)],

  async replay({ name, storedRun, codeRunFolder }, context) {
    const workFolder = path.join(context.out, "runs", name);
    fs.mkdirSync(workFolder, { recursive: true });
    const pair = await PairOfRuns.create(context, { workFolder, workingFolder: chooseWorkingFolder(storedRun, workFolder) });
    if (codeRunFolder === undefined) await extractTheDocument(pair, storedRun);
    else await extractTheCode(pair, codeRunFolder, context.folders.present);

    await pair.finishEachRun({ optionsOfThePlan: listChosenChecks(readJson(path.join(storedRun, "plan.json"))) }, createAnswerFinder(path.join(storedRun, "answers")));
    if (codeRunFolder === undefined) return pair.readEvidence();
    return pair.readEvidence({ changeTheTextOfTheFormer: createWriterOfThePresentIds(pair.former.runFolder, pair.review.runFolder), changeTheText: removeTheSourcePrefix });
  },
};

export const BY_FAILURE = {
  name: "by-failure",
  title: "the small questions, asked by review --by-failure",
  source: RUNS_BY_FAILURE,
  listComparisons: comparePairOfRuns,
  plantAFault: plantAFaultInThePair,
};
