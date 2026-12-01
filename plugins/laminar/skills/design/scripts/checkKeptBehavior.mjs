import path from "node:path";
import { readDesignModelOrExit, readOptionsOrExit, runOrExitOnTreeStop } from "./command/CommandLine.mjs";
import { readCurrentTree } from "./migration/CurrentTree.mjs";
import { findLostBehavior, isAProductionSourceFile, listModelBodiesOfMethodMap, listRemovedMethods } from "./written/KeptBehavior.mjs";

const USAGE = "usage: node checkKeptBehavior.mjs --repo <repository root> --files <written files, comma-separated> [--old <commit>] [--written <commit>] [--model <design-model.json>]";

// The old tree is the head, which holds the earlier groups the session committed; the written tree is the working folder, which holds the files of the writer.
const OLD_COMMIT = "HEAD";

const readRelativeFile = (repositoryRoot, file) => {
  const given = file.trim().replace(/\\/g, "/").replace(/^\.\//, "");
  return path.isAbsolute(given) ? path.relative(repositoryRoot, given).replace(/\\/g, "/") : given;
};

function checkKeptBehavior() {
  const options = readOptionsOrExit(USAGE, ["repo", "files", "old", "written", "model"], ["repo", "files"]);
  const repositoryRoot = path.resolve(options.repo);
  const changedFiles = options.files.split(",").filter(file => file.trim()).map(file => readRelativeFile(repositoryRoot, file));
  const lost = runOrExitOnTreeStop(() => {
    const oldTree = readCurrentTree(repositoryRoot, options.old || OLD_COMMIT);
    const writtenTree = readCurrentTree(repositoryRoot, options.written || null);
    writtenTree.readEveryFileText();
    const writtenProductionTexts = writtenTree.files.filter(isAProductionSourceFile).map(file => writtenTree.readFileText(file)).filter(text => text !== null);
    const model = options.model ? readDesignModelOrExit(options.model) : null;
    return findLostBehavior({
      changedFiles,
      readOldText: file => (oldTree.holdsTheFile(file) ? oldTree.readFileText(file) : null),
      readWrittenText: file => (writtenTree.holdsTheFile(file) ? writtenTree.readFileText(file) : null),
      writtenProductionTexts,
      removedMethods: model ? listRemovedMethods(model) : [],
      modelBodiesOfMethodMap: model ? listModelBodiesOfMethodMap(model) : new Map(),
    });
  });
  for (const item of lost) console.log(["lost", item.kind, item.at, item.says].join("\t"));
  console.log(`RESULT ${JSON.stringify({ lost })}`);
}

checkKeptBehavior();
