#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { BlindSheet } from "./blind-sheet/BlindSheet.mjs";

const { values: options } = parseArgs({ options: { results: { type: "string" }, sheet: { type: "string" }, key: { type: "string" } } });

if (!options.results || !options.sheet || !options.key) {
  stopWithUsage("give --results <json>, --sheet <file> and --key <file>");
}

if (path.dirname(path.resolve(options.sheet)) === path.dirname(path.resolve(options.key))) {
  stopWithUsage("the key stands in another folder than the sheet, because the judge sees the folder of the sheet");
}

const blindSheet = new BlindSheet(JSON.parse(fs.readFileSync(options.results, "utf8")));

writeFile(options.sheet, blindSheet.toSheetText());
writeFile(options.key, `${JSON.stringify(blindSheet.toKey(), null, 2)}\n`);
process.stdout.write(`${blindSheet.resultCount} result(s) on the sheet, ${blindSheet.heldOutCount} left out because they touch a held-out line\n`);

function writeFile(filePath, text) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, text, { flag: "wx" });
}

function stopWithUsage(problem) {
  process.stderr.write(`${problem}\n`);
  process.exit(2);
}
