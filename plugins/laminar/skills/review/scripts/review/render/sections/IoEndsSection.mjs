import path from "node:path";
import { CHANGE_MODES } from "../../../code/index.mjs";
import { listEndMethodsOfTheRun, listUnknownEndMethods, readRulesOfTheRun } from "../../judges/io/EndMethodsOfTheRun.mjs";
import { findRuleAnswer, parseRules, RULE_ANSWERS } from "../../judges/io/IoRules.mjs";
import { UNKNOWN_END_METHODS_FILE } from "./UnknownEndMethodsFile.mjs";

export const IO_ENDS_HEADING = "## I/O ends";

const NO_END = "The script listed no end call under a loop, so the I/O screen did not run.";

const THE_ENDS_SENTENCE = "The script followed the calls under each loop to the calls that leave the repository's own code. The I/O screen wrote rules by the type or the module of these end calls, and the script applied the rules. Each end method with an end call that a rule marks io went to 1 call of the I/O paths judge. An end method with no io end call and at least 1 end call that no rule answers is unknown, and no judge read it.";

const THE_PATCH_SENTENCE = "The walk read only the patch, so it did not follow a call that leaves it.";

const RULE_SOURCES = Object.freeze({
  fresh: "written by the I/O screen in this run",
  cached: "from the cache of an earlier run with the same dependency files",
});

const NO_RULE_ANSWERED_IT = "no rule answered it";

const formatRuleWords = ({ answer, rule }) => `${answer === RULE_ANSWERS.IO ? "io" : "not io"}, by rule ${rule}`;

const formatEndCallLine = (endMethod, endCall, words) => `- ${endCall.id} · \`${endCall.place.source}:${endCall.place.fromLine}\` · \`${endCall.call}\` in \`${endMethod.name}\` · ${words}`;

const formatNamedList = names => names.map(name => `\`${name}\``).join(", ");

const formatRuleLine = (rule, endCallCount) => `- ${rule.id} · on \`${rule.on}\` · callee ${formatNamedList(rule.callee)} · ${rule.answer === RULE_ANSWERS.IO ? "io" : "not io"} · end calls: ${endCallCount}`;

function formatRules(rules, isFromTheCache, ruleAnswers) {
  if (!rules.length) return "Rules: none";
  const source = isFromTheCache ? RULE_SOURCES.cached : RULE_SOURCES.fresh;
  return [`Rules: ${rules.length}, ${source}`, ...rules.map(rule => formatRuleLine(rule, ruleAnswers.filter(answer => answer?.rule === rule.id).length))].join("\n");
}

const formatUnknownLine = (unknownCount, runFolder) => (unknownCount
  ? `Unknown end methods: ${unknownCount}, written to \`${path.posix.join(runFolder, UNKNOWN_END_METHODS_FILE)}\``
  : "Unknown end methods: 0");

export function createIoEndsSection(given) {
  const { runFacts, runFolder } = given;
  const patch = runFacts.mode === CHANGE_MODES.PATCH ? [THE_PATCH_SENTENCE] : [];
  const endMethods = listEndMethodsOfTheRun(given);
  if (!endMethods.length) return [IO_ENDS_HEADING, NO_END, ...patch].join("\n\n");

  const { rules } = parseRules(readRulesOfTheRun(given));
  const endCalls = endMethods.flatMap(endMethod => endMethod.listEndCalls().map(endCall => ({ endMethod, endCall, ruleAnswer: findRuleAnswer(rules, endCall) })));
  return [
    IO_ENDS_HEADING,
    THE_ENDS_SENTENCE,
    ...patch,
    formatRules(rules, runFacts.ioCachedRules !== undefined, endCalls.map(({ ruleAnswer }) => ruleAnswer)),
    formatUnknownLine(listUnknownEndMethods(given).length, runFolder),
    endCalls.map(({ endMethod, endCall, ruleAnswer }) => formatEndCallLine(endMethod, endCall, ruleAnswer ? formatRuleWords(ruleAnswer) : NO_RULE_ANSWERED_IT)).join("\n"),
  ].join("\n\n");
}
