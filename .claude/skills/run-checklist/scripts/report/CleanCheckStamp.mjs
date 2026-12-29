import fs from "node:fs";
import path from "node:path";

export function writeCleanCheckStamp(stampFile, contentByPath, skippedChecks = []) {
  fs.mkdirSync(path.dirname(stampFile), { recursive: true });
  fs.writeFileSync(stampFile, `${JSON.stringify({ checkedAt: new Date().toISOString(), skippedChecks, contentByPath }, null, 2)}\n`);
}

export function readCleanCheckStamp(stampFile) {
  const stamp = readStampFile(stampFile);

  return stamp?.contentByPath ? stamp : null;
}

function readStampFile(stampFile) {
  try {
    return JSON.parse(fs.readFileSync(stampFile, "utf8"));
  } catch {
    return null;
  }
}
