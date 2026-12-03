import fs from "node:fs";
import path from "node:path";
import { readDesignModelOrExit, readOptionsOrExit } from "./command/CommandLine.mjs";
import { buildShapeRunDecidedReview } from "./plan/DecidedReview.mjs";
import { DECIDED_REVIEW_FILE, createShapeRunReader, getShapeRunFolder, readCommitsOfTheResultsFolder, writeJson } from "./plan/PlanFolder.mjs";
import { PREPARE_FILE, RoundStop, SHAPE_MODEL_FILE, readJsonOrStop } from "./round/RunFolder.mjs";
import { listCodeJudgedUnchanged } from "./round/JudgedUnchangedCode.mjs";
import { readList } from "./model/DesignModel.mjs";
import { LinesFingerprintsOfTheRun } from "../../review/scripts/review/render/verdicts/LinesFingerprint.mjs";

const USAGE = "usage: node carryShapeDecisions.mjs --run <results>/shape-runs/<n>";

const STOP_EXIT_CODE = 2;

const RUN_FOLDER_NAME = /^[1-9]\d*$/;

const exitWith = message => {
  console.error(message);
  process.exit(STOP_EXIT_CODE);
};

// The folder of a shape run is its number under shape-runs/ of the results folder, so the shape runs before it stand beside it.
const readShapeRunNumberOrExit = runFolder => {
  const runFolderName = path.basename(runFolder);
  if (!RUN_FOLDER_NAME.test(runFolderName)) exitWith(`shape run: ${runFolder} is the folder ${runFolderName}, and the folder of a shape run is its number, as shape-runs/<n>`);
  return Number(runFolderName);
};

// The model the shape run judges is the copy its prepare command saved, which holds the objects of every shape run before it.
const readTheJudgedModelOrExit = runFolder => {
  const shapeModelPath = path.join(runFolder, SHAPE_MODEL_FILE);
  if (!fs.existsSync(shapeModelPath)) exitWith(`shape run: ${runFolder} holds no ${SHAPE_MODEL_FILE}; run the prepare command of the shape run first`);
  return readDesignModelOrExit(shapeModelPath);
};

const listCodeJudgedUnchangedOrExit = (runFolder, model, run, resultsFolder) => {
  try {
    return listCodeJudgedUnchanged({
      codeUnderReview: readList(readJsonOrStop(path.join(runFolder, PREPARE_FILE), "shape run").codeUnderReview),
      shapeModel: model,
      run,
      readShapeRunFolder: earlierRun => getShapeRunFolder(resultsFolder, earlierRun),
    });
  } catch (error) {
    if (!(error instanceof RoundStop)) throw error;
    return exitWith(error.message);
  }
};

function carryShapeDecisions() {
  const options = readOptionsOrExit(USAGE, ["run"], ["run"]);
  const runFolder = path.resolve(options.run);
  const run = readShapeRunNumberOrExit(runFolder);
  const model = readTheJudgedModelOrExit(runFolder);
  const resultsFolder = path.dirname(path.dirname(runFolder));
  const decidedReview = buildShapeRunDecidedReview({
    model,
    run,
    readShapeRun: createShapeRunReader(resultsFolder, "not carried"),
    readLinesFingerprints: earlierRun => LinesFingerprintsOfTheRun.readFrom(getShapeRunFolder(resultsFolder, earlierRun)),
    commits: readCommitsOfTheResultsFolder(resultsFolder),
    judgedUnchanged: listCodeJudgedUnchangedOrExit(runFolder, model, run, resultsFolder),
  });
  const decidedReviewPath = path.join(runFolder, DECIDED_REVIEW_FILE);
  writeJson(decidedReviewPath, decidedReview);
  console.log(`RESULT ${JSON.stringify({ decidedReview: decidedReviewPath, decisions: decidedReview.decided.length, judgedUnchanged: decidedReview.judgedUnchanged.length })}`);
}

carryShapeDecisions();
