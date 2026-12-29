import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const USAGE_EXIT_CODE = 2;

function stopWithTheUsage(usage, reason) {
  console.error(`${reason}\n${usage}`);
  return process.exit(USAGE_EXIT_CODE);
}

export function readFolderOptions(usage, words, { required, optional = [], keepsNoEarlierFiles = true }) {
  const options = Object.fromEntries([...required, ...optional].map(name => [name, { type: "string" }]));
  let values;
  try {
    ({ values } = parseArgs({ args: words, options }));
  } catch (error) {
    return stopWithTheUsage(usage, error.message);
  }

  const missing = required.filter(name => values[name] === undefined);
  if (missing.length) return stopWithTheUsage(usage, `missing: ${missing.map(name => `--${name}`).join(", ")}`);

  const folders = Object.fromEntries(Object.entries(values).map(([name, folder]) => [name, path.resolve(folder)]));
  const absent = Object.entries(folders).filter(([name, folder]) => name !== "out" && !fs.existsSync(folder));
  if (absent.length) return stopWithTheUsage(usage, `no such folder: ${absent.map(([, folder]) => folder).join(", ")}`);
  if (keepsNoEarlierFiles && folders.out && fs.existsSync(folders.out) && fs.readdirSync(folders.out).length) return stopWithTheUsage(usage, `--out names a folder that is not empty: ${folders.out}`);
  return folders;
}
