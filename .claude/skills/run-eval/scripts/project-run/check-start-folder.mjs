// Refuses a project run whose start folder is not the chosen repository of a registered project, so the plugin reads the conventions under
// .claude/rules/conventions/ of that repository by itself. --print-repository prints the path of the chosen repository for the cd before the start.
// usage: node .claude/skills/run-eval/scripts/project-run/check-start-folder.mjs --project <name>[/<repo>] [--folder <start folder>] [--print-repository]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findProjectRepository, findRepositoryRoot, readMaintainerSettings } from "../../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const EXIT_READY = 0;
const EXIT_REFUSED = 1;
const EXIT_USAGE = 2;
const USAGE = "usage: check-start-folder.mjs --project <name>[/<repo>] [--folder <start folder>] [--print-repository]";

export function checkStartFolder(projects, projectReference, startFolder) {
  const repository = findProjectRepository(projects, projectReference);

  if (fs.realpathSync(repository.path) !== fs.realpathSync(startFolder)) {
    throw new Error(`refused: a project run of ${projectReference} starts in its repository ${repository.path}, not in ${startFolder}`);
  }

  return repository;
}

function readArguments(argumentList) {
  const options = { project: null, folder: process.cwd(), printRepository: false };

  for (let index = 0; index < argumentList.length; index++) {
    const argument = argumentList[index];

    if (argument === "--project") {
      options.project = argumentList[++index];
    } else if (argument === "--folder") {
      options.folder = argumentList[++index];
    } else if (argument === "--print-repository") {
      options.printRepository = true;
    } else {
      throw new Error(`unknown argument ${argument}`);
    }
  }

  if (!options.project || !options.folder) {
    throw new Error("--project and --folder each need a value");
  }

  return options;
}

function runCommand() {
  let options;

  try {
    options = readArguments(process.argv.slice(2));
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    return EXIT_USAGE;
  }

  const repositoryRoot = findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url)));
  const { projects } = readMaintainerSettings({ repositoryRoot });

  try {
    if (options.printRepository) {
      console.log(findProjectRepository(projects, options.project).path);
      return EXIT_READY;
    }

    const repository = checkStartFolder(projects, options.project, options.folder);
    console.log(`ready: the project run of ${options.project} starts in its repository ${repository.path}`);
    return EXIT_READY;
  } catch (error) {
    console.error(error.message);
    return EXIT_REFUSED;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = runCommand();
}
