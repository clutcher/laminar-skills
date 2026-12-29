import fs from "node:fs";
import path from "node:path";
import { replaceRunFolders } from "../stored-runs/RunComparison.mjs";
import { createReplayOfTheFormerSkill, ReviewReplay } from "./ReviewReplay.mjs";

const REPORT_FILES = Object.freeze(["report.md", "findings.json"]);

const keepTheText = text => text;

const formatCall = ({ label, agentType, model, effort, schema, message }) => [label, `agent: ${agentType}`, `model: ${model}`, `effort: ${effort}`, `schema: ${JSON.stringify(schema)}`, "", message.trimEnd()].join("\n");

// 1 input is reviewed by the former skill abstraction-review as it stood before the move and by review --by-failure, with the same answers.
export class PairOfRuns {
  static async create({ plugin, folders }, { workFolder, workingFolder }) {
    const former = await createReplayOfTheFormerSkill(folders.present, { runFolder: PairOfRuns.makeRunFolder(workFolder, "run-of-the-former-skill"), workingFolder });
    const review = await ReviewReplay.create(plugin, { runFolder: PairOfRuns.makeRunFolder(workFolder, "run"), workingFolder });
    return new PairOfRuns(workFolder, former, review);
  }

  static makeRunFolder(workFolder, name) {
    const runFolder = path.join(workFolder, name);
    fs.mkdirSync(runFolder, { recursive: true });
    return runFolder;
  }

  constructor(workFolder, former, review) {
    this.workFolder = workFolder;
    this.former = former;
    this.review = review;
  }

  async finishEachRun({ optionsOfThePlan = [], optionsOfTheResults = [] }, findAnswer) {
    for (const replay of [this.former, this.review]) {
      await replay.run(["plan", "--run", replay.runFolder, ...optionsOfThePlan]);
      await replay.askEachStage(findAnswer);
      await replay.run(["results", "--run", replay.runFolder, ...optionsOfTheResults]);
    }
  }

  readTexts(replay, changeTheText) {
    const writtenPaths = [replay.runFolder, this.workFolder];
    const reports = REPORT_FILES.map(file => [file, changeTheText(replaceRunFolders(fs.readFileSync(path.join(replay.runFolder, file), "utf8"), writtenPaths))]);
    return { calls: [...new Set(replay.sentCalls.map(call => changeTheText(replaceRunFolders(formatCall(call), writtenPaths))))], reports };
  }

  readEvidence({ changeTheTextOfTheFormer = keepTheText, changeTheText = keepTheText } = {}) {
    return { expected: this.readTexts(this.former, changeTheTextOfTheFormer), actual: this.readTexts(this.review, changeTheText) };
  }
}

const readHead = text => text.split("\n")[0];

function compareTheCalls(expectedTexts, actualTexts) {
  const sent = new Set(actualTexts);
  const further = actualTexts.filter(text => !expectedTexts.includes(text));
  const ofTheExpected = expectedTexts.map(text => {
    if (sent.has(text)) return { what: "call", expected: text, actual: text };
    const position = further.findIndex(other => readHead(other) === readHead(text));
    return { what: "call", expected: text, actual: position < 0 ? undefined : further.splice(position, 1)[0] };
  });
  return [...ofTheExpected, ...further.map(text => ({ what: "call", expected: undefined, actual: text }))];
}

export const comparePairOfRuns = ({ expected, actual }) => [
  ...compareTheCalls(expected.calls, actual.calls),
  ...expected.reports.map(([file, text], index) => ({ what: file, expected: text, actual: actual.reports[index][1] })),
];

export const plantAFaultInThePair = ({ actual, ...evidence }) => ({ ...evidence, actual: { ...actual, calls: actual.calls.map((text, index) => (index === 0 ? `${text} planted` : text)) } });
