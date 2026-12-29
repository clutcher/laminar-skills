#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { FreezeStop, freezeTheVersion } from "./headless/FrozenVersion.mjs";

const USAGE = [
  "usage: freeze-version.mjs --into <new folder outside every git tree> (--commit <rev> | --tree) [--patch <file>] [--keep-evals] [--keep-held-out] [--repository <folder>]",
  "copies plugins/laminar of the commit, or of the working tree, into the folder, applies the patch, and writes version.json with the commit and the hash",
  "evals/ and the held-out files stay out; --keep-evals keeps evals/, and --keep-held-out keeps evals/ with the held-out files",
].join("\n");

const OWN_REPOSITORY = fileURLToPath(new URL("../../../../", import.meta.url));

const EXIT_CODE_OF_A_STOP = 1;

const EXIT_CODE_OF_A_USAGE_ERROR = 2;

function readTheArguments(argv) {
  const { values } = parseArgs({
    args: argv,
    options: {
      into: { type: "string" },
      commit: { type: "string" },
      tree: { type: "boolean" },
      patch: { type: "string" },
      "keep-evals": { type: "boolean" },
      "keep-held-out": { type: "boolean" },
      repository: { type: "string", default: OWN_REPOSITORY },
      help: { type: "boolean" },
    },
  });
  return values;
}

function freezeFromTheCommandLine(argv) {
  let values;
  try {
    values = readTheArguments(argv);
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }
  if (values.help) {
    console.log(USAGE);
    return 0;
  }
  const namesOneSource = (values.commit !== undefined) !== (values.tree === true);
  if (values.into === undefined || !namesOneSource) {
    console.error(USAGE);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }

  try {
    const into = path.resolve(values.into);
    const version = freezeTheVersion({
      repository: path.resolve(values.repository),
      into,
      commit: values.commit,
      patchFile: values.patch === undefined ? undefined : path.resolve(values.patch),
      keepsEvals: values["keep-evals"],
      keepsHeldOut: values["keep-held-out"],
    });
    console.log(`frozen ${version.source} ${version.commit} with hash ${version.hash} in ${into}`);
    return 0;
  } catch (error) {
    if (!(error instanceof FreezeStop)) throw error;
    console.error(error.message);
    return EXIT_CODE_OF_A_STOP;
  }
}

process.exitCode = freezeFromTheCommandLine(process.argv.slice(2));
