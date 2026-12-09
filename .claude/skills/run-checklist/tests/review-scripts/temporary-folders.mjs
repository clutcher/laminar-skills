import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after } from "node:test";

const createdFolders = [];

after(() => {
  for (const folder of createdFolders) fs.rmSync(folder, { recursive: true, force: true });
});

export const createTemporaryFolder = prefix => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  createdFolders.push(folder);
  return folder;
};
