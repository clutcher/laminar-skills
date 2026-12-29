import fs from "node:fs";
import path from "node:path";
import { RoundStop } from "./Round.mjs";

const LOCK_FILE = "run.lock";

function isAlive(processId) {
  try {
    process.kill(processId, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}

const readLockOwner = lockFile => Number(fs.readFileSync(lockFile, "utf8"));

function writeTheLock(lockFile) {
  fs.writeFileSync(lockFile, String(process.pid), { flag: "wx" });
  process.once("exit", () => fs.rmSync(lockFile, { force: true }));
}

// 2 processes on 1 run root would each pay for the same calls, and neither would see what the other spends.
export function lockTheRunRoot(runRoot) {
  const lockFile = path.join(runRoot, LOCK_FILE);
  if (!fs.existsSync(lockFile)) {
    writeTheLock(lockFile);
    return;
  }

  const owner = readLockOwner(lockFile);
  if (isAlive(owner)) throw new RoundStop(`process ${owner} works on the run root ${runRoot}; wait for its end, or give another run root`);

  console.log(`${lockFile}: process ${owner} no longer runs, so its lock is taken over`);
  fs.rmSync(lockFile);
  writeTheLock(lockFile);
}
