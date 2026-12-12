import fs from "node:fs";
import path from "node:path";
import { readOptionsOrExit } from "./command/CommandLine.mjs";
import { RoundStop, SARIF_FILE, SHAPE_MODEL_FILE, readJsonOrStop, readRunFolder } from "./round/RunFolder.mjs";
import { WHOLE_CHANGE, formatShapeRunPathsLine, listFilesOfTheOpenItems, listShapeRunPaths } from "./round/ShapeRunPaths.mjs";
import { DECIDED_REVIEW_FILE, readCommitsOfTheResultsFolder } from "./plan/PlanFolder.mjs";

const USAGE = "usage: node listShapeRunPaths.mjs --run <results>/shape-runs/<n> --model <results>/design-model.json [--repo <repository>] [--members]";

const STOP_EXIT_CODE = 2;

const RUN_FOLDER_NAME = /^[1-9]\d*$/;

const FIRST_SHAPE_RUN = 1;

const exitWith = message => {
  console.error(message);
  process.exit(STOP_EXIT_CODE);
};

// The folder of a shape run is its number under shape-runs/ of the results folder, so the shape run before it stands beside it.
const readShapeRunNumberOrExit = runFolder => {
  const runFolderName = path.basename(runFolder);
  if (!RUN_FOLDER_NAME.test(runFolderName)) exitWith(`shape run: ${runFolder} is the folder ${runFolderName}, and the folder of a shape run is its number, as shape-runs/<n>`);
  return Number(runFolderName);
};

// The repository holds the files of the change as the plan commit left them, because the writers have not written the change yet; a file it does not hold gives no text.
const createRepositoryFileReader = repository => file => {
  if (!repository) return null;
  const filePath = path.join(repository, ...file.split("/"));
  return fs.existsSync(filePath) && fs.statSync(filePath).isFile() ? fs.readFileSync(filePath, "utf8") : null;
};

const readTheLastRun = lastRunFolder => readRunFolder(lastRunFolder, !fs.existsSync(path.join(lastRunFolder, SARIF_FILE)));

// The writers of a plan before commit code that a shape run reads from the repository, so the last shape run belongs to the plan now only where its decided review file names the base commit and the plan commit that the results folder names now.
const isOfThePlanNow = (lastRunFolder, resultsFolder) => {
  const commitsNow = readCommitsOfTheResultsFolder(resultsFolder);
  const decidedReviewPath = path.join(lastRunFolder, DECIDED_REVIEW_FILE);
  if (!commitsNow.planCommit || !fs.existsSync(decidedReviewPath)) return false;

  const lastDecidedReview = readJsonOrStop(decidedReviewPath, "decided review file");
  return lastDecidedReview.baseCommit === commitsNow.baseCommit && lastDecidedReview.planCommit === commitsNow.planCommit;
};

// The first shape run of a results folder or of a plan judges the whole change, and so does a shape run after one that saved no shape model.
const judgesTheWholeChange = (run, lastRunFolder) => run === FIRST_SHAPE_RUN
  || !fs.existsSync(path.join(lastRunFolder, SHAPE_MODEL_FILE))
  || !isOfThePlanNow(lastRunFolder, path.dirname(path.dirname(lastRunFolder)));

function printShapeRunPaths() {
  const options = readOptionsOrExit(USAGE, ["run", "model", "repo"], ["run", "model"], [], ["members"]);
  const runFolder = path.resolve(options.run);
  const run = readShapeRunNumberOrExit(runFolder);
  const lastRunFolder = path.join(path.dirname(runFolder), String(run - 1));
  const lastShapeModelPath = path.join(lastRunFolder, SHAPE_MODEL_FILE);
  try {
    if (judgesTheWholeChange(run, lastRunFolder)) {
      console.log(WHOLE_CHANGE);
      return;
    }
    const modelNow = readJsonOrStop(path.resolve(options.model), "design model");
    const shapeRunPaths = listShapeRunPaths({
      modelBefore: readJsonOrStop(lastShapeModelPath, "shape model"),
      modelNow,
      openItemFiles: listFilesOfTheOpenItems(readTheLastRun(lastRunFolder), modelNow, run - 1),
      readRepositoryFile: createRepositoryFileReader(options.repo),
      scopesToMembers: Boolean(options.members),
    });
    console.log(formatShapeRunPathsLine(shapeRunPaths));
  } catch (error) {
    if (!(error instanceof RoundStop)) throw error;
    exitWith(error.message);
  }
}

printShapeRunPaths();
