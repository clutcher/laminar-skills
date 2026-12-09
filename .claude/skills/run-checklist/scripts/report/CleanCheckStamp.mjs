import fs from "node:fs";
import path from "node:path";

export function writeCleanCheckStamp(stampFile, shippedChanges, skippedChecks = []) {
  fs.mkdirSync(path.dirname(stampFile), { recursive: true });
  fs.writeFileSync(stampFile, `${JSON.stringify({ checkedAt: new Date().toISOString(), ...shippedChanges, skippedChecks }, null, 2)}\n`);
}

export function readCleanCheckStamp(stampFile) {
  if (!fs.existsSync(stampFile)) {
    return null;
  }

  const stamp = JSON.parse(fs.readFileSync(stampFile, "utf8"));

  return { ...stamp, contentHashesByPath: stamp.contentHashesByPath ?? {}, skippedChecks: stamp.skippedChecks ?? [] };
}
