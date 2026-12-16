import { DEFECT } from "../report/CheckReport.mjs";
import { lineNumbersHolding, placeOf } from "../text/LineSearch.mjs";

export const bannedStringsCheck = {
  name: "banned-strings",
  classes: { "banned-string": DEFECT },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const leftOutPatterns = [...config.scopes.bannedStringsDefinedIn, ...config.scopes.bannedStringsLeftOut];
    let fileCount = 0;

    for (const file of files.textFilesWithIgnoredMaintainerFilesIn(config.scopes.bannedStrings, leftOutPatterns)) {
      fileCount += 1;

      for (const bannedString of config.bannedStrings) {
        for (const lineNumber of lineNumbersHolding(file.text, bannedString)) {
          recorder.add(placeOf(file.path, lineNumber), "banned-string", `holds "${bannedString}", which comes from a file that may never enter this repository`);
        }
      }
    }

    recorder.countFilesRead(fileCount);
  },
};
