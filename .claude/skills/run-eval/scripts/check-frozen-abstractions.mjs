import { listCaseFolders, listFrozenAbstractionsProblems } from "./abstraction-eval/FrozenAbstractions.mjs";

const USAGE = "usage: node check-frozen-abstractions.mjs (--case <case folder> ... | --cases <evals folder>)";

function listCaseFoldersOfTheWords(words) {
  const caseFolders = [];
  for (let index = 0; index < words.length; index += 2) {
    const value = words[index + 1];
    if (value === undefined) return undefined;
    if (words[index] === "--case") caseFolders.push(value);
    else if (words[index] === "--cases") caseFolders.push(...listCaseFolders(value));
    else return undefined;
  }
  return caseFolders.length === 0 ? undefined : caseFolders;
}

const caseFolders = listCaseFoldersOfTheWords(process.argv.slice(2));
if (caseFolders === undefined) {
  console.error(USAGE);
  process.exit(2);
}
const problems = listFrozenAbstractionsProblems(caseFolders);
for (const problem of problems) console.error(problem);
console.log(`${caseFolders.length - problems.length} of ${caseFolders.length} cases hold a frozen abstractions file`);
process.exit(problems.length === 0 ? 0 : 1);
