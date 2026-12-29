import fs from "node:fs";
import path from "node:path";

const PENDING_FOLDER = ".workspace/rulings-pending";
const LEADING_DATE = /^\d{4}-\d{2}-\d{2}/;
const HEADING = "Files with rulings, the decisions a person gave, that wait to be written into the decisions record";

export function describePendingRulings(repositoryRoot) {
  const pendingFolder = path.join(repositoryRoot, PENDING_FOLDER);
  const fileNames = fs.existsSync(pendingFolder) ? fs.readdirSync(pendingFolder).filter((name) => name.endsWith(".md")).sort() : [];

  if (fileNames.length === 0) {
    return [`${HEADING}: none`];
  }

  const dates = [...new Set(fileNames.map((name) => name.match(LEADING_DATE)?.[0]).filter(Boolean))];
  const datesText = dates.length > 0 ? `, written on ${dates.join(", ")}` : "";

  return [`${HEADING}: ${fileNames.length} in ${PENDING_FOLDER}/${datesText}; some may be written there already, so check each`];
}
