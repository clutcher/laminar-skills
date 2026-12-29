import path from "node:path";
import { findCheckWords } from "../../../checks/CheckWords.mjs";
import { VerdictRuling } from "../../../results/Verdict.mjs";
import { getAgentOfTheReview } from "../../judges/AgentsOfTheReview.mjs";
import { createIdOfAnUnknownNumber } from "../names/ResultsWithNoFinding.mjs";
import { readAnswerOfTheFinder } from "./FinderAnswers.mjs";

const QUESTION_ON_A_LOWERED_FINDING = "Is what the claim says so, or does a line of the input rule it out?";

const PREPARED_RUN_FILE = "prepare.json";

const FIELD_SEPARATOR = " · ";

const NO_RULE = "none";

const REFUTED = "refuted";

const NOT_REFUTED = "not refuted";

const formatOneLine = text => String(text ?? "").replace(/\s+/g, " ").trim();

const formatFoundLine = ({ source, line, text }) => `Line the review found after the judge wrote the claim: ${source}:${line}${FIELD_SEPARATOR}${formatOneLine(text)}`;

const listEachOnItsOwn = ids => ids.map(id => [id]);

// The lists of the hand-off hold the results of the whole run, so each one is cut to the results that the engine gives, and a result of no list stays alone.
function cutTheLists(lists, results) {
  const givenIds = new Set(results.map(({ id }) => id));
  const cut = lists.map(ids => ids.filter(id => givenIds.has(id))).filter(ids => ids.length > 0);
  const listedIds = new Set(cut.flat());
  return [...cut, ...listEachOnItsOwn([...givenIds].filter(id => !listedIds.has(id)))];
}

const isOnALoweredFinding = ({ verdicts }) => verdicts.length > 0;

function createAnswerFinderSlot(readHandOff) {
  const readIdByNumberMap = (handOff, findings) => new Map(findings.map(({ id }) => [handOff.readNumber(id), id]));
  return {
    groupResults: input => {
      if (isOnALoweredFinding(input)) return listEachOnItsOwn(input.findings.map(({ id }) => id));
      return cutTheLists(readHandOff(input).questionCalls.map(questions => questions.map(({ id }) => id)), input.findings);
    },
    writeFile: input => {
      const handOff = readHandOff(input);
      if (isOnALoweredFinding(input)) return handOff.writeRefuterFile(input.findings[0].id, input);

      const askedIds = new Set(handOff.questionCalls.flat().map(({ id }) => id));
      const ids = input.findings.map(({ id }) => id);
      return ids.every(id => askedIds.has(id)) ? handOff.writeQuestionFile(ids) : undefined;
    },
    writeMessage: input => {
      const { filePath, findings, verdicts, runFolder } = input;
      if (filePath === undefined || !isOnALoweredFinding(input)) return filePath;
      return [
        filePath,
        `Question: ${readHandOff(input).readNumber(findings[0].id)}`,
        `To consider: ${QUESTION_ON_A_LOWERED_FINDING}`,
        `To confirm: ${formatOneLine(verdicts[0].whatWouldConfirm)}`,
        `Settings: ${path.join(runFolder, PREPARED_RUN_FILE)}`,
      ].join("\n");
    },
    takeAnswer: (input, { answers }) => {
      const handOff = readHandOff(input);
      const idByNumberMap = readIdByNumberMap(handOff, input.findings);
      const answered = answers.filter(({ question, cases }) => idByNumberMap.has(question) && cases.length > 0);
      return [...Map.groupBy(answered, ({ question }) => question)]
        .map(([question, [first]]) => [idByNumberMap.get(question), first])
        .map(([resultId, answer]) => ({ resultId, ...readAnswerOfTheFinder(answer, handOff.findFinding(resultId), handOff.answerLines) }));
    },
  };
}

function createRefuterSlot(readHandOff) {
  return {
    writeFile: input => {
      const handOff = readHandOff(input);
      return input.coveredPath === undefined ? handOff.writeRefuterFile(input.finding.id, input) : handOff.writeCoveredPathFile(input.coveredPath, input);
    },
    writeMessage: ({ filePath, foundLines }) => (filePath === undefined ? undefined : [filePath, ...foundLines.map(formatFoundLine)].join("\n")),
    takeAnswer: (input, { answer, line, rule, reason }) => ({ isRefuted: answer === REFUTED, line: formatOneLine(line), rule: formatOneLine(rule), reason: formatOneLine(reason) }),
  };
}

function formatAttempt({ resultId, isRefuted, line, rule, reason }, number, foundLines) {
  const refutation = `Refutation: ${[number, isRefuted ? REFUTED : NOT_REFUTED, line, rule || NO_RULE, reason].join(FIELD_SEPARATOR)}`;
  return [refutation, ...(foundLines.get(resultId) ?? []).map(found => `${formatFoundLine(found)}${FIELD_SEPARATOR}possible finding ${number}`)];
}

const listResultsOfTheList = ({ findings, coveredPaths }) => [...findings, ...coveredPaths];

// A combine names its checks by their codes, such as S2. The engine can hold the findings of 1 code under several of its checks, so the combine names its members.
function listMembersOfTheCombine({ resultId, checks = [] }, handOff, findings) {
  const readCode = id => handOff.findFinding(id)?.checkId;
  const codes = [readCode(resultId), ...checks.map(check => findCheckWords(check)?.id ?? check)];
  return findings.map(({ id }) => id).filter(id => codes.includes(readCode(id)));
}

function createVerifierSlot(readHandOff) {
  return {
    groupResults: input => cutTheLists(readHandOff(input).groups.map(group => group.findings.map(({ id }) => id)), listResultsOfTheList(input)),
    writeFile: input => {
      const handOff = readHandOff(input);
      if (input.coveredPaths.length > 0) return handOff.writeCoveredPathFile(input.coveredPaths[0], input);

      const group = handOff.findGroupOf(input.findings[0].id);
      return group === undefined ? undefined : handOff.writeVerifierFile(group, input);
    },
    writeMessage: input => {
      const { filePath, attempts, foundLinesByResultIdMap } = input;
      if (filePath === undefined || !attempts.some(({ isRefuted }) => isRefuted)) return undefined;

      const handOff = readHandOff(input);
      const ordered = attempts.toSorted((left, right) => handOff.compareInTheOrderOfTheVerifier(left.resultId, right.resultId));
      const neededNumbers = ordered.filter(({ isRefuted }) => isRefuted).map(({ resultId }) => handOff.readNumber(resultId));
      return [filePath, ...ordered.flatMap(attempt => formatAttempt(attempt, handOff.readNumber(attempt.resultId), foundLinesByResultIdMap)), `Verdicts needed: ${neededNumbers.join(", ")}`].join("\n");
    },
    takeAnswer: (input, { verdicts }) => {
      const handOff = readHandOff(input);
      const idByNumberMap = new Map(listResultsOfTheList(input).map(({ id }) => [handOff.readNumber(id), id]));
      return verdicts.map(verdict => {
        const { possibleFinding, decision, confidence, fact, whatWouldConfirm, inChange, checks, summary } = verdict;
        const resultId = idByNumberMap.get(possibleFinding) ?? createIdOfAnUnknownNumber(possibleFinding);
        const memberIds = decision === VerdictRuling.COMBINE ? listMembersOfTheCombine({ resultId, checks }, handOff, input.findings) : undefined;
        return { resultId, ruling: decision, fact, confidence, whatWouldConfirm, inChange, checkIds: checks, memberIds, summary };
      });
    },
  };
}

function createSlot(role, functionsOfTheSlot) {
  const { question, agent, model, effort, answerSchema } = getAgentOfTheReview(role);
  return Object.freeze({ ask: question, agent, model, effort, answerSchema, ...functionsOfTheSlot });
}

// The 3 slots of the second look of the code review. readHandOff(input) gives what they read of the run.
export function createSlotsOfTheSecondLook(readHandOff) {
  return Object.freeze({
    answerQuestions: createSlot("answer-finder", createAnswerFinderSlot(readHandOff)),
    refute: createSlot("refuter", createRefuterSlot(readHandOff)),
    verify: createSlot("verifier", createVerifierSlot(readHandOff)),
  });
}
