import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const PRINT_SCRIPT = fileURLToPath(new URL("./printCheckDeclarations.mjs", import.meta.url));

export function readCheckDeclarationsOfTheFolder(checksFolder) {
  return JSON.parse(execFileSync(process.execPath, [PRINT_SCRIPT, checksFolder], { encoding: "utf8" }));
}
