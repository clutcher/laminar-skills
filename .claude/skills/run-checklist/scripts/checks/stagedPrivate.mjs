import fs from "node:fs";
import path from "node:path";
import { DEFECT, INFORMATIONAL } from "../report/CheckReport.mjs";
import { matchesAnyPattern } from "../files/PathPatterns.mjs";

const WORKSPACE_PATTERN = ".workspace/**";
const ADDED_STATUS = "A";

export const stagedPrivateCheck = {
  name: "staged-private",
  classes: {
    "staged-workspace-file": DEFECT,
    "staged-excluded-file-name": DEFECT,
    "staged-new-file": INFORMATIONAL,
  },
  modes: ["staged"],

  run({ config, files }, recorder) {
    const excludedFileNames = excludedFileNamesOf(config.excluded, recorder);
    recorder.countFilesRead(files.stagedChanges.length);

    for (const change of files.stagedChanges) {
      if (matchesAnyPattern(change.path, [WORKSPACE_PATTERN])) {
        recorder.add(change.path, "staged-workspace-file", "is under .workspace/, which never publishes");
      }

      if (excludedFileNames.has(path.posix.basename(change.path))) {
        recorder.add(change.path, "staged-excluded-file-name", `has the name of a file of the excluded folder ${config.excluded.folder}`);
      }

      if (change.status === ADDED_STATUS) {
        recorder.add(change.path, "staged-new-file", "is new, so it publishes for the first time");
      }
    }
  },
};

function excludedFileNamesOf(excluded, recorder) {
  if (!excluded) {
    recorder.note("no excluded block in the local settings, so no file name is excluded");
    return new Set();
  }

  if (!fs.existsSync(excluded.folder)) {
    recorder.skip(`the file name part did not run: no excluded folder at ${excluded.folder}`);
    return new Set();
  }

  return new Set(
    fs.readdirSync(excluded.folder, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !excluded.namesThatAreNotExcludedFiles.includes(entry.name))
      .map((entry) => entry.name),
  );
}
