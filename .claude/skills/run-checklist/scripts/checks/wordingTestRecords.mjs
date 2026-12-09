import { DEFECT } from "../report/CheckReport.mjs";
import { matchesAnyPattern } from "../files/PathPatterns.mjs";
import { agentFileHashesOf } from "../records/AgentFileHashes.mjs";
import { AGENT_FILE_RECORD_LINES, lineProblemsOf, readWordingTestRecords, recordsNaming, roleRecordLinesOf } from "../records/WordingTestRecords.mjs";
import { changedRoleSettings, roleSettingsOf } from "../records/WorkflowDefaults.mjs";

const DELETED_STATUS = "D";

export const wordingTestRecordsCheck = {
  name: "wording-test-records",
  classes: {
    "wording-test-record-missing": DEFECT,
    "wording-test-record-mismatch": DEFECT,
    "wording-test-record-line": DEFECT,
  },
  modes: ["staged"],

  run({ config, files }, recorder) {
    const settings = config.wordingTests;
    const stagedPaths = files.stagedChanges.filter((change) => change.status !== DELETED_STATUS).map((change) => change.path);
    const agentFilePaths = stagedPaths.filter((stagedPath) => matchesAnyPattern(stagedPath, settings.agentFiles));
    const workflowPaths = stagedPaths.filter((stagedPath) => settings.workflows.includes(stagedPath));
    recorder.countFilesRead(agentFilePaths.length + workflowPaths.length);

    if (agentFilePaths.length + workflowPaths.length === 0) {
      return;
    }

    const records = readWordingTestRecords([files.repositoryRoot, config.mainWorktreeRoot], settings.folders);

    for (const agentFilePath of agentFilePaths) {
      checkAgentFileRecord(agentFilePath, { settings, files, records, recorder });
    }

    for (const workflowPath of workflowPaths) {
      checkRoleRecords(workflowPath, { settings, files, records, recorder });
    }
  },
};

function checkAgentFileRecord(agentFilePath, { settings, files, records, recorder }) {
  const headHashes = agentFileHashesOf(files.headTextOf(agentFilePath), settings.behaviourFields);
  const stagedHashes = agentFileHashesOf(files.textOf(agentFilePath), settings.behaviourFields);

  if (headHashes.bodyHash === stagedHashes.bodyHash && headHashes.behaviourHash === stagedHashes.behaviourHash) {
    return;
  }

  checkRecord({
    recorder,
    stagedPath: agentFilePath,
    recordsOfTheChange: recordsNaming(records, { File: agentFilePath }),
    expectedValuesByLine: { "New body hash": stagedHashes.bodyHash, "New behaviour hash": stagedHashes.behaviourHash },
    requiredLines: AGENT_FILE_RECORD_LINES,
    stagedBodyHash: stagedHashes.bodyHash,
    recordsFolder: settings.folders[0],
  });
}

function checkRoleRecords(workflowPath, { settings, files, records, recorder }) {
  const settingNames = Object.keys(settings.roleConstants);
  const headSettingsByRole = roleSettingsOf(files.headTextOf(workflowPath), settings.roleConstants);
  const stagedSettingsByRole = roleSettingsOf(files.textOf(workflowPath), settings.roleConstants);

  for (const change of changedRoleSettings(headSettingsByRole, stagedSettingsByRole, settingNames)) {
    checkRecord({
      recorder,
      stagedPath: `${workflowPath} role ${change.role}`,
      recordsOfTheChange: recordsNaming(records, { File: workflowPath, Role: change.role }),
      expectedValuesByLine: Object.fromEntries(settingNames.map((setting) => [`New ${setting}`, change.after[setting]])),
      requiredLines: roleRecordLinesOf(settingNames),
      stagedBodyHash: null,
      recordsFolder: settings.folders[0],
    });
  }
}

function checkRecord({ recorder, stagedPath, recordsOfTheChange, expectedValuesByLine, requiredLines, stagedBodyHash, recordsFolder }) {
  const matchingRecord = recordsNaming(recordsOfTheChange, expectedValuesByLine).at(-1);

  if (matchingRecord) {
    for (const problem of lineProblemsOf(matchingRecord, requiredLines, { stagedBodyHash })) {
      recorder.add(matchingRecord.path, "wording-test-record-line", problem);
    }

    return;
  }

  const latestRecord = recordsOfTheChange.at(-1);
  const expectedLines = Object.entries(expectedValuesByLine).map(([line, value]) => `${line} ${value}`).join(" and ");

  if (!latestRecord) {
    recorder.add(stagedPath, "wording-test-record-missing", `no record under ${recordsFolder}/ names this change with ${expectedLines}`);
    return;
  }

  for (const [line, value] of Object.entries(expectedValuesByLine).filter(([line, value]) => latestRecord.valuesByLine.get(line) !== value)) {
    recorder.add(latestRecord.path, "wording-test-record-mismatch", `the line \`${line}\` holds ${latestRecord.valuesByLine.get(line) ?? "nothing"}, and the staged ${stagedPath} needs ${value}`);
  }
}
