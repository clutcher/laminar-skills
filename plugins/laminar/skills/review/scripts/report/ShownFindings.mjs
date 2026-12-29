import { CheckState } from "../checks/check-result/CheckState.mjs";
import { Evidence, EvidenceForm } from "./Evidence.mjs";
import { capitalize, formatLineNumbers, mergeIntoLineRanges } from "./LineNumbers.mjs";
import { cutToTheFirstWords } from "./QuotedWords.mjs";

const PLACE_MARK = "\u0000";

const MARKED_PLACES = new RegExp(`${PLACE_MARK}[^${PLACE_MARK}]*${PLACE_MARK}(?:(?:, | and )${PLACE_MARK}[^${PLACE_MARK}]*${PLACE_MARK})*`, "g");

const QUOTE = /"([^"]+)"/g;

const compareByLine = (left, right) => left.fromLine - right.fromLine || left.toLine - right.toLine;

const removeEndMarks = text => text.trim().replace(/[.!?]+$/, "");

const removePlaceMarks = text => text.replaceAll(PLACE_MARK, "");

const createQuotesOfTheTexts = texts => texts.flatMap(text => [`"${text}"`, `"${removeEndMarks(text)}"`]);

const cutTheOtherQuotes = (sentence, keptQuotes = []) => sentence.replace(QUOTE, (quote, text) => (keptQuotes.includes(quote) ? quote : `"${cutToTheFirstWords(text)}"`));

const startsASentence = (text, offset) => offset === 0 || /[.!?] $/.test(text.slice(0, offset));

function nameTheLinesOfTheQuotes(sentence, evidence) {
  const placesNamedByTheirLines = evidence.filter(({ standsBesideOtherTexts }) => !standsBesideOtherTexts);
  const quotesBesideOtherTexts = evidence.filter(({ standsBesideOtherTexts }) => standsBesideOtherTexts).flatMap(({ texts }) => createQuotesOfTheTexts(texts).map(removePlaceMarks));
  const evidenceByQuoteMap = new Map(placesNamedByTheirLines.flatMap(place => createQuotesOfTheTexts(place.texts).map(quote => [removePlaceMarks(quote), place])));
  const quotes = [...evidenceByQuoteMap.keys()].sort((left, right) => right.length - left.length);
  const markedSentence = quotes.reduce((text, quote) => text.replaceAll(quote, `${PLACE_MARK}${evidence.indexOf(evidenceByQuoteMap.get(quote))}${PLACE_MARK}`), removePlaceMarks(sentence));
  return cutTheOtherQuotes(markedSentence, quotesBesideOtherTexts).replace(MARKED_PLACES, (marks, offset, text) => {
    const places = marks.match(/\d+/g).map(index => evidence[Number(index)]);
    const lineNumbers = formatLineNumbers(mergeIntoLineRanges(places.sort(compareByLine)));
    return startsASentence(text, offset) ? capitalize(lineNumbers) : lineNumbers;
  });
}

function findEvidenceForm({ lines, shownEvidence }) {
  if (lines !== undefined) return EvidenceForm.LINES_OF_THE_FINDING;
  return shownEvidence?.byLineNumberAlone ? EvidenceForm.LINE_NUMBERS : EvidenceForm.QUOTE;
}

function createSentence(finding, evidence) {
  if (finding.lines !== undefined) return undefined;
  return finding.shownEvidence?.sentence ?? nameTheLinesOfTheQuotes(finding.claim, evidence);
}

export class ShownFindings {
  constructor(abstractionsFile, sourceTextByPathMap, abstractionPaths, checks) {
    this.evidence = new Evidence(abstractionsFile, sourceTextByPathMap);
    this.abstractionPaths = abstractionPaths;
    this.checkByIdMap = new Map(checks.map(check => [check.id, check]));
  }

  createShownFinding(finding) {
    const { checkId, checkIds, undecidedCheckIds, failure, lines, shownEvidence, state, confidence, whatWouldConfirm, reportedAt: { recordId, shownName } } = finding;
    const evidenceForm = findEvidenceForm(finding);
    const evidence = this.listEvidenceOrTheName(finding).map(place => ({ ...place, evidenceForm }));
    return {
      abstractionId: recordId,
      checkId,
      failure,
      check: this.checkByIdMap.get(checkId),
      isAQuestion: state === CheckState.TO_CONSIDER,
      name: recordId === undefined ? shownName : this.abstractionPaths.readNameOfTheAbstraction(recordId),
      pathAround: this.abstractionPaths.createPathAround(recordId),
      confidence,
      whatWouldConfirm,
      checkIds,
      undecidedCheckIds,
      sentence: createSentence(finding, evidence),
      lines: lines?.map(line => ({ ...line, text: cutTheOtherQuotes(line.text) })),
      evidence,
      rank: shownEvidence?.rank,
    };
  }

  listEvidenceOrTheName(finding) {
    const { reportedAt: { recordId, shownName, place }, joinedRecordIds, shownEvidence, citations } = finding;
    const evidence = this.evidence.listEvidenceOfTheCitations({ recordId, joinedRecordIds, citations: shownEvidence?.citations ?? citations });
    if (evidence.length > 0) return evidence;
    if (recordId === undefined) return [this.evidence.createEvidence({ ...place, toLine: place.toLine ?? place.fromLine }, [{ text: shownName, sourceText: shownName }])];

    const { name, placeByTextFieldNameMap } = this.evidence.readFields(recordId);
    return [this.evidence.createEvidence(placeByTextFieldNameMap.name, [{ text: name, sourceText: name }])];
  }
}
