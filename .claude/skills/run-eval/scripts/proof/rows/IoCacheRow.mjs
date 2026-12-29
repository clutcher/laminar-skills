import fs from "node:fs";
import path from "node:path";
import { importFromThePlugin } from "../../headless/PlanOfTheFiles.mjs";
import { NamedFileTexts, RUN_FOLDER_WORD } from "../NamedFileTexts.mjs";
import { ReviewReplay } from "../ReviewReplay.mjs";
import { listFilterWords, writeExtractedFiles } from "../RunStart.mjs";
import { isAScreen } from "./StoredReviewRows.mjs";

const NAME_OF_THE_RUN = "loops-to-io";

const SCREEN_OF_THE_IO_RULES = "laminar:review-screen-io";

const FILE_OF_THE_SCREEN = "/io-summary.md";

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

const isOfTheScreen = ({ agentType }) => agentType === SCREEN_OF_THE_IO_RULES;

const isOfAJudge = ({ agentType }) => !isAScreen(agentType.replace("laminar:review-", ""));

const keepTheFacts = facts => facts;

const changeTheKey = facts => ({ ...facts, dependencies: { ...facts.dependencies, identity: `${facts.dependencies.identity} of another repository` } });

// 1 run of the sample 3 times in a row with 1 cache of the user, where the key of the third one is another.
class RunsWithOneCache {
  constructor() {
    this.name = "runs-with-one-cache";
    this.folderNames = ["sample"];
    this.folderNamesOfTheSample = ["sample"];
  }

  listRuns() {
    return [{ name: "planted/runs-with-one-cache" }];
  }

  async replay({ name }, { folders, out, plugin }) {
    const storedFolder = path.join(folders.sample, NAME_OF_THE_RUN, "today");
    process.env.XDG_CACHE_HOME = path.join(out, "runs", name, "_cache");
    const storedTexts = new NamedFileTexts([storedFolder], [RUN_FOLDER_WORD]);
    const storedCalls = readJson(path.join(folders.sample, NAME_OF_THE_RUN, "calls.json")).map(call => ({ ...call, text: storedTexts.expand(call.message.trimEnd()) }));
    const answerByTextMap = new Map(storedCalls.map(({ text, answer }) => [text, answer]));

    const runs = [];
    for (const [index, changeTheFacts] of [keepTheFacts, keepTheFacts, changeTheKey].entries()) {
      const runFolder = path.join(out, "runs", name, String(index + 1));
      fs.mkdirSync(runFolder, { recursive: true });
      writeExtractedFiles(storedFolder, runFolder, changeTheFacts);
      const replay = await ReviewReplay.create(plugin, { runFolder });
      await replay.run(["plan", "--run", runFolder, ...listFilterWords(storedFolder)]);
      const texts = new NamedFileTexts([runFolder], [storedFolder]);
      await replay.askEachStage(({ message }) => answerByTextMap.get(texts.expand(message.trimEnd())));
      runs.push({ screenCalls: replay.sentCalls.filter(isOfTheScreen).length, textsOfTheJudges: replay.sentCalls.filter(isOfAJudge).map(({ message }) => texts.expand(message.trimEnd())).sort(), rules: await this.readCachedRules(plugin, runFolder) });
    }
    return { runs, storedRules: this.listRulesOfTheStoredAnswer(storedCalls) };
  }

  async readCachedRules(plugin, runFolder) {
    const { createRuleKey, IoRuleCache } = await importFromThePlugin(plugin, "review/judges/io/IoRuleCache.mjs");
    return this.withoutTheirIds(new IoRuleCache().read(createRuleKey(readJson(path.join(runFolder, "run-facts.json")).dependencies)) ?? []);
  }

  listRulesOfTheStoredAnswer(storedCalls) {
    return this.withoutTheirIds(storedCalls.filter(({ message }) => message.split("\n")[0].endsWith(FILE_OF_THE_SCREEN)).flatMap(({ answer }) => answer?.rules ?? []));
  }

  withoutTheirIds(rules) {
    return rules.map(({ on, callee, answer }) => ({ on, callee, answer }));
  }
}

export const IO_CACHE = {
  name: "io-cache",
  title: "the cache of the I/O rules: written, read, and empty after a change of its key",
  source: new RunsWithOneCache(),
  listComparisons: ({ runs: [first, second, third], storedRules }) => [
    { what: "calls of the screen in the first run", expected: 1, actual: first.screenCalls },
    { what: "rules that the first run leaves in the cache", expected: storedRules, actual: first.rules },
    { what: "calls of the screen in the second run", expected: 0, actual: second.screenCalls },
    { what: "messages of the second run to the judges", expected: first.textsOfTheJudges, actual: second.textsOfTheJudges },
    { what: "calls of the screen after a change of the key", expected: 1, actual: third.screenCalls },
  ],
  plantAFault: ({ runs, ...evidence }) => ({ ...evidence, runs: runs.map(run => ({ ...run, screenCalls: 1 })) }),
};
