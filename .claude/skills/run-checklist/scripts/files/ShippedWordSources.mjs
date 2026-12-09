import { isInScope } from "./PathPatterns.mjs";
import { wordsOfName } from "../text/WordForms.mjs";

export function shippedWordSourcesOf(files, shipped) {
  const proseSources = files.textFilesIn(shipped.prose, shipped.notShipped);
  const scriptNameSources = files.candidatePaths
    .filter((relativePath) => isInScope(relativePath, shipped.code, shipped.notShipped))
    .map((relativePath) => ({ path: relativePath, text: scriptNameTextOf(relativePath) }));

  return [...proseSources, ...scriptNameSources];
}

function scriptNameTextOf(relativePath) {
  return relativePath
    .replace(/\.[A-Za-z]+$/, "")
    .split("/")
    .map((segment) => wordsOfName(segment).join(" "))
    .join("\n");
}
