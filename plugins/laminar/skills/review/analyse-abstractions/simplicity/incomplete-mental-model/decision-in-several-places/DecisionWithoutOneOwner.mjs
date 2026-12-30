import { formatNames } from "../../../../scripts/collections/NameList.mjs";

const LEADING_ARTICLE = /^(?:an?|the)\s+/i;

export const Verdict = Object.freeze({
  REPEATS: "repeats",
  CONTRADICTS: "contradicts",
  NEITHER: "neither",
});

export const Tells = Object.freeze({
  RULE: "rule",
  OPTION: "option",
  TODAY: "today",
  EVENT: "event",
  ONCE: "once",
});

const WHAT_HOLDS_OVER_TIME = Object.freeze([Tells.RULE, Tells.TODAY]);

export function listNumbersWithAVerdict(repeatsOrContradicts, wantedVerdicts) {
  const places = repeatsOrContradicts?.places ?? [];
  return [...new Set(places.filter(({ verdict }) => wantedVerdicts.includes(verdict)).map(({ place }) => place))];
}

const Agreement = Object.freeze({
  AGREES: "agrees",
  DISAGREES: "disagrees",
  UNANSWERED: "unanswered",
});

const RankInTheReport = Object.freeze({ CONTRADICTION: 0, REPEATED_DECISION: 1 });

export const namesSeveralPossibleDeciders = ({ possibleDecidersInTheDecision, partsAndWholes }) => listNamesThatAreNoWholeOfAnother(possibleDecidersInTheDecision, partsAndWholes).length > 1;

export function findDecisionWithoutOneOwner(answers, fields, findTheOtherSide) {
  const isAnythingToCount = answers.repeatsOrContradicts !== undefined || answers.whoDecidesItHere !== undefined;
  const decisionOfThePlaces = isAnythingToCount ? findDecisionOfThePlaces(answers, fields, findTheOtherSide) : undefined;
  const differingChecks = listDifferingChecks(answers);
  if (differingChecks.length === 0) return decisionOfThePlaces;
  return addTheDifferingChecks(decisionOfThePlaces, differingChecks, fields);
}

function findDecisionOfThePlaces(answers, fields, findTheOtherSide) {
  const places = listPlacesOverTime(answers, fields, findTheOtherSide);
  const agreedPlaces = places.filter(({ agreement }) => agreement === Agreement.AGREES);
  const decisionOfTheAgreedPlaces = findPlacesWithoutOneOwner(agreedPlaces, answers, fields);
  if (decisionOfTheAgreedPlaces?.why !== undefined) return decisionOfTheAgreedPlaces;

  const possiblePlaces = places.filter(({ agreement }) => agreement !== Agreement.DISAGREES);
  const possibleDecision = findPlacesWithoutOneOwner(possiblePlaces, answers, fields);
  const citedPlaces = possiblePlaces.filter(({ number }) => possibleDecision?.cites.otherDecisions?.includes(number));
  const unansweredPlaces = citedPlaces.filter(({ agreement }) => agreement === Agreement.UNANSWERED);
  if (unansweredPlaces.length === 0) return decisionOfTheAgreedPlaces;
  return { unansweredAbstractionIds: unansweredPlaces.map(({ number }) => fields.otherDecisions[number - 1].abstractionId) };
}

function listDifferingChecks({ whichTestsContradictIt, whatItGivesForEachTest, whatItTellsForTheChecks }) {
  if (whatItTellsForTheChecks?.tells !== Tells.RULE) return [];

  const checksWithAnotherResult = (whatItGivesForEachTest?.checks ?? []).filter(({ isAnotherResult }) => isAnotherResult).map(({ check }) => check);
  return (whichTestsContradictIt?.differing ?? []).filter(number => checksWithAnotherResult.includes(number));
}

function addTheDifferingChecks(decisionOfThePlaces, differingChecks, { checkingTexts }) {
  const quotedChecks = differingChecks.map(number => quoteStatement(checkingTexts[number - 1].text));
  const why = `A check in the text uses another answer than the rule that it checks: ${formatNames(quotedChecks)}.`;
  const isAFindingOfThePlaces = decisionOfThePlaces?.why !== undefined;
  const shown = { rank: RankInTheReport.CONTRADICTION };
  if (!isAFindingOfThePlaces) return { why, cites: { decision: [1], checkingTexts: differingChecks }, shown };
  return { why: `${decisionOfThePlaces.why} ${why}`, cites: { ...decisionOfThePlaces.cites, checkingTexts: differingChecks }, shown };
}

function findPlacesWithoutOneOwner(places, answers, fields) {
  const listNumbersOfTheVerdict = wantedVerdict => places.filter(({ verdict }) => verdict === wantedVerdict).map(({ number }) => number);
  const repeating = listNumbersOfTheVerdict(Verdict.REPEATS);
  const contradicting = listNumbersOfTheVerdict(Verdict.CONTRADICTS);

  const deciderNames = listNamesThatAreNoWholeOfAnother(listStatedNames([...listDecidersHere(answers), ...listDecidersOfThePlaces(answers.whoDecidesIt, repeating)]), fields.partsAndWholes);
  const areSeveralThings = deciderNames.length > 1 && holdsTwoThings(deciderNames, fields.possiblePairs);
  const isStatedInSeveralPlaces = repeating.length > 0;
  const hasSeveralDeciders = areSeveralThings && isStatedInSeveralPlaces;
  const sentences = [
    ...(hasSeveralDeciders ? [`${formatNames(deciderNames)} each decide on their own what this rule says: ${quoteStatement(fields.decision)}. A change of 1 leaves the others as they are.`] : []),
    ...(contradicting.length > 0 ? [`The text answers 1 question in different ways: ${formatNames(listQuotedDecisions(contradicting, fields))}.`] : []),
  ];
  if (sentences.length > 0) {
    const citedNumbers = [...(hasSeveralDeciders ? repeating : []), ...contradicting].sort((left, right) => left - right);
    const rank = contradicting.length > 0 ? RankInTheReport.CONTRADICTION : RankInTheReport.REPEATED_DECISION;
    return { why: sentences.join(" "), cites: createCitesOfThePlaces(citedNumbers), shown: { rank } };
  }

  if (deciderNames.length < 2) return undefined;
  const createQuestion = areSeveralThings ? createQuestionOnDecidingTogether : createQuestionOnThePair;
  return { consider: createQuestion(deciderNames, fields.decision), cites: createCitesOfThePlaces(repeating) };
}

const createCitesOfThePlaces = numbers => ({ decision: [1], ...(numbers.length === 0 ? {} : { otherDecisions: numbers }) });

function listQuotedDecisions(numbers, { decision, otherDecisions }) {
  const decisionsOfTheOtherPlaces = otherDecisions.filter(({ number }) => numbers.includes(number)).map(other => other.decision);
  return [decision, ...decisionsOfTheOtherPlaces].map(quoteStatement);
}

function listDecidersHere({ whoDecidesItHere, whatItTellsOfThePossibleDeciders }) {
  const holdsOverTime = WHAT_HOLDS_OVER_TIME.includes(whatItTellsOfThePossibleDeciders?.tells);
  return holdsOverTime ? (whoDecidesItHere?.here ?? []) : [];
}

function listDecidersOfThePlaces(whoDecidesIt, repeating) {
  if (repeating.length === 0 || whoDecidesIt === undefined) return [];
  return [...whoDecidesIt.here, ...whoDecidesIt.elsewhere.filter(({ place }) => repeating.includes(place))];
}

function listStatedNames(deciders) {
  const statedDeciders = deciders.filter(({ isNamed }) => isNamed);
  const names = statedDeciders.map(({ who }) => who.trim().replace(LEADING_ARTICLE, "")).filter(name => name !== "");
  const nameByLowercaseNameMap = new Map(names.map(name => [name.toLowerCase(), name]));
  return [...nameByLowercaseNameMap.values()];
}

function listNamesThatAreNoWholeOfAnother(names, partsAndWholes) {
  const createComparedName = name => name.replace(LEADING_ARTICLE, "").toLowerCase();
  const isAPartOf = (part, whole) => partsAndWholes.some(([statedPart, statedWhole]) => statedPart === createComparedName(part) && statedWhole === createComparedName(whole));
  return names.filter(name => !names.some(other => createComparedName(other) !== createComparedName(name) && isAPartOf(other, name)));
}

function holdsTwoThings(names, possiblePairs) {
  return names.some((name, index) => names.slice(index + 1).some(otherName => !isAPossiblePair(name, otherName, possiblePairs)));
}

function isAPossiblePair(name, otherName, possiblePairs) {
  const listComparedNames = names => names.map(each => each.replace(LEADING_ARTICLE, "").toLowerCase());
  const [comparedName, otherComparedName] = listComparedNames([name, otherName]);
  return possiblePairs.map(listComparedNames).some(pair => pair.includes(comparedName) && pair.includes(otherComparedName));
}

function createQuestionOnThePair(names, decision) {
  return `The text names ${formatNames(names)}. Are they 1 thing? If they are ${names.length}, each decides on its own what this rule says: ${quoteStatement(decision)}.`;
}

function createQuestionOnDecidingTogether(names, decision) {
  return `1 sentence names ${formatNames(names)}: ${quoteStatement(decision)}. Do they decide this together, or does each decide it on its own?`;
}

function quoteStatement(decision) {
  return `"${removeEndMarks(decision)}"`;
}

function removeEndMarks(text) {
  return text.trim().replace(/[.!?]+$/, "");
}

function listPlacesOverTime(answers, fields, findTheOtherSide) {
  const tells = answers.whatItTells?.tells;
  if (!WHAT_HOLDS_OVER_TIME.includes(tells)) return [];

  return [Verdict.REPEATS, Verdict.CONTRADICTS].flatMap(verdict => listPlacesWithTheVerdict(answers, verdict).filter(number => isAnAnswerToCompare(number, fields)).map(number => {
    const otherSide = findTheOtherSide(fields.otherDecisions[number - 1].abstractionId);
    return { number, verdict, agreement: findAgreement(otherSide, { tells, verdict, abstractionId: fields.abstractionId }) };
  }));
}

function listPlacesWithTheVerdict({ whereElseItIsDecided, repeatsOrContradicts, whetherBothCanHold }, verdict) {
  const numbers = listNumbersWithAVerdict(repeatsOrContradicts, [verdict]).filter(number => whereElseItIsDecided.samePoint.includes(number));
  if (verdict === Verdict.REPEATS) return numbers;
  return numbers.filter(number => whetherBothCanHold?.places.some(({ place, canBothHold }) => place === number && !canBothHold));
}

const isAnAnswerToCompare = (number, { otherDecisions }) => !otherDecisions[number - 1].isInAnotherCellOfTheRow;

function findAgreement(otherSide, { tells, verdict, abstractionId }) {
  const isOutsideTheRun = otherSide === undefined;
  if (isOutsideTheRun) return Agreement.AGREES;

  const { answers, fields, unansweredStepNames = [] } = otherSide;
  const number = fields.otherDecisions.find(other => other.abstractionId === abstractionId)?.number;
  const agreesInEachStepMap = {
    whatItTells: () => answers.whatItTells?.tells === tells,
    whereElseItIsDecided: () => answers.whereElseItIsDecided?.samePoint.includes(number),
    repeatsOrContradicts: () => listNumbersWithAVerdict(answers.repeatsOrContradicts, [verdict]).includes(number),
    ...(verdict === Verdict.CONTRADICTS ? { whetherBothCanHold: () => answers.whetherBothCanHold?.places.some(({ place, canBothHold }) => place === number && !canBothHold) } : {}),
  };
  const stepNamesThatDoNotAgree = Object.keys(agreesInEachStepMap).filter(stepName => !agreesInEachStepMap[stepName]());
  if (stepNamesThatDoNotAgree.length === 0) return Agreement.AGREES;
  return stepNamesThatDoNotAgree.every(stepName => unansweredStepNames.includes(stepName)) ? Agreement.UNANSWERED : Agreement.DISAGREES;
}
