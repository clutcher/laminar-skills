import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Scale } from "../skills/review/scripts/abstractions/Abstraction.mjs";
import { AbstractionsFile } from "../skills/review/scripts/abstractions/file/AbstractionsFile.mjs";
import { isTheSameNameAcrossConventions } from "../skills/review/scripts/code/index.mjs";
import { readLinesOfTheExpectation } from "./grade.mjs";
import { CasePart, DocumentGradeStop, EXPECTED_FILE, Expectation, LineResult } from "./grade-document.mjs";

const MISLEADING_NAME_CHECK_ID = "PF/misleadingName";

const PLACEMENT_CHECK_ID = "PF/misplacedInnerPart";

const FIRST_CHECK_ID_BY_FAILURE_MAP = Object.freeze({
  "Prediction Failure": MISLEADING_NAME_CHECK_ID,
  "Unnamed Part Failure": "UP/detailsAmongParts",
  "Fail Fast": "FF/failureToldAsSuccess",
  "Leaked Details": "LD/ruleInTheWrongPart",
  "Looped I/O": "LI/oneRequestForEachItem",
});

export const QUESTION_CHECK_IDS = Object.freeze([...Object.values(FIRST_CHECK_ID_BY_FAILURE_MAP), PLACEMENT_CHECK_ID]);

const MODULE_KIND = "Module";

const SCALE_BY_KIND_MAP = Object.freeze({
  Module: Scale.MODULE,
  Class: Scale.CLASS,
  Method: Scale.METHOD,
  Variable: Scale.VARIABLE,
});

const NAME_SEPARATOR_PATTERN = /[#.]/;

const APPLICATION_PREFIX_PATTERN = /^.*:/;

const FILE_ENDING_PATTERN = /\.[^./]+$/;

const { leftOut: NOTES_THAT_LEAVE_OUT, unsure: NOTES_OF_DOUBT } = JSON.parse(fs.readFileSync(new URL("./code-case-line-notes.json", import.meta.url), "utf8"));

export const CHANGE_FILE = "change.diff";

const CASE_TABLE_FILE = new URL("./README.md", import.meta.url);

const DETAILS_OF_THE_ROW_PATTERN = /(?:The details?|Inner abstractions that may not be answered yes): ((?:`[^`]+`(?:, | and )?)+)/;

const LIST_OF_NAMES = "`[^`]+`(?:, `[^`]+`)*";

const DETAILS_POINT_PATTERN = new RegExp(`^(${LIST_OF_NAMES})(?:; may also name (${LIST_OF_NAMES}))?$`);

const BACKTICKED_NAME_PATTERN = /`([^`]+)`/g;

const HASH_DIGITS_THAT_CHOOSE_THE_HALF = 8;

const HEXADECIMAL = 16;

export function readHalfOfTheCase(caseName) {
  const hash = crypto.createHash("sha256").update(caseName).digest("hex");
  return Number.parseInt(hash.slice(0, HASH_DIGITS_THAT_CHOOSE_THE_HALF), HEXADECIMAL) % 2 === 0 ? CasePart.REST : CasePart.HELD_OUT;
}

const listBacktickedNames = text => [...text.matchAll(BACKTICKED_NAME_PATTERN)].map(([, name]) => name);

function createDetailSet(caseName, detailsPoint) {
  const match = DETAILS_POINT_PATTERN.exec(detailsPoint);
  if (match === null) throw new DocumentGradeStop(`${caseName}: the point "Details: ${detailsPoint}" is no list of names in backticks joined by ", ", with or without "; may also name " and a second list`);

  const [, requiredNames, optionalNames = ""] = match;
  return { names: listBacktickedNames(requiredNames), optionalNames: listBacktickedNames(optionalNames) };
}

function readDetailSetsInTheTable() {
  const rows = fs.readFileSync(CASE_TABLE_FILE, "utf8").split("\n").filter(line => line.startsWith("| `"));
  return new Map(rows.map(row => {
    const [, caseName] = /^\| `([^`]+)`/.exec(row);
    const [, details = ""] = DETAILS_OF_THE_ROW_PATTERN.exec(row) ?? [];
    return [caseName, details === "" ? [] : [{ names: listBacktickedNames(details), optionalNames: [] }]];
  }));
}

const detailSetsByCaseNameMap = readDetailSetsInTheTable();

const isAboutTheLine = ({ caseName, expectation, failure }) => note => note.case === caseName && (note.failure ?? failure) === failure && (note.expectation ?? expectation) === expectation;

const formatAbstraction = ({ kind, name, enclosing }) => `${kind} \`${enclosing === "" ? "" : `${enclosing}#`}${name}\``;

const checksThePlacement = (checkId, abstractions) => checkId === MISLEADING_NAME_CHECK_ID && abstractions.some(({ kind }) => kind === MODULE_KIND);

const listCheckIds = (checkId, abstractions) => (checksThePlacement(checkId, abstractions) ? [checkId, PLACEMENT_CHECK_ID] : [checkId]);

function createAcceptedReading(caseName, { lead, detailsPoint, namesACheck }, abstractions) {
  if (!namesACheck) throw new DocumentGradeStop(`${caseName}: the point "Also accepted as: ${lead}" names no check`);

  const checkId = FIRST_CHECK_ID_BY_FAILURE_MAP[lead];
  if (checkId === undefined) return undefined;

  const detailSets = detailsPoint === undefined ? [] : [createDetailSet(caseName, detailsPoint)];
  return { checkId, checkIds: listCheckIds(checkId, abstractions), detailSets, statesMissingParts: false };
}

export const listReadingsOfTheLine = caseLine => [caseLine, ...(caseLine.acceptedReadings ?? []).map(reading => ({ ...caseLine, ...reading }))];

export const listCheckIdsOfTheLine = caseLine => listReadingsOfTheLine(caseLine).flatMap(({ checkIds }) => checkIds);

function createCaseLine(caseName, { expectation, lead, abstractions, detailSets = [], statesMissingParts = false, isOpen = false, acceptedFailures = [] }) {
  const checkId = FIRST_CHECK_ID_BY_FAILURE_MAP[lead];
  if (checkId === undefined) return undefined;

  const line = { caseName, expectation, failure: lead };
  const acceptedReadings = acceptedFailures.map(accepted => createAcceptedReading(caseName, accepted, abstractions)).filter(reading => reading !== undefined);
  return {
    ...line,
    leftOutReason: NOTES_THAT_LEAVE_OUT.find(isAboutTheLine(line))?.reason,
    doubt: NOTES_OF_DOUBT.find(isAboutTheLine(line))?.reason,
    label: `${caseName}: ${expectation} ${lead}, ${abstractions.map(formatAbstraction).join(" or ")}`,
    part: readHalfOfTheCase(caseName),
    result: LineResult.FINDING,
    checkId,
    checkIds: listCheckIds(checkId, abstractions),
    abstractions,
    detailSets,
    statesMissingParts,
    isOpen,
    ...(acceptedReadings.length === 0 ? {} : { acceptedReadings }),
  };
}

export function listLinesOfTheCodeCase(caseDir) {
  const caseName = path.basename(caseDir);
  const { expected, mustNot, limited } = readLinesOfTheExpectation(caseDir);
  const expectedUnnamedParts = expected.filter(({ lead }) => lead === "Unnamed Part Failure");
  const readDetailSets = item => {
    if (item.detailsPoints.length > 0 && item.missingPartPoints.length > 0) throw new DocumentGradeStop(`${caseName}: an item holds the points "Details" and "Details of 1 part", and it takes 1 of the 2 forms`);
    if (item.missingPartPoints.length > 0) return item.missingPartPoints.map(missingPartPoint => createDetailSet(caseName, missingPartPoint));
    const isTheOnlyUnnamedPart = expectedUnnamedParts.length === 1 && expectedUnnamedParts[0] === item;
    if (item.detailsPoints.length > 0) return item.detailsPoints.map(detailsPoint => createDetailSet(caseName, detailsPoint));
    return isTheOnlyUnnamedPart ? (detailSetsByCaseNameMap.get(caseName) ?? []) : [];
  };
  const lines = [
    ...expected.map(item => ({ expectation: Expectation.EXPECTED, lead: item.lead, abstractions: [item, ...item.acceptedAbstractions], detailSets: readDetailSets(item), statesMissingParts: item.missingPartPoints.length > 1, isOpen: item.considered, acceptedFailures: item.acceptedFailures })),
    ...mustNot.map(line => ({ expectation: Expectation.FORBIDDEN, lead: line.lead, abstractions: [line], isOpen: line.alsoIn.length > 0 })),
    ...limited.map(line => ({ expectation: Expectation.FORBIDDEN, lead: line.lead, abstractions: line.abstractions, isOpen: true })),
  ];
  return lines
    .map(line => createCaseLine(caseName, { ...line, abstractions: line.abstractions.map(({ kind, name, enclosing }) => ({ kind, name, enclosing })) }))
    .filter(line => line !== undefined);
}

function listNamesFromTheOutermost(abstraction, indexedFile) {
  const names = [];
  for (const current of [abstraction, ...indexedFile.listEnclosingAbstractions(abstraction.id)]) {
    if (current.scale === Scale.MODULE) break;
    names.unshift(current.name);
  }
  return names;
}

export const isAskedLine = ({ leftOutReason, isOpen }) => leftOutReason === undefined && !isOpen;

export function listCodeCases(casesFolder, part) {
  const caseNames = fs.readdirSync(casesFolder).filter(caseName => fs.existsSync(path.join(casesFolder, caseName, EXPECTED_FILE)) && fs.existsSync(path.join(casesFolder, caseName, CHANGE_FILE)));
  return caseNames
    .filter(caseName => part === undefined || readHalfOfTheCase(caseName) === part)
    .map(caseName => path.join(casesFolder, caseName))
    .filter(caseFolder => listLinesOfTheCodeCase(caseFolder).some(isAskedLine));
}

const splitIntoNames = ({ name, enclosing }) => [...enclosing.replace(APPLICATION_PREFIX_PATTERN, "").split(NAME_SEPARATOR_PATTERN), ...name.replace(APPLICATION_PREFIX_PATTERN, "").split(NAME_SEPARATOR_PATTERN)].filter(word => word !== "");

const endsWithTheNames = (names, lastNames) => lastNames.length <= names.length && lastNames.every((name, index) => name === names[names.length - lastNames.length + index]);

function findIdsOfTheNamed(named, abstractions, indexedFile) {
  const scaleOfTheKind = SCALE_BY_KIND_MAP[named.kind];
  if (scaleOfTheKind === undefined) return [];

  const ofTheKind = abstractions.filter(({ scale }) => scale === scaleOfTheKind);
  if (named.kind === MODULE_KIND) return ofTheKind.filter(({ name }) => name === named.name).map(({ id }) => id);

  const ofTheWholeName = ofTheKind.filter(({ name }) => name === named.name || name === path.posix.basename(named.name).replace(FILE_ENDING_PATTERN, ""));
  const lastNames = splitIntoNames(named);
  const ofTheNames = ofTheKind.filter(abstraction => endsWithTheNames(listNamesFromTheOutermost(abstraction, indexedFile), lastNames));
  return (ofTheNames.length > 0 ? ofTheNames : ofTheWholeName).map(({ id }) => id);
}

const readLastName = name => path.posix.basename(name).replace(FILE_ENDING_PATTERN, "");

const isTheNameOfTheDetail = (name, detail) => name === detail || isTheSameNameAcrossConventions(readLastName(name), readLastName(detail));

export function addMeantIdsOfTheCode(caseLine, abstractionsFile) {
  const indexedFile = new AbstractionsFile(abstractionsFile);
  const abstractions = indexedFile.listAbstractionsAndDecisions();
  const meantIds = [...new Set(caseLine.abstractions.flatMap(named => findIdsOfTheNamed(named, abstractions, indexedFile)))];
  const listIdsOfTheDetail = detail => meantIds
    .flatMap(id => indexedFile.listInnerAbstractionsAndDecisions(id))
    .filter(({ name }) => isTheNameOfTheDetail(name, detail))
    .map(({ id }) => id);
  const createMeantDetailSet = ({ names, optionalNames }) => ({ meantIdsOfEachDetail: names.map(listIdsOfTheDetail), optionalIds: optionalNames.flatMap(listIdsOfTheDetail) });
  const meantDetailSets = caseLine.detailSets.map(createMeantDetailSet);
  const statedIds = new Set(meantDetailSets.flatMap(({ meantIdsOfEachDetail, optionalIds }) => [...meantIdsOfEachDetail.flat(), ...optionalIds]));
  const listRestIds = id => indexedFile.listInnerAbstractionsAndDecisions(id).map(inner => inner.id).filter(innerId => !statedIds.has(innerId));
  return {
    ...caseLine,
    abstractionIds: [caseLine.label],
    meantIdsOfEachName: [meantIds],
    ...(meantDetailSets.length === 0 ? {} : { meantDetailSets }),
    ...(caseLine.statesMissingParts ? { restIdsByAbstractionIdMap: new Map(meantIds.map(id => [id, listRestIds(id)])) } : {}),
  };
}
