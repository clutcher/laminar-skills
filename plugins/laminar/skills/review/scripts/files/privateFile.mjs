import fs from "node:fs";

// A file with lines of a source can hold what only its owner may read, such as a password, so nobody else reads it.
export const MODE_OF_A_PRIVATE_FILE = 0o600;

// Makes the file where it does not stand yet. A file that stands keeps its mode when it is written again, so its mode is set before its text is.
export function makeFilePrivate(filePath) {
  fs.closeSync(fs.openSync(filePath, "a", MODE_OF_A_PRIVATE_FILE));
  fs.chmodSync(filePath, MODE_OF_A_PRIVATE_FILE);
}
