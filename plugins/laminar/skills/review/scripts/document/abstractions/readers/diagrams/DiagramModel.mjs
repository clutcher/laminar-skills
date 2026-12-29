import { RelationKind } from "../../../../abstractions/Abstraction.mjs";
import { listEndpointNames } from "../../../extract/EndpointName.mjs";
import { ReadingBuilder } from "../../reading/Reading.mjs";
import { addValuesOfAClosedSet } from "../ClosedSetValues.mjs";
import { NotReadReason, createStatedText } from "./DiagramLines.mjs";
import { OpenCalls } from "./OpenCalls.mjs";

export const ArrowKind = Object.freeze({
  ARROW: "arrow",
  OPEN: "open",
  MESSAGE: "message",
  DEPENDENCY: "dependency",
});

const KINDS_THAT_PLACE_NO_BOX = Object.freeze([ArrowKind.MESSAGE, ArrowKind.OPEN]);

const LINE_BREAK_MARKS_PATTERN = /\s*(?:(?:<br\s*\/?>|\\n)\s*)+/gi;

const WORD_OF_A_CLOSED_SET_PATTERN = /^enum(?:eration)?$/i;

const VALUE_OF_A_CLOSED_SET_PATTERN = /^[-+#~]?\s*([\p{L}\p{N}_][\p{L}\p{N}_ -]*?)\s*(?:[=(].*|,)?$/u;

const ENDPOINT_REASON = "endpoint in the words of an arrow";

const joinTheLinesOfTheLabel = text => text.replace(LINE_BREAK_MARKS_PATTERN, " ").trim();

function createNameOfTheLabel(label) {
  const text = joinTheLinesOfTheLabel(label.text);
  return text === "" ? label : { ...label, text };
}

export class DiagramModel {
  constructor(block, { isANameAlsoAnAlias = false } = {}) {
    this.block = block;
    this.isANameAlsoAnAlias = isANameAlsoAnAlias;
    this.boxes = new Map();
    this.members = [];
    this.arrows = [];
    this.returnMessages = [];
    this.wholes = [];
    this.scopes = [];
    this.openCalls = new OpenCalls();
    this.arrowReasonByLeftOutKeyMap = new Map();
    this.skippedLines = new Set();
    this.unreadLines = [];
    this.keyAwaitingItsBrace = undefined;
  }

  openBoundary(box) {
    this.openBoundaryOfTheBox(this.addBox(box));
  }

  openBoundaryOfTheBox(key) {
    this.boxes.get(key).isBoundary = true;
    this.scopes.push({ boundaryKey: key });
  }

  openFragment(branch) {
    this.scopes.push({ branch, isAFragment: true });
    this.openCalls.openFragment();
  }

  replaceBranch(branch) {
    const scope = this.scopes.at(-1);
    if (scope?.branch === undefined) return false;
    this.listTheEmptyBranchAsUnread(scope);
    scope.branch = branch;
    scope.holdsAMessage = false;
    this.openCalls.startNextBranch();
    return true;
  }

  listTheEmptyBranchAsUnread({ branch, holdsAMessage = false }) {
    if (branch?.text !== undefined && !holdsAMessage) this.addUnreadLine(branch.line, NotReadReason.BRANCH_WITH_NO_MESSAGE);
  }

  listBranchesAroundTheMessage() {
    const scopes = this.scopes.filter(({ branch }) => branch !== undefined);
    for (const scope of scopes) scope.holdsAMessage = true;
    return scopes.length === 0 ? undefined : scopes.map(({ branch: { word, text } }) => (text === undefined ? { word } : { word, text }));
  }

  openMemberList(alias) {
    this.scopes.push({ memberOwnerKey: this.findKey(alias.text) });
  }

  closeBoundary() {
    const scope = this.scopes.pop();
    if (scope === undefined) return false;
    if (scope.isAFragment) this.openCalls.closeFragment();
    this.listTheEmptyBranchAsUnread(scope);
    return true;
  }

  findMemberOwner() {
    return this.scopes.at(-1)?.memberOwnerKey;
  }

  addBox({ alias, label, sourceWord, visiblePart, limits = [], declaredForm, reason, isDataStore = false }) {
    const key = this.mentionBox(alias, reason);
    const box = this.boxes.get(key);
    box.isDeclared = true;
    if (label !== undefined && !box.isLabelled) Object.assign(box, { name: createNameOfTheLabel(label), isLabelled: true });
    box.sourceWord ??= sourceWord;
    box.visiblePart ??= visiblePart;
    box.declaredForm ??= declaredForm;
    box.limits.push(...limits);
    box.isDataStore ||= isDataStore;
    if (!box.isBoundary) box.reason = reason;
    this.placeInTheOpenBoundary(box);
    return key;
  }

  mentionBox(alias, reason) {
    const isNew = !this.boxes.has(this.findKey(alias.text));
    const key = this.mentionBoxOutsideTheBoundary(alias, reason);
    if (isNew) this.placeInTheOpenBoundary(this.boxes.get(key));
    return key;
  }

  mentionBoxOutsideTheBoundary(alias, reason) {
    const key = this.findKey(alias.text);
    if (!this.boxes.has(key)) {
      this.boxes.set(key, { key, name: createNameOfTheLabel(alias), limits: [], reason, isDataStore: false, isDeclared: false, isLabelled: false, isBoundary: false });
    }
    return key;
  }

  findKey(text) {
    if (this.boxes.has(text) || !this.isANameAlsoAnAlias) return text;
    const name = joinTheLinesOfTheLabel(text);
    const namedBox = [...this.boxes.values()].find(box => box.name.text === name);
    return namedBox === undefined ? text : namedBox.key;
  }

  placeInTheOpenBoundary(box) {
    const boundaryKey = this.scopes.findLast(scope => scope.boundaryKey !== undefined)?.boundaryKey;
    if (!this.isTheBoxOrStandsInside(boundaryKey, box.key)) box.enclosingKey ??= boundaryKey;
  }

  isTheBoxOrStandsInside(key, outerKey) {
    let currentKey = key;
    while (currentKey !== undefined && currentKey !== outerKey) currentKey = this.boxes.get(currentKey).enclosingKey;
    return currentKey === outerKey;
  }

  addWhole({ whole, part, line, reason }) {
    this.mentionBox(whole, reason);
    this.mentionBox(part, reason);
    this.wholes.push({ whole: whole.text, part: part.text, line });
  }

  setSourceWord(key, sourceWord) {
    this.boxes.get(key).sourceWord = sourceWord;
  }

  awaitTheBraceOf(key) {
    this.keyAwaitingItsBrace = key;
  }

  openTheAwaitingBoundary() {
    const key = this.keyAwaitingItsBrace;
    this.keyAwaitingItsBrace = undefined;
    if (key === undefined) return false;
    this.openBoundaryOfTheBox(key);
    return true;
  }

  addMember(ownerAlias, { name, limits = [], visiblePart, isAFieldOfStoredData, reason }) {
    const ownerKey = this.findKey(ownerAlias.text);
    this.members.push({ key: `${ownerKey}.${name.text}`, name, enclosingKey: ownerKey, visiblePart, limits, isAFieldOfStoredData, reason });
  }

  addLimit(alias, words) {
    this.boxes.get(this.mentionBox(alias)).limits.push(words);
  }

  addDescription(alias, words, reason) {
    const box = this.boxes.get(this.mentionBox(alias, reason));
    if (box.visiblePart === undefined) box.visiblePart = words;
    else box.limits.push(words);
  }

  addCondition(alias) {
    this.arrowReasonByLeftOutKeyMap.set(alias.text, NotReadReason.ARROW_AT_A_CONDITION);
  }

  leaveOutWhereItIsOnlyMentioned(aliasText) {
    if (this.boxes.get(aliasText)?.isDeclared === false) this.arrowReasonByLeftOutKeyMap.set(aliasText, NotReadReason.ARROW_AT_AN_UNREAD_THING);
  }

  leaveOutWhereItHasNoLabel(aliasText) {
    if (this.boxes.get(aliasText)?.isLabelled === false) this.arrowReasonByLeftOutKeyMap.set(aliasText, NotReadReason.ARROW_AT_AN_UNREAD_THING);
  }

  addArrow({ from, to, words, line, kind = ArrowKind.ARROW, reason }) {
    for (const end of [from, to]) {
      if (KINDS_THAT_PLACE_NO_BOX.includes(kind)) this.mentionBoxOutsideTheBoundary(end, reason);
      else this.mentionBox(end, reason);
    }
    this.arrows.push({ from: from.text, to: to.text, words, line, kind, around: this.listBranchesAroundTheMessage() });
  }

  addMessage(message) {
    this.openCalls.openCall({ fromKey: this.findKey(message.from.text), toKey: this.findKey(message.to.text) });
    this.addArrow({ ...message, kind: ArrowKind.MESSAGE });
  }

  addDashedMessage(message) {
    const answersAnOpenCall = this.openCalls.closeCallThatIsAnswered({ fromKey: this.findKey(message.from.text), toKey: this.findKey(message.to.text) });
    if (answersAnOpenCall) this.addReturnMessage(message);
    else this.addMessage(message);
  }

  addReturnOfTheLatestCall(line) {
    this.openCalls.closeLatestCall();
    this.addUnreadLine(line.number, NotReadReason.ANSWER_ARROW);
  }

  addReturnMessage({ from, to, words, line, reason }) {
    if (words === undefined) {
      this.addUnreadLine(line.number, NotReadReason.ANSWER_ARROW);
      return;
    }
    for (const end of [from, to]) this.mentionBoxOutsideTheBoundary(end, reason);
    this.returnMessages.push({ from: from.text, to: to.text, words, around: this.listBranchesAroundTheMessage() });
  }

  addDrawnLine({ left, right, pointsLeft, pointsRight, ...arrow }) {
    this.mentionBox(left, arrow.reason);
    this.mentionBox(right, arrow.reason);
    if (pointsRight) this.addArrow({ ...arrow, from: left, to: right });
    if (pointsLeft) this.addArrow({ ...arrow, from: right, to: left });
    if (!pointsLeft && !pointsRight) this.addUnreadLine(arrow.line.number, NotReadReason.NO_DIRECTION);
  }

  addSkippedLine(number) {
    this.skippedLines.add(number);
  }

  addUnreadLine(number, reason) {
    this.unreadLines.push({ number, reason });
  }

  createReading() {
    const builder = new ReadingBuilder(this.block);
    this.placePartsInTheirWholes();
    for (const scope of this.scopes) this.listTheEmptyBranchAsUnread(scope);
    const unreadLines = [...this.unreadLines];
    this.addRelationsTo(builder, unreadLines);
    for (const { from, to, words, around } of this.returnMessages) builder.addReturnMessage({ fromKey: this.findKey(from), toKey: this.findKey(to), text: words, around });
    this.addAbstractionsTo(builder, unreadLines);
    for (const number of this.skippedLines) builder.addSkippedLine(number);
    addUnreadSpansTo(builder, unreadLines);
    return builder.createReading();
  }

  placePartsInTheirWholes() {
    const wholesByPartKeyMap = Map.groupBy(this.wholes, ({ part }) => this.findKey(part));
    for (const [partKey, wholesOfThePart] of wholesByPartKeyMap) {
      const wholeKeys = new Set(wholesOfThePart.map(({ whole }) => this.findKey(whole)));
      const [wholeKey] = wholeKeys;
      const reasonOfAnUnreadEnd = this.arrowReasonByLeftOutKeyMap.get(wholeKey) ?? this.arrowReasonByLeftOutKeyMap.get(partKey);
      const reasonOfACircle = wholeKey !== partKey && this.isTheBoxOrStandsInside(wholeKey, partKey) ? NotReadReason.WHOLE_INSIDE_ITS_PART : undefined;
      const reasonNotRead = wholeKeys.size > 1 ? NotReadReason.PART_OF_TWO_WHOLES : reasonOfAnUnreadEnd ?? reasonOfACircle;
      if (reasonNotRead !== undefined) {
        for (const { line } of wholesOfThePart) this.addUnreadLine(line.number, reasonNotRead);
      } else if (wholeKey !== partKey) {
        this.boxes.get(partKey).enclosingKey = wholeKey;
      }
    }
  }

  addRelationsTo(builder, unreadLines) {
    const endpointNames = new Set();
    for (const arrow of this.arrows) {
      const fromKey = this.findKey(arrow.from);
      const toKey = this.findKey(arrow.to);
      const reasonNotRead = this.arrowReasonByLeftOutKeyMap.get(fromKey) ?? this.arrowReasonByLeftOutKeyMap.get(toKey);
      if (reasonNotRead !== undefined) {
        unreadLines.push({ number: arrow.line.number, reason: reasonNotRead });
        continue;
      }
      const text = arrow.words ?? createStatedText(arrow.line.text, arrow.line);
      builder.addRelation({ relation: this.findRelationOf(arrow, toKey), fromKey, toKey, text, around: arrow.around });
      const relationToAnEndpoint = arrow.kind === ArrowKind.MESSAGE ? RelationKind.CALLS : RelationKind.DEPENDS;
      for (const name of listEndpointNames(arrow.words?.text ?? "")) {
        if (!endpointNames.has(name)) builder.addAbstraction({ key: name, name: { ...text, text: name }, reason: ENDPOINT_REASON });
        endpointNames.add(name);
        builder.addRelation({ relation: relationToAnEndpoint, fromKey, toKey: name, text, around: arrow.around });
      }
    }
  }

  findRelationOf({ kind, words }, toKey) {
    if (kind === ArrowKind.DEPENDENCY) return "depends";
    if (kind === ArrowKind.MESSAGE) return this.boxes.get(toKey).isDataStore ? undefined : "calls";
    if (kind === ArrowKind.ARROW && words === undefined) return "depends";
    return undefined;
  }

  addAbstractionsTo(builder, unreadLines) {
    for (const box of this.boxes.values()) {
      if (this.arrowReasonByLeftOutKeyMap.has(box.key)) {
        const isACondition = this.arrowReasonByLeftOutKeyMap.get(box.key) === NotReadReason.ARROW_AT_A_CONDITION;
        const reason = isACondition ? NotReadReason.WORDS_OF_NO_STATE : NotReadReason.WORDS_OF_AN_UNREAD_THING;
        unreadLines.push(...box.limits.map(limit => ({ number: limit.fromLine, reason })));
      } else if (box.isBoundary && !this.isAUsedBoundary(box.key)) {
        unreadLines.push({ number: box.name.fromLine, reason: NotReadReason.EMPTY_GROUP });
      } else {
        builder.addAbstraction(box);
        if (WORD_OF_A_CLOSED_SET_PATTERN.test(box.sourceWord?.text ?? "")) addValuesOfAClosedSet(builder, box.key, listValuesOfTheLimits(box.limits));
      }
    }
    for (const member of this.members) {
      if (this.arrowReasonByLeftOutKeyMap.has(member.enclosingKey)) unreadLines.push({ number: member.name.fromLine, reason: NotReadReason.WORDS_OF_AN_UNREAD_THING });
      else builder.addAbstraction(member);
    }
  }

  isAUsedBoundary(key) {
    const isNamedByAnArrow = this.arrows.some(({ from, to }) => this.findKey(from) === key || this.findKey(to) === key);
    const holdsABox = [...this.boxes.values()].some(box => box.enclosingKey === key && !this.arrowReasonByLeftOutKeyMap.has(box.key) && (!box.isBoundary || this.isAUsedBoundary(box.key)));
    return isNamedByAnArrow || holdsABox;
  }
}

const listValuesOfTheLimits = limits =>
  limits.map(limit => ({ limit, name: VALUE_OF_A_CLOSED_SET_PATTERN.exec(limit.text)?.[1] })).filter(({ name }) => name !== undefined).map(({ limit, name }) => ({ name: { ...limit, text: name } }));

function addUnreadSpansTo(builder, unreadLines) {
  const spans = [];
  for (const { number, reason } of [...unreadLines].sort((left, right) => left.number - right.number)) {
    const lastSpan = spans.at(-1);
    const continuesTheLastSpan = lastSpan !== undefined && lastSpan.reason === reason && number <= lastSpan.toLine + 1;
    if (continuesTheLastSpan) lastSpan.toLine = number;
    else spans.push({ fromLine: number, toLine: number, reason });
  }
  for (const span of spans) builder.addUnreadLines(span);
}
