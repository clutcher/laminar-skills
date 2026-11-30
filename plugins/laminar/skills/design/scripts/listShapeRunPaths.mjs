import fs from "node:fs";
import path from "node:path";
import { readOptionsOrExit } from "./command/CommandLine.mjs";
import { RoundStop, SARIF_FILE, SHAPE_MODEL_FILE, readJsonOrStop, readRunFolder } from "./round/RunFolder.mjs";
import { WHOLE_CHANGE, formatShapeRunPathsLine, listFilesOfTheOpenItems, listShapeRunPaths } from "./round/ShapeRunPaths.mjs";

const USAGE = "usage: node listShapeRunPaths.mjs --run <results>/shape-runs/<n> --model <results>/design-model.json [--repo <repository>]";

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

function printShapeRunPaths() {
  const options = readOptionsOrExit(USAGE, ["run", "model", "repo"], ["run", "model"]);
  const runFolder = path.resolve(options.run);
  const run = readShapeRunNumberOrExit(runFolder);
  const lastRunFolder = path.join(path.dirname(runFolder), String(run - 1));
  const lastShapeModelPath = path.join(lastRunFolder, SHAPE_MODEL_FILE);
  if (run === FIRST_SHAPE_RUN || !fs.existsSync(lastShapeModelPath)) {
    console.log(WHOLE_CHANGE);
    return;
  }
  try {
    const modelNow = readJsonOrStop(path.resolve(options.model), "design model");
    const shapeRunPaths = listShapeRunPaths({
      modelBefore: readJsonOrStop(lastShapeModelPath, "shape model"),
      modelNow,
      openItemFiles: listFilesOfTheOpenItems(readTheLastRun(lastRunFolder), modelNow, run - 1),
      readRepositoryFile: createRepositoryFileReader(options.repo),
    });
    console.log(formatShapeRunPathsLine(shapeRunPaths));
  } catch (error) {
    if (!(error instanceof RoundStop)) throw error;
    exitWith(error.message);
  }
}

printShapeRunPaths();
