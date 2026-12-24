import { isOwnCodeAt, isTestPath, readOwnSpans, doesSpanHoldLine, CHANGE_KINDS, Scale, PUBLIC_CHANGE_KINDS, PublicChangeKinds } from "../../../code/index.mjs";
import { METHOD_MARK, buildPlaceKey, AbstractionsAtPlaces, stripLeadingDotSlash } from "../abstractions/AbstractionsAtPlaces.mjs";
import { PreparedRun } from "../PreparedRun.mjs";
import { listPlacesShownInSections, readSliceSections, SAME_WORD_TYPES } from "../../prepare/formats/SliceFormat.mjs";
import { JudgeReturn } from "./JudgeReturn.mjs";

export const buildPossibleFindingId = (codeUnderReviewId, check) => `${codeUnderReviewId}|${check}`;

const TEST_PLAN_TRACK = "TEST_PLAN";

const IO_PATHS_TRACK = "IO_PATHS";

const DESIGN_TRACK = "DESIGN";

const ENTRY_BOUNDARY_TRACK = "ENTRY_BOUNDARY";

const TRACKS_PLACED_BY_THE_ABSTRACTION_PLACE = new Set([TEST_PLAN_TRACK, IO_PATHS_TRACK, DESIGN_TRACK, ENTRY_BOUNDARY_TRACK]);

export const isOnTheTestPlan = possibleFinding => possibleFinding.track === TEST_PLAN_TRACK;

export const isOnTheIoPaths = possibleFinding => possibleFinding.track === IO_PATHS_TRACK;

const isRaisedByTheScript = possibleFinding => possibleFinding.scriptRaised === true;

export const isPlacedByItsAbstractionPlace = possibleFinding => TRACKS_PLACED_BY_THE_ABSTRACTION_PLACE.has(possibleFinding.track) && !isRaisedByTheScript(possibleFinding);

export const isOnAnEntryBoundary = possibleFinding => possibleFinding.track === ENTRY_BOUNDARY_TRACK;

export const isInTheChange = possibleFinding => possibleFinding.inChange !== false;

const listEvidenceLines = named => [].concat(named.lines || named.line || []).map(Number).filter(line => line > 0);

const doesEvidenceMeetTheChange = (finding, changedLines) => (finding.evidence || [])
  .some(named => named.file && changedLines.meetsTheChange(stripLeadingDotSlash(named.file), listEvidenceLines(named)));

const readTheFirstLine = abstraction => (abstraction.lines || {}).from || 0;

const isCreatedSinceTheKindBase = (abstraction, publicChangeKinds) => publicChangeKinds
  .readKindAtTheScale(abstraction.scale, abstraction.path, readTheFirstLine(abstraction)) === PUBLIC_CHANGE_KINDS.CREATED;

const isCreatedInTheChange = (abstraction, publicChangeKinds) => publicChangeKinds.namesAKindBase()
  ? isCreatedSinceTheKindBase(abstraction, publicChangeKinds)
  : abstraction.changeKind === CHANGE_KINDS.CREATED;

const indexTheAbstractionsJudged = codeUnderReview => {
  const abstractionByCodeUnderReviewIdMap = new Map(codeUnderReview.map(abstraction => [abstraction.id, abstraction]));
  return finding => abstractionByCodeUnderReviewIdMap.get(finding.codeUnderReviewId);
};

const isMarkedExistingCodeByTheJudge = finding => finding.inChange === false;

const isMarkedInTheChangeByTheJudge = finding => finding.inChange === true;

const KINDS_OF_A_FILE_ADDED_OR_MOVED_IN = new Set([PUBLIC_CHANGE_KINDS.CREATED, PUBLIC_CHANGE_KINDS.MOVED]);

const isAKindOfAFileAddedOrMovedIn = publicChangeKind => KINDS_OF_A_FILE_ADDED_OR_MOVED_IN.has(publicChangeKind);

const listThePathsOfTheEvidenceFile = (module, file, changedLines) => [file, `${module.path}/${file}`, ...changedLines.listThePathsEndingIn(module.path, file)];

const isTheEvidenceFileAddedOrMovedIn = (module, file, changedLines, publicChangeKinds) => isAKindOfAFileAddedOrMovedIn(publicChangeKinds.readKindOfTheChildOfTheFolder(module.path, file))
  || listThePathsOfTheEvidenceFile(module, file, changedLines).some(filePath => isAKindOfAFileAddedOrMovedIn(publicChangeKinds.readKindOfTheFile(filePath)) || changedLines.isAdded(filePath));

const doesAnEvidenceLineOfTheFileChange = (module, file, lines, changedLines) => lines.length > 0
  && listThePathsOfTheEvidenceFile(module, file, changedLines).some(filePath => changedLines.meetsTheChange(filePath, lines));

const doesTheEvidenceFileMeetTheChange = (module, named, changedLines, publicChangeKinds) => {
  const file = stripLeadingDotSlash(named.file);
  return isTheEvidenceFileAddedOrMovedIn(module, file, changedLines, publicChangeKinds)
    || doesAnEvidenceLineOfTheFileChange(module, file, listEvidenceLines(named), changedLines);
};

const BELONGING_ANSWER_FORM = /^\s*([^\s:(]+\(.*?\)|\S+?)\s*:\s*(.*)$/s;

const YES_ANSWER = /^yes\b/i;

const PLACE_NAMED_BY_AN_ANSWER = /^(?:other place|detail of)\s+(\S+)/i;

const stripTheMarksAroundTheName = named => named.replace(/^[("'`]+/, "").replace(/[)"'`,;:.]+$/, "").replace(/\/+$/, "");

const parseTheAnswer = belongingAnswer => (typeof belongingAnswer === "string" ? BELONGING_ANSWER_FORM.exec(belongingAnswer) : null);

export const listDetailsNamedByTheAnswers = finding => [].concat(finding.belongingAnswers || [])
  .map(parseTheAnswer)
  .filter(answered => answered && !YES_ANSWER.test(answered[2]))
  .map(answered => stripTheMarksAroundTheName(answered[1]))
  .filter(Boolean);

const listThePathsNamedByTheAnswer = belongingAnswer => {
  const answered = parseTheAnswer(belongingAnswer);
  if (!answered || YES_ANSWER.test(answered[2])) return [];
  const place = PLACE_NAMED_BY_AN_ANSWER.exec(answered[2]);
  return [answered[1], ...(place ? [place[1]] : [])].map(stripTheMarksAroundTheName).filter(Boolean);
};

const listThePathsTheAnswerCanName = (module, named, changedLines, publicChangeKinds) => [
  named,
  `${module.path}/${named}`,
  ...publicChangeKinds.listThePathsEndingIn(named),
  ...changedLines.listThePathsEndingIn(module.path, named),
];

const isAddedMovedInOrTakenAway = (listedPath, changedLines, publicChangeKinds) => isAKindOfAFileAddedOrMovedIn(publicChangeKinds.readKindOfTheFile(listedPath))
  || publicChangeKinds.readKindOfTheFolder(listedPath) === PUBLIC_CHANGE_KINDS.CREATED
  || publicChangeKinds.isTakenAway(listedPath)
  || changedLines.isAdded(listedPath);

const doesTheAnswerNameAChildTheChangeAddedOrTookAway = (module, belongingAnswer, changedLines, publicChangeKinds) => listThePathsNamedByTheAnswer(belongingAnswer)
  .some(named => listThePathsTheAnswerCanName(module, named, changedLines, publicChangeKinds).some(listedPath => isAddedMovedInOrTakenAway(listedPath, changedLines, publicChangeKinds)));

const isAModule = abstraction => Boolean(abstraction) && abstraction.scale === Scale.MODULE.name;

const isTheModuleFindingInTheChange = (finding, module, changedLines, publicChangeKinds) => (finding.evidence || [])
  .some(named => named.file && doesTheEvidenceFileMeetTheChange(module, named, changedLines, publicChangeKinds))
  || [].concat(finding.belongingAnswers || []).some(belongingAnswer => doesTheAnswerNameAChildTheChangeAddedOrTookAway(module, belongingAnswer, changedLines, publicChangeKinds));

const isTheFindingInTheChange = (finding, abstraction, changedLines, publicChangeKinds) => {
  if (isMarkedInTheChangeByTheJudge(finding)) return true;
  if (abstraction && isCreatedInTheChange(abstraction, publicChangeKinds) && !isMarkedExistingCodeByTheJudge(finding)) return true;
  return doesEvidenceMeetTheChange(finding, changedLines);
};

const NO_PUBLIC_CHANGE_KINDS = new PublicChangeKinds();

const markTheFinding = (finding, abstraction, changedLines, publicChangeKinds) => {
  if (isAModule(abstraction)) return { ...finding, inChange: isTheModuleFindingInTheChange(finding, abstraction, changedLines, publicChangeKinds) };
  if (changedLines.holdsAnyChange()) return { ...finding, inChange: isTheFindingInTheChange(finding, abstraction, changedLines, publicChangeKinds) };
  return publicChangeKinds.namesAKindBase() ? { ...finding, inChange: isMarkedInTheChangeByTheJudge(finding) } : finding;
};

const canMarkAnyFinding = (changedLines, publicChangeKinds) => changedLines.holdsAnyChange() || publicChangeKinds.holdsAnyKind() || publicChangeKinds.namesAKindBase();

const markInTheChange = finding => ({ ...finding, inChange: true });

export const markTheFindingsInTheChange = (findings, changedLines, codeUnderReview = [], publicChangeKinds = NO_PUBLIC_CHANGE_KINDS, { isAShapeRun = false } = {}) => {
  if (isAShapeRun) return findings.map(markInTheChange);
  if (!canMarkAnyFinding(changedLines, publicChangeKinds)) return findings;
  const findTheAbstractionJudged = indexTheAbstractionsJudged(codeUnderReview);
  return findings.map(finding => markTheFinding(finding, findTheAbstractionJudged(finding), changedLines, publicChangeKinds));
};

export const buildPlaceAndFirstOwnLineKey = finding => `${buildPlaceKey(finding)}::${finding.ownLines ? finding.ownLines.from : ""}`;

const COVERED = "covered";

const THE_CHECK_A_COVERED_PATH_ANSWERS = "CD4";

const isAboutTheEntryMethod = possibleFinding => possibleFinding.check === THE_CHECK_A_COVERED_PATH_ANSWERS;

const NO_ABSTRACTION = Object.freeze({ path: "", lines: null, displayName: "", name: "", enclosing: "", usedIn: "", scale: "", track: "", judgeType: "", isTest: false });

const collectLinesOfTheSameWordTypes = codeUnderReview => new Set(listPlacesShownInSections(codeUnderReview.path, readSliceSections(codeUnderReview).filter(section => section.section === SAME_WORD_TYPES))
  .filter(place => stripLeadingDotSlash(place.file) === stripLeadingDotSlash(codeUnderReview.path))
  .map(place => place.line));

const findFirstQuotedLine = (finding, file, contextLines) => {
  for (const named of finding.evidence || []) {
    if (named.file && stripLeadingDotSlash(named.file) !== stripLeadingDotSlash(file)) continue;
    for (const line of [].concat(named.lines || named.line || [])) if (line && !contextLines.has(Number(line))) return Number(line);
  }
  return 0;
};

const readDeclaredLine = abstraction => (abstraction.lines || {}).from || 0;

const buildPlace = (finding, abstraction) => ({
  file: abstraction.path || "",
  line: findFirstQuotedLine(finding, abstraction.path, collectLinesOfTheSameWordTypes(abstraction)) || readDeclaredLine(abstraction),
});

const findFirstLine = place => [].concat(place.lines || place.line || [])
  .map(Number).filter(line => line > 0).sort((left, right) => left - right)[0] || 0;

const isItsOwnCode = (place, abstraction) => isOwnCodeAt(
  { path: stripLeadingDotSlash(place.file), line: findFirstLine(place) },
  stripLeadingDotSlash(abstraction.path),
  readOwnSpans({ lines: abstraction.lines }),
);

const isTheAbstractionItself = (place, abstraction) => place.file === stripLeadingDotSlash(abstraction.path)
  && place.displayName === abstraction.displayName;

export const findSameDecisionPlacesOutsideItsOwnCode = possibleFinding => (possibleFinding.places || [])
  .filter(place => place.sameDecision === true && !isItsOwnCode(place, { path: possibleFinding.file, lines: possibleFinding.ownLines }));

const buildAbstractionFieldsOfDisplayName = (displayName, scale) => {
  const text = String(displayName || "");
  const mark = text.indexOf(METHOD_MARK);
  return {
    scale,
    name: mark < 0 ? text : text.slice(mark + 1),
    displayName: text,
    enclosing: mark < 0 ? "" : text.slice(0, mark),
    usedIn: "",
  };
};

const takeNextOrder = (orders, codeUnderReviewId) => {
  const order = (orders.get(codeUnderReviewId) || 0) + 1;
  orders.set(codeUnderReviewId, order);
  return order;
};

const findQuotedLinesInFile = (finding, file) => (finding.evidence || [])
  .filter(named => stripLeadingDotSlash(named.file) === stripLeadingDotSlash(file))
  .flatMap(named => [].concat(named.lines || named.line || []))
  .map(Number);

const findFieldOfTheFinding = (finding, codeUnderReview) => {
  const fields = codeUnderReview.fields || [];
  const quoted = findQuotedLinesInFile(finding, codeUnderReview.path);
  return fields.find(field => field.name === finding.field)
    || fields.find(field => quoted.some(line => doesSpanHoldLine(field.lines, line)))
    || null;
};

const readAbstractionOfTheFinding = (finding, codeUnderReview) => {
  const field = findFieldOfTheFinding(finding, codeUnderReview);
  return field ? { ...codeUnderReview, name: field.name, displayName: field.displayName, lines: field.lines } : codeUnderReview;
};

const readTheRelationOf = codeUnderReview => (codeUnderReview.relation ? { relation: codeUnderReview.relation } : {});

const findFirstEvidencePlace = finding => {
  const named = (finding.evidence || []).find(each => each.file) || {};
  return { file: finding.file || named.file || "", line: finding.line || listEvidenceLines(named)[0] || 0 };
};

const buildAbstractionFields = abstraction => ({
  scale: abstraction.scale,
  name: abstraction.name,
  displayName: abstraction.displayName,
  enclosing: abstraction.enclosing,
  usedIn: abstraction.usedIn || "",
});

export class PossibleFindings {
  constructor(runFolder, files) {
    const given = files || {};
    this.preparedRun = new PreparedRun(runFolder);
    this.judgeReturn = JudgeReturn.readFrom(given.findings);
    this.places = new AbstractionsAtPlaces(runFolder, this.preparedRun.repository, this.preparedRun.abstractionsOfTheChange);
  }

  splitTheJudgeFindingsByTheirCodeUnderReview() {
    const kept = [];
    const withNoCodeUnderReview = [];
    for (const finding of this.judgeReturn.listFindings()) {
      if (this.preparedRun.findCodeUnderReview(finding.codeUnderReviewId)) kept.push(finding);
      else withNoCodeUnderReview.push({ ...finding, ...findFirstEvidencePlace(finding) });
    }
    return { kept, withNoCodeUnderReview };
  }

  findSameDecisionPlaces(finding, abstraction) {
    const placesByKeyMap = new Map();
    for (const place of finding.places || []) {
      if (place.sameDecision !== true || isItsOwnCode(place, abstraction)) continue;
      const referenced = this.places.resolveReferencedPlaceAt(place.file, findFirstLine(place));
      const key = buildPlaceKey(referenced);
      if (!isTheAbstractionItself(referenced, abstraction) && !placesByKeyMap.has(key)) placesByKeyMap.set(key, referenced);
    }
    return [...placesByKeyMap.values()];
  }

  pointAtTheEntryMethod(possibleFinding) {
    const abstractionPlace = possibleFinding.abstractionPlace;
    const method = abstractionPlace && abstractionPlace.file ? this.preparedRun.findEntryMethodOfTheClassAt(stripLeadingDotSlash(abstractionPlace.file), Number(abstractionPlace.line) || 0) : null;
    return method ? { ...possibleFinding, abstractionPlace: { ...abstractionPlace, ...method } } : possibleFinding;
  }

  addTheAbstractionPlace(possibleFinding) {
    const places = this.places.resolveReferencedPlaces(possibleFinding);
    const abstractionPlace = places.abstractionPlace || { file: "", line: 0, displayName: "" };
    const scale = this.places.readScaleAt(abstractionPlace.file, abstractionPlace.line, abstractionPlace.displayName);
    return {
      ...possibleFinding,
      ...places,
      file: abstractionPlace.file,
      line: abstractionPlace.line,
      abstraction: buildAbstractionFieldsOfDisplayName(abstractionPlace.displayName, scale),
      displayName: abstractionPlace.displayName,
      scale,
      isTest: isTestPath(abstractionPlace.file),
    };
  }

  buildPossibleFindingOfAnAbstraction(finding, codeUnderReview) {
    const judged = readAbstractionOfTheFinding(finding, codeUnderReview);
    return {
      ...finding,
      ...(finding.places ? { alsoAt: this.findSameDecisionPlaces(finding, codeUnderReview) } : {}),
      ...buildPlace(finding, judged),
      possibleFindingId: buildPossibleFindingId(finding.codeUnderReviewId, finding.check),
      abstraction: buildAbstractionFields(judged),
      displayName: judged.displayName,
      track: codeUnderReview.track,
      scale: codeUnderReview.scale,
      ownLines: codeUnderReview.lines || null,
      isTest: Boolean(codeUnderReview.isTest),
      judgeType: codeUnderReview.judgeType || "",
      ...readTheRelationOf(codeUnderReview),
    };
  }

  buildPossibleFindingAtTheAbstractionPlace(finding, codeUnderReview, order) {
    const pointedPossibleFinding = isAboutTheEntryMethod(finding) ? this.pointAtTheEntryMethod(finding) : finding;
    return this.addTheAbstractionPlace({
      ...pointedPossibleFinding,
      possibleFindingId: `${buildPossibleFindingId(finding.codeUnderReviewId, finding.check)}|${order}`,
      track: codeUnderReview.track,
      judgeType: codeUnderReview.judgeType || "",
      ...readTheRelationOf(codeUnderReview),
    });
  }

  buildThePossibleFindings(findings = this.judgeReturn.listFindings()) {
    const orderByCodeUnderReviewIdMap = new Map();
    return findings.map(finding => {
      const codeUnderReview = this.preparedRun.findCodeUnderReview(finding.codeUnderReviewId) || NO_ABSTRACTION;
      if (isPlacedByItsAbstractionPlace(codeUnderReview) && !isRaisedByTheScript(finding)) return this.buildPossibleFindingAtTheAbstractionPlace(finding, codeUnderReview, takeNextOrder(orderByCodeUnderReviewIdMap, finding.codeUnderReviewId));
      return this.buildPossibleFindingOfAnAbstraction(finding, codeUnderReview);
    });
  }

  listCoveredPaths() {
    const orderByCodeUnderReviewIdMap = new Map();
    return this.judgeReturn.listCoveredPaths().map(covered => {
      const codeUnderReview = this.preparedRun.findCodeUnderReview(covered.codeUnderReviewId) || NO_ABSTRACTION;
      return this.addTheAbstractionPlace({
        ...this.pointAtTheEntryMethod(covered),
        check: THE_CHECK_A_COVERED_PATH_ANSWERS,
        possibleFindingId: `${covered.codeUnderReviewId}|${COVERED}|${takeNextOrder(orderByCodeUnderReviewIdMap, covered.codeUnderReviewId)}`,
        track: codeUnderReview.track || TEST_PLAN_TRACK,
        judgeType: codeUnderReview.judgeType || "",
      });
    });
  }
}
