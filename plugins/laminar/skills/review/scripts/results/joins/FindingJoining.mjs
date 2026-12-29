import { JudgedRecords } from "../JudgedRecords.mjs";
import { JoinedFindings } from "./JoinedFindings.mjs";
import { joinFindingsThatShareACitation, sharesTheProblem } from "./CitationJoining.mjs";
import { joinFindingsOfOneKeeper } from "./KeeperJoining.mjs";

function takeQuestionsIntoFailures(questions, failures, joinedFindings, joiningCheckIds) {
  return questions.filter(question => {
    const failureOfItsProblem = failures.find(failure => sharesTheProblem(question, failure, joiningCheckIds));
    if (failureOfItsProblem === undefined) return true;

    joinedFindings.takeIn(question, failureOfItsProblem);
    return false;
  });
}

export function joinFindings(findings, { joiningCheckIds, indexedFile, unsent, judgedRecords = new JudgedRecords(indexedFile, { unsent }), sourcePaths, createNextId }) {
  const joinedFindings = new JoinedFindings(findings, { indexedFile, judgedRecords, createNextId });
  const failuresOfTheKeepers = joinFindingsOfOneKeeper(findings.filter(finding => !finding.isAQuestion()), joinedFindings, sourcePaths);
  const questionsOfTheKeepers = joinFindingsOfOneKeeper(findings.filter(finding => finding.isAQuestion()), joinedFindings, sourcePaths);

  const failures = joinFindingsThatShareACitation(failuresOfTheKeepers, joinedFindings, { joiningCheckIds, sourcePaths });
  const openQuestions = takeQuestionsIntoFailures(questionsOfTheKeepers, failures, joinedFindings, joiningCheckIds);
  joinFindingsThatShareACitation(openQuestions, joinedFindings, { joiningCheckIds, sourcePaths });

  return { findingByIdMap: joinedFindings.findingByIdMap, joinedFindings: joinedFindings.listJoinedFindings() };
}
