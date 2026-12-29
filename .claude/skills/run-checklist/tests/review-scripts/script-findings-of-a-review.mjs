import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const SCRIPT_CHECK_NAMES = Object.freeze([
  "exposedDomainTypes", "appImportsInOut", "spiImplementedInsideApp", "testFileName", "testNameWithNoShould",
  "singleLetterName", "methodNameWithARelatingWord", "phaseCommentInProductionCode", "noteOfWorkWithNoTicket", "applicationRoot",
]);

const { sortInTheOrderOfTheScripts } = await import(path.join(scripts, "review/findings/ScriptChecks.mjs"));

export const readLineOfAFinding = (finding, lineName) => finding.lines.find(line => line.name === lineName)?.text;

// Everything that the scripts find with no judge in a planned review, in the order of the review.
export const listEveryScriptFinding = review => sortInTheOrderOfTheScripts(SCRIPT_CHECK_NAMES.flatMap(name => review.listFoundByTheScript(name)), review.runFacts.judgedOrder)
  .map(finding => ({
    ...finding,
    found: readLineOfAFinding(finding, "found"),
    evidence: finding.citations.map(({ place }) => ({ file: place.source, lines: [place.fromLine] })),
  }));
