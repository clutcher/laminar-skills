import { DEFECT } from "../report/CheckReport.mjs";
import { lineNumbersHolding, placeOf } from "../text/LineSearch.mjs";

export const bannedStringsCheck = {
  name: "banned-strings",
  classes: { "banned-string": DEFECT },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    // Transitional: the entry .workspace/maintainer.json of bannedStringsDefinedIn is removed by the cut-over step that deletes the frozen .workspace/maintainer.json (D371).
    const leftOutPatterns = [...config.scopes.bannedStringsDefinedIn, ...config.scopes.bannedStringsLeftOut];
    const scopedFiles = files.textFilesWithIgnoredMaintainerFilesIn(config.scopes.bannedStrings, leftOutPatterns);
    recorder.countFilesRead(scopedFiles.length);

    for (const file of scopedFiles) {
      for (const bannedString of config.bannedStrings) {
        for (const lineNumber of lineNumbersHolding(file.text, bannedString)) {
          recorder.add(placeOf(file.path, lineNumber), "banned-string", `holds "${bannedString}", which comes from a file that may never enter this repository`);
        }
      }
    }
  },
};
