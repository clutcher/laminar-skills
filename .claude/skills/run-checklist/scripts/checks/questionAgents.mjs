import fs from "node:fs";
import path from "node:path";
import { DEFECT } from "../report/CheckReport.mjs";
import { isInScope } from "../files/PathPatterns.mjs";
import { agentFilePathsOf } from "../files/PluginFiles.mjs";
import { placeOf } from "../text/LineSearch.mjs";
import { readCheckDeclarationsOfTheFolder } from "../records/CheckDeclarationsOfTheFolder.mjs";
import { AGENTS_FOLDER_PATH, listQuestionAgentPaths } from "../records/QuestionAgentFiles.mjs";
import { parseAsk } from "../../../../../plugins/laminar/skills/review/scripts/checks/QuestionId.mjs";
import { SHIPPED_NAME_PREFIX } from "../../../../../plugins/laminar/skills/review/scripts/ask/QuestionAgents.mjs";
import { TEXT_QUESTIONS } from "../../../../../plugins/laminar/skills/review/scripts/document/abstractions/text/TextQuestions.mjs";

const AGENT_NAME_PLACEHOLDER = "{agentName}";

const TEXT_QUESTIONS_PATH = "plugins/laminar/skills/review/scripts/document/abstractions/text/TextQuestions.mjs";

export const questionAgentsCheck = {
  name: "question-agents",
  classes: {
    "question-agent-out-of-frame": DEFECT,
    "question-agent-twice": DEFECT,
    "question-agent-without-id": DEFECT,
    "question-agent-in-another-folder": DEFECT,
    "question-agent-missing": DEFECT,
    "question-agent-without-user": DEFECT,
    "question-agent-not-listed": DEFECT,
  },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    if (files.mode !== "all" && !changesAFileOfTheCheck(files, config)) {
      return;
    }

    const [framePath] = config.scopes.questionAgentFrame;
    const frameText = files.textOf(framePath);

    if (frameText === null) {
      recorder.skip(`no frame of the question agents at ${framePath}`);
      return;
    }

    const agentPaths = listQuestionAgentPaths(config.repositoryRoot).filter((agentPath) => files.textOf(agentPath) !== null);
    recorder.countFilesRead(agentPaths.length);

    reportAgentsOutOfTheFrame(agentPaths, frameText, files, recorder);
    reportQuestionsWithNoId(agentPaths, recorder);
    reportQuestionIdsThatStandTwice(agentPaths, recorder);
    reportAgentsNotListed(agentPaths, config.scopes.manifests.plugin, files, recorder);
    reportAgentsAndTheirUsers(agentPaths, config, recorder);
  },
};

function changesAFileOfTheCheck(files, { scopes, bodyForm }) {
  const patterns = [...scopes.questionAgents, ...scopes.questionAgentFrame, scopes.manifests.plugin, TEXT_QUESTIONS_PATH, `${bodyForm.checksFolder}/**/*.mjs`];
  const changedPaths = [...files.candidatePaths, ...files.stagedChanges.map((change) => change.path)];

  return changedPaths.some((changedPath) => isInScope(changedPath, patterns));
}

const getQuestionName = (agentPath) => path.posix.basename(agentPath, ".md");

function reportAgentsOutOfTheFrame(agentPaths, frameText, files, recorder) {
  for (const agentPath of agentPaths) {
    const agentName = `${SHIPPED_NAME_PREFIX}${getQuestionName(agentPath).toLowerCase()}`;

    if (!files.textOf(agentPath).startsWith(frameText.replace(AGENT_NAME_PLACEHOLDER, agentName))) {
      recorder.add(placeOf(agentPath, 1), "question-agent-out-of-frame", `the file does not start with the frame of the question agents with the name ${agentName}`);
    }
  }
}

const readQuestionId = (agentPath) => parseAsk(getQuestionName(agentPath));

function reportQuestionsWithNoId(agentPaths, recorder) {
  for (const agentPath of agentPaths.filter((eachPath) => readQuestionId(eachPath).questionId === undefined)) {
    recorder.add(placeOf(agentPath, 1), "question-agent-without-id", "the file name does not start with a question id, which is a marker and a number, such as PF1-what-the-name-predicts.md");
  }
}

function reportQuestionIdsThatStandTwice(agentPaths, recorder) {
  const agentPathByQuestionIdMap = new Map();

  for (const agentPath of agentPaths) {
    const { questionId } = readQuestionId(agentPath);
    const earlierPath = agentPathByQuestionIdMap.get(questionId);

    if (questionId !== undefined && earlierPath !== undefined) {
      recorder.add(placeOf(agentPath, 1), "question-agent-twice", `the question id ${questionId} stands 2 times, also as ${earlierPath}`);
    }

    agentPathByQuestionIdMap.set(questionId, agentPath);
  }
}

function reportAgentsNotListed(agentPaths, manifestPath, files, recorder) {
  const manifestText = files.textOf(manifestPath);

  if (manifestText === null) {
    recorder.skip(`no plugin manifest at ${manifestPath}`);
    return;
  }

  const listedPaths = agentFilePathsOf(manifestPath, manifestText).filter((listedPath) => listedPath.startsWith(`${AGENTS_FOLDER_PATH}/`));

  for (const agentPath of agentPaths.filter((eachPath) => !listedPaths.includes(eachPath))) {
    recorder.add(placeOf(agentPath, 1), "question-agent-not-listed", `${manifestPath} does not list the agent file`);
  }

  for (const listedPath of listedPaths.filter((eachPath) => !agentPaths.includes(eachPath))) {
    recorder.add(placeOf(manifestPath, 1), "question-agent-not-listed", `the manifest lists ${listedPath}, and there is no such agent file`);
  }
}

function reportAgentsAndTheirUsers(agentPaths, { repositoryRoot, bodyForm }, recorder) {
  const checksFolder = path.join(repositoryRoot, bodyForm.checksFolder);

  if (!fs.existsSync(checksFolder)) {
    recorder.skip(`no checks folder at ${bodyForm.checksFolder}`);
    return;
  }

  const { declarations, stopReason } = readCheckDeclarationsOfTheFolder(checksFolder);

  if (stopReason !== undefined) {
    recorder.skip(`the check declarations do not read: ${stopReason}`);
    return;
  }

  reportAgentsInAnotherFolder(agentPaths, declarations, checksFolder, recorder);

  const userPathByQuestionNameMap = new Map(Object.keys(TEXT_QUESTIONS).map((ask) => [ask, TEXT_QUESTIONS_PATH]));

  for (const { asks, checkFile } of declarations) {
    const checkPath = path.relative(repositoryRoot, checkFile).split(path.sep).join("/");
    asks.forEach((ask) => userPathByQuestionNameMap.set(ask, checkPath));
  }

  const questionNames = new Set(agentPaths.map(getQuestionName));

  for (const [questionName, userPath] of userPathByQuestionNameMap) {
    if (!questionNames.has(questionName)) {
      recorder.add(placeOf(userPath, 1), "question-agent-missing", `there is no agent file ${questionName}.md under ${AGENTS_FOLDER_PATH}`);
    }
  }

  for (const agentPath of agentPaths.filter((eachPath) => !userPathByQuestionNameMap.has(getQuestionName(eachPath)))) {
    recorder.add(placeOf(agentPath, 1), "question-agent-without-user", "no step of a check and no text question asks this question; remove the agent file and its line of plugin.json");
  }
}

function reportAgentsInAnotherFolder(agentPaths, declarations, checksFolder, recorder) {
  const questionFolder = `${AGENTS_FOLDER_PATH}/${path.basename(checksFolder)}`;

  for (const { failureMarker, checkFile } of new Map(declarations.map((declaration) => [declaration.failureMarker, declaration])).values()) {
    const folderOfTheFailure = path.posix.join(questionFolder, path.relative(checksFolder, path.dirname(checkFile)).split(path.sep).join("/"));

    for (const agentPath of agentPaths) {
      const hasTheMarker = readQuestionId(agentPath).marker === failureMarker;
      const standsInTheFolder = path.posix.dirname(agentPath) === folderOfTheFailure;

      if (hasTheMarker !== standsInTheFolder) {
        recorder.add(placeOf(agentPath, 1), "question-agent-in-another-folder", `the folder ${folderOfTheFailure} holds the questions with the marker ${failureMarker} and no other question`);
      }
    }
  }
}
