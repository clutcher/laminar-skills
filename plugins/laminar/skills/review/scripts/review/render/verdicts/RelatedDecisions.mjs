import { BodyAvailability, Scale } from "../../../abstractions/Abstraction.mjs";
import { SLICE } from "../../../enrichments/declarations/Slice.mjs";
import { ReportedCode } from "../../findings/JudgedCode.mjs";
import { convertToScaleOfTheGraph } from "../../findings/names/ScalesOfTheGraph.mjs";
import { readCheckIds, readDisplayNameOfTheFinding, readScale } from "./DecidedResults.mjs";

// The 3 relations of an open result to a decision of another key; a relation never sets a result apart and never changes its status.
export const RELATION = Object.freeze({ OTHER_INNER_ABSTRACTION: "otherInnerAbstraction", NESTED_TYPE_OF_THE_SAME_NAME: "nestedTypeOfTheSameName", MEMBER_AND_CLASS: "memberAndClass" });

const CLASS_SCALE = "class";

const METHOD_SCALE = "method";

const VARIABLE_SCALE = "variable";

const MEMBER_MARK = "#";

const ENCLOSING_MARK = " in ";

// A member is a method, or a field: a variable whose display name holds the member mark and no enclosing method.
const isAMember = (displayName, scale) => scale === METHOD_SCALE || (scale === VARIABLE_SCALE && displayName.includes(MEMBER_MARK) && !displayName.includes(ENCLOSING_MARK));

const isAClass = code => Boolean(code) && code.scale === CLASS_SCALE;

const holdsTheSpan = (theClass, member) => Boolean(theClass.lines && member.lines)
  && theClass.path === member.path
  && theClass.lines.from <= member.lines.from
  && theClass.lines.to >= member.lines.to;

const readSpanLength = theClass => theClass.lines.to - theClass.lines.from;

// The review lists the members of a nested type under the type around it, so the class whose span in the same file holds the member's span most closely declares it; the class it is listed under where no span tells.
const findTheDeclaringClass = (member, enclosingClass, classes) => {
  const holding = classes.filter(theClass => holdsTheSpan(theClass, member)).sort((first, second) => readSpanLength(first) - readSpanLength(second));
  return holding.length ? holding[0] : enclosingClass;
};

// The key of 1 abstraction of the run: its file, its scale and its shown name, because 2 files may hold 1 name.
const createTreeKey = (file, scale, displayName) => `${file}\t${scale}\t${displayName}`;

// The id of the abstraction that the review lists another one under, which the order of the judged abstractions names where it is not the enclosing one.
const createReaderOfTheListedUnderId = ({ abstractionsFile, runFacts }) => {
  const orderedByIdMap = new Map((runFacts.judgedOrder ?? []).map(ordered => [ordered.id, ordered]));
  return id => {
    const { listedUnderAbstractionId } = orderedByIdMap.get(id) ?? {};
    return listedUnderAbstractionId === undefined ? abstractionsFile.findAbstractionOrDecision(id)?.enclosingAbstractionId : listedUnderAbstractionId ?? undefined;
  };
};

// The nearest class above an abstraction, or null.
const findClassAbove = (id, codeByIdMap, readListedUnderId) => {
  const visitedIds = new Set([id]);
  let aboveId = readListedUnderId(id);
  while (aboveId !== undefined && !visitedIds.has(aboveId)) {
    if (isAClass(codeByIdMap.get(aboveId))) return codeByIdMap.get(aboveId);
    visitedIds.add(aboveId);
    aboveId = readListedUnderId(aboveId);
  }
  return null;
};

// A method that a type only declares takes part in no relation.
const isDeclaredWithNoBody = ({ target }, { abstractionsFile }) => {
  const { scale, body } = abstractionsFile.findAbstractionOrDecision(target.ids[0]);
  return scale === Scale.METHOD && body?.availability === BodyAvailability.NOT_GIVEN;
};

const createShownCode = ({ target }, given) => {
  const { id, shownName, name, scale, path, lines } = new ReportedCode(target.ids, given);
  return { id, shownName, name, scale: convertToScaleOfTheGraph(scale).toLowerCase(), path, lines };
};

// The abstractions of a run read for relations: the class that declares each member and the class each class is nested in, by the enclosing abstractions and the lines, never by the text of a shown name. given: { abstractionsFile, enrichments, runFacts }.
export const readClassOfTreeKeyMap = given => {
  const shownCode = given.enrichments.listEnrichments(SLICE).filter(slice => !isDeclaredWithNoBody(slice, given)).map(slice => createShownCode(slice, given));
  const classes = shownCode.filter(isAClass);
  const codeByIdMap = new Map(shownCode.map(code => [code.id, code]));
  const readListedUnderId = createReaderOfTheListedUnderId(given);
  const classOfTreeKeyMap = new Map();
  for (const code of shownCode) {
    const key = createTreeKey(code.path, code.scale, code.shownName);
    const classAbove = findClassAbove(code.id, codeByIdMap, readListedUnderId);
    if (isAClass(code)) classOfTreeKeyMap.set(key, { theClass: code, declaringClass: null, outerClass: classAbove });
    else if (isAMember(code.shownName, code.scale)) classOfTreeKeyMap.set(key, { theClass: null, declaringClass: findTheDeclaringClass(code, classAbove, classes), outerClass: null });
  }
  return classOfTreeKeyMap;
};

const listNamesOfTheDecision = decision => [decision.displayName, ...(decision.formerNames || [])];

const readFileOfTheDecision = decision => String(decision.file || "");

const findInTheTree = (classOfTreeKeyMap, file, scale, names) => names.map(name => classOfTreeKeyMap.get(createTreeKey(file, scale, name))).find(Boolean) || null;

// The class that declares a decided member in the tree of this run, else the class the design model gave it, which counts only in the file of the decision.
const findDeclaringClassOfTheDecision = (decision, classOfTreeKeyMap) => {
  const file = readFileOfTheDecision(decision);
  const listed = findInTheTree(classOfTreeKeyMap, file, decision.scale, listNamesOfTheDecision(decision));
  if (listed) return listed.declaringClass;
  return decision.classDisplayName ? { shownName: decision.classDisplayName, path: file } : null;
};

const isTheClass = (theClass, other) => Boolean(theClass) && Boolean(other) && theClass.path === other.path && theClass.shownName === other.shownName;

// The simple name of a nested type: its own name in the tree, else its display name after the display name of the class the tree nests it in.
const readSimpleTypeName = ({ theClass, outerClass }) => {
  if (theClass.name) return theClass.name;
  const outerPrefix = `${outerClass.shownName}.`;
  return theClass.shownName.startsWith(outerPrefix) ? theClass.shownName.slice(outerPrefix.length) : "";
};

const isANestedType = listed => Boolean(listed && listed.theClass) && isAClass(listed.outerClass);

// 2 classes the tree nests in another class, each a nested type, with 1 simple name.
const shareASimpleTypeName = (listed, decidedListed) => isANestedType(listed)
  && isANestedType(decidedListed)
  && readSimpleTypeName(listed) !== ""
  && readSimpleTypeName(listed) === readSimpleTypeName(decidedListed);

const isAnotherInnerAbstraction = (decision, finding, name, scale, classOfTreeKeyMap) => {
  if (scale !== decision.scale) return false;
  if (!isAMember(name, scale) || !isAMember(decision.displayName, decision.scale)) return false;

  const listed = classOfTreeKeyMap.get(createTreeKey(String(finding.file || ""), scale, name));
  return Boolean(listed) && isTheClass(listed.declaringClass, findDeclaringClassOfTheDecision(decision, classOfTreeKeyMap));
};

const isANestedTypeOfTheSameName = (decision, finding, name, scale, classOfTreeKeyMap) => {
  if (scale !== CLASS_SCALE || decision.scale !== CLASS_SCALE) return false;

  const listed = classOfTreeKeyMap.get(createTreeKey(String(finding.file || ""), scale, name));
  return shareASimpleTypeName(listed, findInTheTree(classOfTreeKeyMap, readFileOfTheDecision(decision), CLASS_SCALE, listNamesOfTheDecision(decision)));
};

// A member and the class or record that declares it, in 1 file, in either direction.
const isAMemberAndItsClass = (decision, finding, name, scale, classOfTreeKeyMap) => {
  const file = String(finding.file || "");
  if (isAMember(decision.displayName, decision.scale) && scale === CLASS_SCALE) return isTheClass(findDeclaringClassOfTheDecision(decision, classOfTreeKeyMap), { path: file, shownName: name });
  if (decision.scale !== CLASS_SCALE || !isAMember(name, scale)) return false;

  const listed = classOfTreeKeyMap.get(createTreeKey(file, scale, name));
  return Boolean(listed && listed.declaringClass)
    && listed.declaringClass.path === readFileOfTheDecision(decision)
    && listNamesOfTheDecision(decision).includes(listed.declaringClass.shownName);
};

// The relation of 1 open result to 1 decision, read from the 2 keys and the tree of the run, or "" where none holds; a decision of the result's own key relates nothing, because the key match handles it, also where it expired.
export const findRelationToTheDecision = (decision, finding, classOfTreeKeyMap) => {
  // A reach decision relates nothing: the person already chose which keys the ruling reaches, and its key has no reach of its own to add to. A decision taken onto the code a created method took relates nothing either, because the decision of its source already relates the same results.
  if (decision.reachOf || decision.takenFrom) return "";
  if (!readCheckIds(finding).includes(decision.check)) return "";

  const name = readDisplayNameOfTheFinding(finding);
  const scale = readScale(finding);
  if (scale === decision.scale && listNamesOfTheDecision(decision).includes(name)) return "";
  if (isAnotherInnerAbstraction(decision, finding, name, scale, classOfTreeKeyMap)) return RELATION.OTHER_INNER_ABSTRACTION;
  if (isANestedTypeOfTheSameName(decision, finding, name, scale, classOfTreeKeyMap)) return RELATION.NESTED_TYPE_OF_THE_SAME_NAME;
  return isAMemberAndItsClass(decision, finding, name, scale, classOfTreeKeyMap) ? RELATION.MEMBER_AND_CLASS : "";
};

const createDecisionKey = decision => `${decision.check}\t${decision.scale}\t${decision.displayName}`;

const keepTheFirstOfEachKey = related => {
  const keys = new Set();
  return related.filter(({ decision }) => {
    const key = createDecisionKey(decision);
    if (keys.has(key)) return false;
    keys.add(key);
    return true;
  });
};

// The decisions related to the open results of a review, each decision once per result, in the order of the decided review file.
export class RelatedDecisions {
  constructor(decisions, openFindings, classOfTreeKeyMap) {
    this.relatedOfFindingMap = new Map();
    for (const finding of openFindings) {
      const related = decisions
        .map(decision => ({ decision, relation: findRelationToTheDecision(decision, finding, classOfTreeKeyMap) }))
        .filter(relatedDecision => relatedDecision.relation);
      if (related.length) this.relatedOfFindingMap.set(finding, keepTheFirstOfEachKey(related));
    }
  }

  listRelatedOfTheFinding(finding) {
    return this.relatedOfFindingMap.get(finding) || [];
  }

  // The related decisions of the findings of 1 item, each decision once.
  listRelatedOfTheFindings(findings) {
    return keepTheFirstOfEachKey(findings.flatMap(finding => this.listRelatedOfTheFinding(finding)));
  }
}
