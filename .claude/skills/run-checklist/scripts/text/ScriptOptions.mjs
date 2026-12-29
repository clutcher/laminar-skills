import fs from "node:fs";
import path from "node:path";

const RELATIVE_IMPORT = /(?:from|import\()\s*["'](\.{1,2}\/[^"']+)["']/g;

const OPTION_OF_EVERY_SCRIPT = "--help";

const sourcesByScriptMap = new Map();

function listSourcesOfTheScript(scriptFile, seen = new Set()) {
  if (seen.has(scriptFile) || !fs.existsSync(scriptFile)) return [];
  seen.add(scriptFile);
  const source = fs.readFileSync(scriptFile, "utf8");
  const imported = [...source.matchAll(RELATIVE_IMPORT)]
    .flatMap(match => listSourcesOfTheScript(path.resolve(path.dirname(scriptFile), match[1]), seen));
  return [source, ...imported];
}

function readSourceOfTheScript(scriptFile) {
  if (!sourcesByScriptMap.has(scriptFile)) sourcesByScriptMap.set(scriptFile, listSourcesOfTheScript(scriptFile).join("\n"));
  return sourcesByScriptMap.get(scriptFile);
}

export function knowsTheOption(scriptFile, option) {
  if (option === OPTION_OF_EVERY_SCRIPT) return true;
  const bare = option.slice(2);
  const namedAsAKey = new RegExp(`(?:^|[{,]\\s*)(?:"${bare}"|'${bare}'|${bare})\\s*:\\s*\\{`, "m");
  const namedAsText = new RegExp(`${option}(?![a-z0-9-])`);
  const source = readSourceOfTheScript(scriptFile);
  return namedAsText.test(source) || namedAsAKey.test(source);
}
