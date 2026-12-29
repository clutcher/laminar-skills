import fs from "node:fs";
import path from "node:path";
import { createPlantedAnswer } from "../../pass-sample/PlantedAnswers.mjs";
import { PresentReview } from "../../pass-sample/PresentReview.mjs";
import { readCallsByCaseMap } from "../../pass-sample/StoredCalls.mjs";
import { writeJsonFile } from "../../../../../../plugins/laminar/skills/review/scripts/files/jsonFile.mjs";
import { listFiles, readOriginalRunFolder } from "../../stored-runs/RunComparison.mjs";
import { NamedFileTexts, RUN_FOLDER_WORD } from "../NamedFileTexts.mjs";
import { ReviewReplay } from "../ReviewReplay.mjs";
import { startTheRun } from "../RunStart.mjs";

// A run of the sample is 1 case of the suite, and the merge of today was run again only on the suite, so the files of its second look stand there.
function findSecondLookFolder({ kind, storedFolder, reportFolder }, { reports }) {
  if (kind === RunKind.SUITE) return reportFolder;
  const folderOfTheCase = reports === undefined ? undefined : path.join(reports, path.basename(readOriginalRunFolder(storedFolder)));
  return kind === RunKind.SAMPLE && folderOfTheCase !== undefined && fs.existsSync(folderOfTheCase) ? folderOfTheCase : undefined;
}

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

const NAME_OF_THE_SUITE_FOLDER = "eval-r811/runs/rep-1";

const STORED_CALLS_FOLDER = "_stored-calls";

const SECOND_LOOK_FOLDERS = Object.freeze(["refute", "verify", "questions"]);

// The extract step never writes such a change, so the plan of the move leaves these planted runs out by name.
const ENDINGS_OF_THE_IMPOSSIBLE_RUNS = Object.freeze(["REMOVED", "REFERENCE"]);

const isImpossible = name => ENDINGS_OF_THE_IMPOSSIBLE_RUNS.some(ending => name.endsWith(ending));

const RunKind = Object.freeze({ SUITE: "suite", DOCUMENT: "document", SHAPE: "shape", FIXTURE: "fixture", PLANTED: "planted", SAMPLE: "sample" });

const holdsAPreparedRun = folder => fs.existsSync(path.join(folder, "prepare-return.json"));

const listFolders = folder => fs.readdirSync(folder).filter(name => fs.statSync(path.join(folder, name)).isDirectory()).sort();

function listRunsOfAKind(kind, folder, findStoredFolder = name => path.join(folder, name)) {
  return listFolders(folder).map(name => ({ kind, name: `${kind}/${name}`, storedFolder: findStoredFolder(name) })).filter(({ storedFolder }) => holdsAPreparedRun(storedFolder));
}

export const listPlantedRuns = plantedFolder => listRunsOfAKind(RunKind.PLANTED, plantedFolder, name => path.join(plantedFolder, name, "today")).filter(({ name }) => !isImpossible(name));

export function listRunsOfTheSample(sampleFolder) {
  return listRunsOfAKind(RunKind.SAMPLE, sampleFolder, name => path.join(sampleFolder, name, "today")).map(run => {
    const folder = path.dirname(run.storedFolder);
    return { ...run, callsFile: path.join(folder, "calls.json"), folderWithItsFiles: path.join(folder, "run"), reportFolder: run.storedFolder, decidedRunFolder: path.join(folder, "decided-run") };
  });
}

const ROLE_BY_FOLDER_MAP = new Map([["screen-batches", "screen-presence"], ["io-summary.md", "screen-io"], ["refute", "refuter"], ["verify", "verifier"], ["questions", "answer-finder"]]);

const NAMED_FILE = /\/((code-under-review)\/U\d+-(judge-[a-z-]+)\.md|(screen-batches|refute|verify|questions)\/\d+\.(?:md|json)|(io-summary\.md))/;

function readTheNamedFile(message) {
  const [, file, isOfAJudge, judge, folder, summary] = NAMED_FILE.exec(message.split("\n")[0]);
  return { file, role: isOfAJudge ? judge : ROLE_BY_FOLDER_MAP.get(folder ?? summary) };
}

export class StoredReviewRuns {
  constructor() {
    this.name = "stored-review-runs";
    this.folderNames = ["suite", "transcripts", "reviewedRepositories", "reports", "documents", "shapes", "fixtures", "planted", "present"];
    this.folderNamesOfTheSample = ["sample"];
  }

  listRuns({ folders, isOnTheSample }) {
    if (isOnTheSample) return listRunsOfTheSample(folders.sample);
    return [
      ...listRunsOfAKind(RunKind.SUITE, folders.suite).map(run => ({ ...run, reportFolder: path.join(folders.reports, path.basename(run.storedFolder)) })),
      ...listRunsOfAKind(RunKind.DOCUMENT, folders.documents),
      ...listRunsOfAKind(RunKind.SHAPE, folders.shapes),
      ...listRunsOfAKind(RunKind.FIXTURE, folders.fixtures),
      ...listPlantedRuns(folders.planted),
    ];
  }

  // The transcripts are read 1 time, before the runs start side by side.
  prepare({ folders, out, isOnTheSample }) {
    if (isOnTheSample) return;
    fs.mkdirSync(path.join(out, STORED_CALLS_FOLDER), { recursive: true });
    for (const [caseName, calls] of readCallsByCaseMap(folders.transcripts, NAME_OF_THE_SUITE_FOLDER)) writeJsonFile(path.join(out, STORED_CALLS_FOLDER, `${caseName}.json`), calls);
  }

  async readStoredCalls(run, { folders, out }, runFolder) {
    if (run.callsFile !== undefined) return readJson(run.callsFile);
    if (run.kind === RunKind.SUITE) {
      const callsFile = path.join(out, STORED_CALLS_FOLDER, `${path.basename(run.storedFolder)}.json`);
      return fs.existsSync(callsFile) ? readJson(callsFile) : [];
    }
    const { calls } = await new PresentReview(folders.present, path.join(runFolder, "_cache-of-today")).askTheJudges(run.storedFolder, this.chooseAnswersOfToday(run));
    return calls;
  }

  // How the agents answer the review of today for a run whose stored calls do not stand anywhere.
  chooseAnswersOfToday() {
    return createPlantedAnswer;
  }

  async replay(run, context, { needsAReport }) {
    const runFolder = path.join(context.out, "runs", run.name);
    fs.mkdirSync(runFolder, { recursive: true });
    process.env.XDG_CACHE_HOME = path.join(runFolder, "_cache");

    const secondLookFolder = findSecondLookFolder(run, context.folders);
    const storedFolders = [...new Set([run.reportFolder, run.storedFolder, secondLookFolder].filter(Boolean))];
    const originalFolders = storedFolders.map(readOriginalRunFolder);
    const expectedTexts = new NamedFileTexts(storedFolders, [RUN_FOLDER_WORD, ...originalFolders]);
    const storedCalls = (await this.readStoredCalls(run, context, runFolder)).map(({ message, answer }) => ({ ...readTheNamedFile(message), text: expectedTexts.expand(message.trimEnd()), answer }));
    const answerByTextMap = new Map(storedCalls.map(({ text, answer }) => [text, answer]));

    const replay = await ReviewReplay.create(context.plugin, { runFolder });
    const plan = await startTheRun(replay, run, context);
    // A stored answer can quote a file of its own run, so a call behind it names that file too.
    const sentTexts = new NamedFileTexts([runFolder, ...storedFolders], originalFolders);
    const readText = ({ message }) => sentTexts.expand(message.trimEnd());
    await replay.askEachStage(call => answerByTextMap.get(readText(call)));
    if (needsAReport && run.reportFolder !== undefined) await replay.run(["results", "--run", runFolder, ...this.listOptionsOfTheReport(run)]);

    return {
      run,
      plan,
      runFolder,
      refusedCount: replay.refusedCount,
      storedCalls,
      optionalCalls: this.listFilesWithNoStoredCall(secondLookFolder, storedCalls, expectedTexts),
      sentCalls: [...new Map(replay.sentCalls.map(call => ({ ...call, text: readText(call) })).map(call => [call.text, call])).values()],
      writtenPaths: [...new Set([readOriginalRunFolder(run.storedFolder), run.storedFolder, run.reportFolder, runFolder].filter(Boolean))],
      expectedCost: readJson(path.join(run.storedFolder, "prepare-return.json")).costPlan,
    };
  }

  listOptionsOfTheReport({ decidedRunFolder }) {
    const decidedReview = decidedRunFolder === undefined ? "" : path.join(decidedRunFolder, "decided-review.json");
    return fs.existsSync(decidedReview) ? ["--decided-review", decidedReview] : [];
  }

  // The suite ran before the answer finder came, so the merge of today writes files of a second look that no stored call names.
  listFilesWithNoStoredCall(secondLookFolder, storedCalls, expectedTexts) {
    if (secondLookFolder === undefined) return [];
    const storedFiles = new Set(storedCalls.map(({ file }) => file));
    return SECOND_LOOK_FOLDERS.flatMap(folder => listFiles(path.join(secondLookFolder, folder)).map(file => `${folder}/${file}`))
      .filter(file => !storedFiles.has(file))
      .map(file => ({ ...readTheNamedFile(`/${file}`), text: expectedTexts.expand(`${RUN_FOLDER_WORD}/${file}`) }));
  }
}

export const STORED_REVIEW_RUNS = new StoredReviewRuns();
