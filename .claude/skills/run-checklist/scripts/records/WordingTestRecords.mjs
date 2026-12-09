import fs from "node:fs";
import path from "node:path";

const RECORD_LINE_PATTERN = /^- ([^:]+):(.*)$/;
const LINE_NOTE_PATTERN = /\s*\([^)]*\)$/;
const SHA256_PATTERN = /\b[0-9a-f]{64}\b/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const HASH_LINE_SUFFIX = "hash";
const AB_KIND = "A/B";
const AB_KINDS = [AB_KIND, "A/B, targets only; the suite of the release is the control"];
const NO_AB_KIND_PREFIX = "no A/B: ";
const ARM_SEPARATOR = ";";
const ARMS_LINE = "Arms and counts";
const ARM_HASHES_LINE = "Arm body hashes";
const SUPERSEDED_LINE = "Superseded";
const READING_LINE = "Reading";
const CURRENT_LINE_NAMES_BY_FORMER_NAME = new Map([["Verdict", READING_LINE]]);

const SHARED_RECORD_LINES = ["Kind", "Harness", ARMS_LINE, "Controls and counts", READING_LINE, "Run folder", "Date"];

export const AGENT_FILE_RECORD_LINES = ["File", "Old body hash", "New body hash", "Old behaviour hash", "New behaviour hash", ...SHARED_RECORD_LINES];

export function roleRecordLinesOf(settingNames) {
  const settingLines = settingNames.flatMap((setting) => [`Old ${setting}`, `New ${setting}`]);

  return ["File", "Role", ...settingLines, ...SHARED_RECORD_LINES];
}

export function readWordingTestRecords(rootFolders, recordsFolders) {
  const records = recordsFolders.flatMap((recordsFolder) => {
    const folder = rootFolders.map((rootFolder) => path.join(rootFolder, recordsFolder)).find((candidate) => fs.existsSync(candidate));

    if (!folder) {
      return [];
    }

    return fs.readdirSync(folder)
      .filter((name) => name.endsWith(".md"))
      .map((name) => ({ name, record: readWordingTestRecord(path.join(folder, name), `${recordsFolder}/${name}`) }));
  });

  return records.sort((first, second) => first.name.localeCompare(second.name)).map((entry) => entry.record);
}

export function readWordingTestRecord(recordFile, shownPath) {
  return { path: shownPath, valuesByLine: recordValuesOf(fs.readFileSync(recordFile, "utf8")) };
}

export function recordsNaming(records, expectedValuesByLine) {
  return records.filter((record) => Object.entries(expectedValuesByLine).every(([line, value]) => record.valuesByLine.get(line) === value));
}

export function lineProblemsOf(record, requiredLines, { stagedBodyHash = null } = {}) {
  const missingLineProblems = requiredLines
    .filter((line) => !record.valuesByLine.get(line))
    .map((line) => `the line \`${line}\` is missing or empty`);
  const kind = record.valuesByLine.get("Kind");
  const date = record.valuesByLine.get("Date");
  const supersededReason = record.valuesByLine.get(SUPERSEDED_LINE);
  const armHashesLine = record.valuesByLine.has(ARM_HASHES_LINE) ? ARM_HASHES_LINE : ARMS_LINE;

  return [
    ...missingLineProblems,
    ...(kind ? kindProblemsOf(kind, armHashesLine, record.valuesByLine.get(armHashesLine) ?? "", stagedBodyHash) : []),
    ...(date && !DATE_PATTERN.test(date) ? [`the line \`Date\` holds "${date}", not a date in the form YYYY-MM-DD`] : []),
    ...(supersededReason !== undefined ? [`the line \`${SUPERSEDED_LINE}\` says the record no longer stands, so it admits no commit of its new body`] : []),
  ];
}

function recordValuesOf(recordText) {
  const valuesByLine = new Map();

  for (const line of recordText.split("\n")) {
    const recordLine = line.match(RECORD_LINE_PATTERN);
    const lineName = recordLine && currentLineNameOf(recordLine[1].trim().replace(LINE_NOTE_PATTERN, ""));

    if (recordLine && !valuesByLine.has(lineName)) {
      valuesByLine.set(lineName, readValue(lineName, withoutCodeMarks(recordLine[2].trim())));
    }
  }

  return valuesByLine;
}

function currentLineNameOf(lineName) {
  return CURRENT_LINE_NAMES_BY_FORMER_NAME.get(lineName) ?? lineName;
}

function readValue(lineName, value) {
  return lineName.endsWith(HASH_LINE_SUFFIX) ? (value.match(SHA256_PATTERN)?.[0] ?? value) : value;
}

function withoutCodeMarks(value) {
  return value.replace(/^`(.*)`$/, "$1");
}

function kindProblemsOf(kind, armHashesLine, armsText, stagedBodyHash) {
  if (AB_KINDS.includes(kind)) {
    return armProblemsOf(armHashesLine, armsText, stagedBodyHash);
  }

  if (kind.startsWith(NO_AB_KIND_PREFIX) && kind.slice(NO_AB_KIND_PREFIX.length).trim() !== "") {
    return [];
  }

  return [`the line \`Kind\` holds "${kind}"; it is ${AB_KINDS.map((abKind) => `\`${abKind}\``).join(" or ")}, or it starts with \`${NO_AB_KIND_PREFIX}\` and a reason`];
}

function armProblemsOf(armHashesLine, armsText, stagedBodyHash) {
  if (!armsText) {
    return [];
  }

  const arms = armsText.split(ARM_SEPARATOR).map((arm) => arm.trim()).filter(Boolean);

  if (arms.length < 2) {
    return [`the line \`${armHashesLine}\` names ${arms.length} arm; an A/B names 2 or more arms, separated by \`${ARM_SEPARATOR}\`, each with the sha256 of the body it ran`];
  }

  const armsWithoutHash = arms
    .filter((arm) => !SHA256_PATTERN.test(arm))
    .map((arm) => `the line \`${armHashesLine}\` names no sha256 of the body for the arm "${arm.split(/\s+/)[0]}"`);
  const stagedBodyProblems = stagedBodyHash && !arms.some((arm) => arm.includes(stagedBodyHash))
    ? [`no arm of the line \`${armHashesLine}\` ran the staged body ${stagedBodyHash}`]
    : [];

  return [...armsWithoutHash, ...stagedBodyProblems];
}
