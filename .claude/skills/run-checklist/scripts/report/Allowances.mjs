import { ADVISORY, DEFECT } from "./CheckReport.mjs";
import { placeOf } from "../text/LineSearch.mjs";

const ALL_MODE = "all";
const SEVERITY_DEFECT = "defect";

export const allowancesCheck = {
  name: "allowances",
  classes: { "deferred-allowance": ADVISORY, "stale-allowance": DEFECT },
};

export function applyAllowances({ report, config, files, checksThatRan }) {
  const recorder = report.recorderFor(allowancesCheck, SEVERITY_DEFECT, config.classSeverities);

  for (const allowance of config.allowances) {
    const allowedItems = report.takeItemsWhere((item) => isAllowedBy(allowance, item, files));
    const owner = checksThatRan.find((check) => allowance.class in check.classes);

    if (files.mode !== ALL_MODE || !owner) {
      continue;
    }

    const place = placeOf(allowance.file, allowance.line);
    recorder.add(place, "deferred-allowance", `${allowance.class} is allowed here: ${allowance.reason}`);

    if (allowedItems.length === 0 && couldHaveFound(allowance, owner, files, report)) {
      recorder.add(place, "stale-allowance", `the allowed line no longer holds ${allowance.class}; remove the allowance from the maintainer settings`);
    }
  }
}

function isAllowedBy(allowance, item, files) {
  const separator = item.key.lastIndexOf(":");
  const itemPath = item.key.slice(0, separator);
  const lineNumber = Number(item.key.slice(separator + 1));

  if (item.className !== allowance.class || itemPath !== allowance.file || !Number.isInteger(lineNumber)) {
    return false;
  }

  const lineText = (files.textOf(itemPath) ?? "").split("\n")[lineNumber - 1] ?? "";

  return lineText.slice(0, allowance.lineStart.length) === allowance.lineStart;
}

function couldHaveFound(allowance, owner, files, report) {
  return !report.wasSkipped(owner.name) && files.candidatePaths.includes(allowance.file);
}
