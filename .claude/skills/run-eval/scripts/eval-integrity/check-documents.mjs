import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findRepositoryRoot } from "../../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPOSITORY = findRepositoryRoot(HERE);
const DOCUMENT_CASES = path.join(REPOSITORY, "plugins/laminar/evals/abstraction-review");
const SKILL_SCRIPTS = path.join(REPOSITORY, "plugins/laminar/skills/review/scripts");
const CASE_PREFIX = "abstraction-review/";

const { CasePart, DocumentGradeStop, EXPECTED_FILE, Expectation, HELD_OUT_FILE, LineResult, readTheCase, SHIPPED_CHECKS_FOLDER } = await import(path.join(REPOSITORY, "plugins/laminar/evals/grade-document.mjs"));
const { addMeantIds, standsOnTheLines, takesLinesAsItsPlace } = await import(path.join(REPOSITORY, "plugins/laminar/evals/abstractions-of-a-case-line.mjs"));
const { readChecksOfTheFolder } = await import(path.join(SKILL_SCRIPTS, "checks/CheckFolder.mjs"));
const { chooseChecksOfTheList } = await import(path.join(SKILL_SCRIPTS, "cli/AskedChecks.mjs"));
const { CHECKS_BY_FAILURE } = await import(path.join(SHIPPED_CHECKS_FOLDER, "ChecksByFailure.mjs"));
const { addQuestionAgents } = await import(path.join(SKILL_SCRIPTS, "ask/QuestionAgents.mjs"));
const { CheckDeclarationStop } = await import(path.join(SKILL_SCRIPTS, "checks/CheckDeclarationStop.mjs"));
const { AskStop } = await import(path.join(SKILL_SCRIPTS, "ask/AskStop.mjs"));
const { matchChecksToAbstractions } = await import(path.join(SKILL_SCRIPTS, "ask/StageCalls.mjs"));
const { decideResults } = await import(path.join(SKILL_SCRIPTS, "results/CheckResults.mjs"));
const { CheckState } = await import(path.join(SKILL_SCRIPTS, "checks/check-result/CheckState.mjs"));
const { ABSTRACTIONS_FILE: FROZEN_ABSTRACTIONS_FILE } = await import(path.join(SKILL_SCRIPTS, "abstractions/Abstraction.mjs"));
const { addPiecesOfTheInternals } = await import(path.join(SKILL_SCRIPTS, "document/extract/InnerParts.mjs"));
const { readSourceLines } = await import(path.join(SKILL_SCRIPTS, "document/extract/StatedParts.mjs"));
const { readGivenAbstractionsWithTheirEnrichments } = await import(path.join(SKILL_SCRIPTS, "run-files/abstractions/AbstractionsWithTheirEnrichments.mjs"));
const { isStatedInTheLines } = await import(path.join(SKILL_SCRIPTS, "abstractions/StatedTextMatch.mjs"));
const { AbstractionsFile } = await import(path.join(SKILL_SCRIPTS, "abstractions/file/AbstractionsFile.mjs"));

const NO_NARROWINGS = Object.freeze([]);

const INNER_ABSTRACTIONS_FIELD = "innerAbstractions";

const createPairKey = (place, failure) => `${failure} ${place}`;

const isInsideTheRange = (range, outer) => range.fromLine >= outer.fromLine && range.toLine <= outer.toLine;

function findProblemsOfTheCheck(caseLine, checks) {
  const checksOfTheFailure = checks.filter(check => check.failure === caseLine.failure);
  if (checksOfTheFailure.length === 0) return [`${caseLine.label}: no check of the skill raises "${caseLine.failure}", so the line is not live`];

  const isOnInnerAbstractions = checksOfTheFailure.some(check => check.needs[INNER_ABSTRACTIONS_FIELD] !== undefined);
  const needsDetails = caseLine.expectation === Expectation.EXPECTED && isOnInnerAbstractions;
  if (needsDetails && caseLine.acceptedDetailIds === undefined) return [`${caseLine.label}: an expected line of ${caseLine.failure} needs a "- Details:" field`];
  if (!needsDetails && caseLine.acceptedDetailIds !== undefined) return [`${caseLine.label}: takes no "- Details:" field, which only an expected line of a check on inner abstractions takes`];
  return [];
}

function findProblemsOfTheDetails(caseLine, meantDetailSets, abstraction, indexedFile) {
  if (abstraction === undefined) return [];
  return meantDetailSets.flatMap(({ meantIdsOfEachDetail }, index) => findProblemsOfTheDetailSet(caseLine, caseLine.acceptedDetailIds[index], meantIdsOfEachDetail, abstraction, indexedFile));
}

function findProblemsOfTheDetailSet(caseLine, statedDetailIds, meantIdsOfEachDetail, abstraction, indexedFile) {
  const isAnInnerAbstraction = id => indexedFile.listInnerAbstractionsAndDecisions(abstraction.id).some(inner => inner.id === id);
  return statedDetailIds
    .filter((detailId, index) => !meantIdsOfEachDetail[index].some(isAnInnerAbstraction))
    .map(detailId => `${caseLine.label}: the detail ${detailId} is no inner abstraction of ${abstraction.id} in the frozen ${FROZEN_ABSTRACTIONS_FILE}`);
}

const isAsked = (frozen, abstractionId, failure) => frozen.askedResults.some(result => result.target.ids.includes(abstractionId) && result.failure === failure);

function findProblemsOfTheFrozenPlace(caseLine, frozen) {
  const indexedFile = new AbstractionsFile(frozen.file);
  const isAskedOnTheLines = frozen.askedResults.some(({ target, failure }) => failure === caseLine.failure && target.ids.some(id => standsOnTheLines(indexedFile.findAbstractionOrDecision(id).places, caseLine.ranges)));
  if (isAskedOnTheLines) return [];
  return [`${caseLine.label}: the run asks no check of ${caseLine.failure} on an abstraction of the frozen ${FROZEN_ABSTRACTIONS_FILE} that stands on the lines of the line, so the line is not live`];
}

function findProblemsOfTheFrozenId(caseLine, frozen) {
  const indexedFile = new AbstractionsFile(frozen.file);
  const { meantIdsOfEachName, meantDetailSets = [] } = caseLine;
  const problems = caseLine.abstractionIds.flatMap((abstractionId, index) => {
    const meantIds = meantIdsOfEachName[index];
    if (!meantIds.some(id => indexedFile.findAbstractionOrDecision(id) !== undefined)) return [`${caseLine.label}: the id ${abstractionId} stands in no abstraction of the frozen ${FROZEN_ABSTRACTIONS_FILE}, so no call can reach the line`];
    if (meantIds.some(id => isAsked(frozen, id, caseLine.failure))) return [];
    return [`${caseLine.label}: the run never asks a check of ${caseLine.failure} on ${abstractionId} of the frozen ${FROZEN_ABSTRACTIONS_FILE}, so the line is not live`];
  });
  const innermostMeantAbstraction = meantIdsOfEachName[0]
    .map(id => indexedFile.findAbstractionOrDecision(id))
    .findLast(abstraction => abstraction !== undefined);
  return [...problems, ...findProblemsOfTheDetails(caseLine, meantDetailSets, innermostMeantAbstraction, indexedFile)];
}

function findProblemsOfTheFrozenFile(caseLine, frozen) {
  if (frozen === undefined) return [];
  const lineWithItsMeantIds = addMeantIds(caseLine, frozen.file);
  return lineWithItsMeantIds.isFoundByPlace ? findProblemsOfTheFrozenPlace(lineWithItsMeantIds, frozen) : findProblemsOfTheFrozenId(lineWithItsMeantIds, frozen);
}

function findProblemsOfTheLines(caseLine, theCase) {
  const problems = [];
  if (caseLine.names.length !== caseLine.abstractionIds.length) problems.push(`${caseLine.label}: holds ${caseLine.abstractionIds.length} id(s) and ${caseLine.names.length} name(s)`);
  for (const name of caseLine.names) {
    if (!caseLine.ranges.some(range => isStatedInTheLines(name, theCase.documentLines, range))) {
      problems.push(`${caseLine.label}: the lines of document.md that the line names do not hold the name "${name}" word for word`);
    }
  }
  if (theCase.heldOutPart === undefined) return problems;

  const isInTheHeldOutPart = caseLine.ranges.some(range => isInsideTheRange(range, theCase.heldOutPart));
  if (caseLine.part === CasePart.HELD_OUT && !isInTheHeldOutPart) problems.push(`${caseLine.label}: stands in the held-out file, and its lines lie outside the held-out part`);
  if (caseLine.part === CasePart.REST && isInTheHeldOutPart) problems.push(`${caseLine.label}: stands in ${EXPECTED_FILE}, and its lines lie inside the held-out part, which no tuning reads`);
  return problems;
}

const countLinesOf = (caseLines, part, expectation) => caseLines.filter(caseLine => caseLine.part === part && caseLine.expectation === expectation).length;

const countPlantedFailuresOf = (caseLines, part) => countLinesOf(caseLines.filter(caseLine => caseLine.result === LineResult.FINDING), part, Expectation.EXPECTED);

function findProblemsOfTheParts(theCase) {
  const problems = [];
  if (theCase.heldOutPart === undefined) problems.push(`${EXPECTED_FILE} names no held-out part with its lines`);
  if (countPlantedFailuresOf(theCase.caseLines, CasePart.HELD_OUT) === 0) problems.push("the held-out part holds no planted failure");
  if (countLinesOf(theCase.caseLines, CasePart.HELD_OUT, Expectation.FORBIDDEN) === 0) problems.push("the held-out part holds no simple form");
  if (!theCase.caseLines.some(caseLine => caseLine.expectation === Expectation.NO_INVENTED_NAME)) problems.push("the case forbids no finding on an invented name");
  return problems;
}

const formatRange = ({ fromLine, toLine }) => `${fromLine}-${toLine}`;

function listPairKeysOfTheLine(caseLine) {
  if (takesLinesAsItsPlace(caseLine)) return [createPairKey(caseLine.ranges.map(formatRange).join(", "), caseLine.failure)];
  return (caseLine.abstractionIds ?? []).map(abstractionId => createPairKey(abstractionId, caseLine.failure));
}

function findProblemsOfTheRepeatedPairs(caseLines) {
  const labelByPairKeyMap = new Map();
  const problems = [];
  for (const caseLine of caseLines) {
    for (const pairKey of listPairKeysOfTheLine(caseLine)) {
      if (labelByPairKeyMap.has(pairKey)) problems.push({ part: caseLine.part, text: `${caseLine.label}: the pair ${pairKey} already stands in ${labelByPairKeyMap.get(pairKey)}` });
      else labelByPairKeyMap.set(pairKey, caseLine.label);
    }
  }
  return problems;
}

function findProblemsOfTheCaseLines(theCase, checks, frozen) {
  const assertedLines = theCase.caseLines.filter(caseLine => caseLine.expectation !== Expectation.NO_INVENTED_NAME);
  return assertedLines.flatMap(caseLine => [...findProblemsOfTheCheck(caseLine, checks), ...findProblemsOfTheLines(caseLine, theCase), ...findProblemsOfTheFrozenFile(caseLine, frozen)]
    .map(text => ({ part: caseLine.part, text })));
}

function listTextsWithTheHeldOutOnesCounted(lineProblems) {
  const texts = lineProblems.filter(({ part }) => part !== CasePart.HELD_OUT).map(({ text }) => text);
  const heldOutCount = lineProblems.length - texts.length;
  return heldOutCount === 0 ? texts : [...texts, `${HELD_OUT_FILE}: ${heldOutCount} problem(s), not printed`];
}

export function findProblemsOfTheCase(theCase, checks, frozen) {
  const lineProblems = [...findProblemsOfTheRepeatedPairs(theCase.caseLines), ...findProblemsOfTheCaseLines(theCase, checks, frozen)];
  return [...findProblemsOfTheParts(theCase), ...listTextsWithTheHeldOutOnesCounted(lineProblems)];
}

const findNoAnswer = () => undefined;

function readTheFrozenFile(caseDir) {
  const file = readGivenAbstractionsWithTheirEnrichments(path.join(caseDir, "abstractions.json"));
  const sourceLinesByPathMap = new Map(file.sources.map(source => [source.path, readSourceLines(path.join(caseDir, source.path))]));
  addPiecesOfTheInternals(file.enrichments, file, sourceLinesByPathMap);
  return file;
}

function readFrozenFileWithItsAskedResults(caseDir, checks) {
  const frozenPath = path.join(caseDir, FROZEN_ABSTRACTIONS_FILE);
  if (!fs.existsSync(frozenPath)) return undefined;

  const file = readTheFrozenFile(caseDir);
  const { pairs } = matchChecksToAbstractions(file, checks, NO_NARROWINGS);
  const askedResults = decideResults(pairs, findNoAnswer, file).filter(result => result.determineState() !== CheckState.NOT_ASKED);
  return { file, askedResults };
}

// A document case is reviewed by failure, so no judge of the code review is asked about it.
export const readChecksByFailure = async () => addQuestionAgents(chooseChecksOfTheList(await readChecksOfTheFolder(SHIPPED_CHECKS_FOLDER), CHECKS_BY_FAILURE, SHIPPED_CHECKS_FOLDER), SHIPPED_CHECKS_FOLDER);

export function checkTheDocumentCase(caseDir, checks) {
  try {
    return findProblemsOfTheCase(readTheCase(caseDir), checks, readFrozenFileWithItsAskedResults(caseDir, checks));
  } catch (error) {
    if (!(error instanceof DocumentGradeStop)) throw error;
    return [error.message.startsWith(HELD_OUT_FILE) ? `${HELD_OUT_FILE} is out of its form, and why is not printed` : error.message];
  }
}

const listTheCaseFolders = casesFolder => fs.readdirSync(casesFolder, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && fs.existsSync(path.join(casesFolder, entry.name, EXPECTED_FILE)))
  .map(entry => path.join(casesFolder, entry.name))
  .sort();

export const formatTheVerdict = problems => (problems.length ? `BROKEN: ${problems.join("; ")}` : "OK");

async function checkEveryDocumentCase() {
  let checks;
  try {
    checks = await readChecksByFailure();
  } catch (error) {
    if (!(error instanceof CheckDeclarationStop || error instanceof AskStop)) throw error;
    console.error(`eval-integrity: the checks do not read: ${error.message}`);
    return 2;
  }
  const verdicts = listTheCaseFolders(DOCUMENT_CASES).map(caseDir => ({ caseName: path.basename(caseDir), problems: checkTheDocumentCase(caseDir, checks) }));
  for (const verdict of verdicts) console.log(`${CASE_PREFIX}${verdict.caseName}: ${formatTheVerdict(verdict.problems)}`);
  const brokenCount = verdicts.filter(verdict => verdict.problems.length).length;
  console.log(`${verdicts.length - brokenCount} OK · ${brokenCount} BROKEN · ${verdicts.length} case(s) · checks of the skill: ${checks.map(check => check.id).join(", ")}`);
  return brokenCount ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(await checkEveryDocumentCase());
