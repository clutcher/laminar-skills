import { DEFECT } from "../report/CheckReport.mjs";
import { placeOf } from "../text/LineSearch.mjs";

export const forbiddenReferencesCheck = {
  name: "forbidden-references",
  classes: { "forbidden-reference": DEFECT },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const scopedFiles = files.textFilesIn(config.scopes.forbiddenReferences, config.shipped.notShipped);
    recorder.countFilesRead(scopedFiles.length);

    for (const file of scopedFiles) {
      const allowedStrings = allowedStringsOf(file.path, config.forbiddenReferenceAllowances);

      file.text.split("\n").forEach((line, index) => {
        const checkedLine = withoutAllowedStrings(line, allowedStrings);

        for (const reference of config.forbiddenReferences.filter((forbiddenReference) => checkedLine.includes(forbiddenReference))) {
          recorder.add(placeOf(file.path, index + 1), "forbidden-reference", `names "${reference}", which an installer does not have`);
        }
      });
    }
  },
};

function allowedStringsOf(relativePath, allowances) {
  return allowances.filter((allowance) => allowance.file === relativePath).map((allowance) => allowance.allowed);
}

function withoutAllowedStrings(line, allowedStrings) {
  return allowedStrings.reduce((checkedLine, allowedString) => checkedLine.split(allowedString).join(""), line);
}
