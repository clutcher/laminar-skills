export const ARCHIVE = "src/archive.ts";

// Each of the 2 functions runs I/O and calls the other from a loop, so the loops of both reach both.
export const ARCHIVE_OF_FOLDERS = [
  "import fs from \"node:fs\";",
  "",
  "export function writeFolder(folder: Folder) {",
  "  for (const child of folder.children) {",
  "    writeSheet(child);",
  "  }",
  "  fs.mkdirSync(folder.path);",
  "}",
  "",
  "export function writeSheet(sheet: Sheet) {",
  "  fs.writeFileSync(sheet.path, sheet.text);",
  "  for (const folder of sheet.folders) {",
  "    writeFolder(folder);",
  "  }",
  "}",
];
