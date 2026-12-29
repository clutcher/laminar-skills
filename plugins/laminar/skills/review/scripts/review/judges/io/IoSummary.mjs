import { isABareGroupName, readLanguageFamily } from "../../../code/index.mjs";
import { formatRootLine, joinBlocks, quote } from "../messages/ShownLines.mjs";
import { findRuleAnswer } from "./IoRules.mjs";

export const isResolved = ({ on, callee }) => on.length > 0 && Boolean(callee);

const compareByText = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

const compareByCountThenName = (left, right) => right.count - left.count || compareByText(left.name, right.name);

const countNames = names => [...Map.groupBy(names, name => name)].map(([name, equalNames]) => ({ name, count: equalNames.length })).sort(compareByCountThenName);

const createEndCallsWithTheirFamily = endMethod => endMethod.listEndCalls().map(endCall => ({ ...endCall, family: readLanguageFamily(endMethod.place.source) || "" }));

const createGroup = endCalls => {
  const [{ family, on: [name] }] = endCalls;
  return { name, family, endCalls, count: endCalls.length, otherNames: countNames(endCalls.flatMap(({ on }) => on.slice(1))), callees: countNames(endCalls.map(({ callee }) => callee)) };
};

const formatGroup = group => [
  `- ${group.id} · ${quote(group.name)} · ${group.family}${isABareGroupName(group.name) ? " · unresolved" : ""} · end calls: ${group.count}`,
  ...(group.otherNames.length > 0 ? [`  - also on: ${group.otherNames.map(({ name }) => quote(name)).join(", ")}`] : []),
  ...group.callees.map(({ name, count }) => `  - ${quote(name)} · ${count}`),
].join("\n");

function createDependencyBlocks(files) {
  const shownLines = new Set();
  return files.map(({ path, lineCount, dependencyLines, lines }) => {
    const newLines = lines.filter(line => !shownLines.has(line));
    newLines.forEach(line => shownLines.add(line));
    const repeatedCount = lines.length - newLines.length;
    return [`- ${quote(path)} · lines: ${lineCount} · dependency lines: ${dependencyLines}${repeatedCount > 0 ? ` · repeated: ${repeatedCount}` : ""}`, ...newLines.map(line => `  - ${line}`)].join("\n");
  });
}

// What the screen of the I/O rules reads: the end calls of the run by the outside type or module that they are made on.
export class IoSummary {
  #endCalls;
  #groups;

  constructor(endMethods) {
    this.#endCalls = endMethods.flatMap(createEndCallsWithTheirFamily);
    const groups = [...Map.groupBy(this.#endCalls.filter(isResolved), ({ family, on: [name] }) => JSON.stringify([family, name])).values()].map(createGroup);
    this.#groups = groups.sort(compareByCountThenName).map((group, index) => ({ id: `G${index + 1}`, ...group }));
  }

  get groupCount() {
    return this.#groups.length;
  }

  // The groups with an end call that no rule answers, which a second call of the screen is asked about.
  listIdsOfTheUncoveredGroups(rules) {
    return this.#groups.filter(({ endCalls }) => endCalls.some(endCall => findRuleAnswer(rules, endCall) === null)).map(({ id }) => id);
  }

  writeText({ dependencies, ...runFacts }) {
    const resolvedCount = this.#endCalls.filter(isResolved).length;
    return joinBlocks([
      `I/O summary: ${this.groupCount} groups · End calls: ${resolvedCount} · left over: ${this.#endCalls.length - resolvedCount}`,
      formatRootLine(runFacts),
      ["Groups:", ...this.#groups.map(formatGroup)].join("\n"),
      [`Dependency files: ${dependencies.files.length}`, ...createDependencyBlocks(dependencies.files)].join("\n"),
    ]);
  }
}
