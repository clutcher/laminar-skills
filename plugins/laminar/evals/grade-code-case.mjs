import { AbstractionsFile } from "../skills/review/scripts/abstractions/file/AbstractionsFile.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ABSTRACTIONS_FILE, isGivenAsContext } from "../skills/review/scripts/abstractions/Abstraction.mjs";
import { readAbstractionsFile } from "../skills/review/scripts/enrichments/file/AbstractionsFileReading.mjs";
import { CheckState } from "../skills/review/scripts/checks/check-result/CheckState.mjs";
import { addMeantIdsOfTheCode, listLinesOfTheCodeCase, listReadingsOfTheLine } from "./code-case-lines.mjs";
import {
  CasePart, countPairStatesByCheck, DocumentGradeStop, formatThatNoLineIsGraded, formatThePartLine, formatTheRunLines, formatWhyThePairsHaveNoAnswer, gradeTheCaseLine, isAPassingGrade, LineVerdict, listResultsOfTheState, listUnlistedEntries, readThePlannedStageCosts, readTheResultsFile, wasAnswered,
} from "./grade-document.mjs";

const USAGE = [
  "usage: node grade-code-case.mjs <case folder of the code review> <run folder> [--show-confirming]",
  "it grades the lines of the case on the failures that the review of any abstraction checks; it prints a line of the confirming half only as a count, and --show-confirming prints each of them",
].join("\n");

const SHOW_CONFIRMING_OPTION = "--show-confirming";

const HELP_OPTION = "--help";

const NO_ABSTRACTION_REASON = "the way in gives no such abstraction";

const CONTEXT_REASON = "the change does not touch the abstraction, or the review of its code leaves it out";

const VERDICTS_FROM_THE_MOST_TELLING = Object.freeze([LineVerdict.KEPT, LineVerdict.RIGHT_LIST_OTHER_SIDE, LineVerdict.WRONG_DETAILS, LineVerdict.HIT, LineVerdict.CLEAR, LineVerdict.MISSED]);

const rankTheVerdict = ({ verdict }) => VERDICTS_FROM_THE_MOST_TELLING.indexOf(verdict);

function gradeWithEachCheck(readings, resultsFile) {
  const [caseLine] = readings;
  const grades = readings.flatMap(reading => reading.checkIds.map(checkId => ({ ...gradeTheCaseLine({ ...reading, checkId }, resultsFile, {}), caseLine })));
  const answeredGrades = grades.filter(wasAnswered);
  return answeredGrades.sort((left, right) => rankTheVerdict(left) - rankTheVerdict(right))[0] ?? grades[0];
}

function findReasonNotToGrade(caseLine, grade, abstractionByIdMap) {
  if (caseLine.leftOutReason !== undefined) return caseLine.leftOutReason;
  if (caseLine.isOpen) return "the case allows both answers";

  const abstractions = caseLine.meantIdsOfEachName.flat().map(id => abstractionByIdMap.get(id));
  if (abstractions.length === 0) return NO_ABSTRACTION_REASON;
  if (abstractions.every(isGivenAsContext)) return CONTEXT_REASON;
  return wasAnswered(grade) ? undefined : formatWhyThePairsHaveNoAnswer(grade);
}

export function gradeTheCodeCase(caseDir, runFolder) {
  const resultsFile = readTheResultsFile(runFolder);
  const abstractionsFile = readAbstractionsFile(path.join(runFolder, ABSTRACTIONS_FILE));
  const abstractionByIdMap = new Map(new AbstractionsFile(abstractionsFile).listAbstractionsAndDecisions().map(abstraction => [abstraction.id, abstraction]));
  const addMeantIds = caseLine => addMeantIdsOfTheCode(caseLine, abstractionsFile);
  const readingsOfEachLine = listLinesOfTheCodeCase(caseDir).map(caseLine => listReadingsOfTheLine(caseLine).map(addMeantIds));

  const gradesOfEveryLine = readingsOfEachLine.map(readings => gradeWithEachCheck(readings, resultsFile));
  const reasonByGradeMap = new Map(gradesOfEveryLine.map(grade => [grade, findReasonNotToGrade(grade.caseLine, grade, abstractionByIdMap)]));
  const linesOfEachCheck = readingsOfEachLine.flat().flatMap(reading => reading.checkIds.map(checkId => ({ ...reading, checkId })));
  return {
    caseName: path.basename(caseDir),
    grades: gradesOfEveryLine.filter(grade => reasonByGradeMap.get(grade) === undefined),
    linesNotGraded: gradesOfEveryLine.filter(grade => reasonByGradeMap.get(grade) !== undefined).map(grade => ({ caseLine: grade.caseLine, reason: reasonByGradeMap.get(grade) })),
    failCount: listResultsOfTheState(resultsFile, CheckState.FAIL).length,
    considerationCount: listResultsOfTheState(resultsFile, CheckState.TO_CONSIDER).length,
    inventedFails: [],
    unlistedFindings: listUnlistedEntries(linesOfEachCheck, resultsFile.standingFindings.filter(finding => finding.state === CheckState.FAIL)),
    unlistedConsiderations: listUnlistedEntries(linesOfEachCheck, resultsFile.standingFindings.filter(finding => finding.state === CheckState.TO_CONSIDER)),
    pairCounts: countPairStatesByCheck(resultsFile),
    plannedStageCosts: readThePlannedStageCosts(runFolder),
  };
}

const formatDoubt = ({ doubt }) => (doubt === undefined ? "" : `; not sure: ${doubt}`);

const formatMissingParts = ({ caseLine, missingPartsFound }) => (missingPartsFound === undefined ? "" : `, ${missingPartsFound} of ${caseLine.detailSets.length} missing parts found`);

function readMarkOfTheGrade(grade) {
  if (grade.verdict === LineVerdict.RIGHT_LIST_OTHER_SIDE) return "SIDE";
  return isAPassingGrade(grade) ? "PASS" : "FAIL";
}

const formatTheGradeOfTheCode = grade => `${readMarkOfTheGrade(grade)}  ${grade.caseLine.label} — ${grade.verdict}${formatMissingParts(grade)}${formatDoubt(grade.caseLine)}`;

const formatTheLineNotGraded = ({ caseLine, reason }) => `NOT GRADED  ${caseLine.label} — ${reason}`;

export function formatTheGradeOfTheCodeCase(graded, showsConfirming) {
  const isShown = ({ caseLine }) => showsConfirming || caseLine.part !== CasePart.HELD_OUT;
  const [part = CasePart.REST] = [...graded.grades, ...graded.linesNotGraded].map(({ caseLine }) => caseLine.part);
  const showsTheCase = showsConfirming || part !== CasePart.HELD_OUT;
  return [
    ...graded.grades.filter(isShown).map(formatTheGradeOfTheCode),
    ...graded.linesNotGraded.filter(isShown).map(formatTheLineNotGraded),
    formatThePartLine(graded.grades, part, graded.caseName),
    ...(graded.grades.length === 0 ? [formatThatNoLineIsGraded(graded.caseName)] : []),
    `${graded.linesNotGraded.length} line(s) not graded`,
    ...(showsTheCase ? formatTheRunLines(graded).filter(line => !line.startsWith("INVENTED")) : []),
  ];
}

function gradeTheGivenRun(argv) {
  if (argv.includes(HELP_OPTION)) {
    console.log(USAGE);
    return 0;
  }
  const folders = argv.filter(word => word !== SHOW_CONFIRMING_OPTION);
  if (folders.length !== 2) {
    console.error(USAGE);
    return 2;
  }

  const [caseDir, runFolder] = folders.map(folder => path.resolve(folder));
  const graded = gradeTheCodeCase(caseDir, runFolder);
  for (const line of formatTheGradeOfTheCodeCase(graded, argv.includes(SHOW_CONFIRMING_OPTION))) console.log(line);
  return graded.grades.every(isAPassingGrade) ? 0 : 1;
}

function runTheGrader(argv) {
  try {
    return gradeTheGivenRun(argv);
  } catch (error) {
    if (!(error instanceof DocumentGradeStop)) throw error;
    console.error(error.message);
    return 2;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = runTheGrader(process.argv.slice(2));
