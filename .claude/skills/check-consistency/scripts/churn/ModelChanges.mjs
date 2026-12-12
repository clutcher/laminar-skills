// The changes that the designer made between 2 shape models in a row: renames,
// visibility moves, and methods extracted or inlined. A rename the model marks by
// oldName is read from it; a rename it does not mark is read from 1 member gone and
// 1 member added of the same type or signature, in the same class.

import { ACTIONS } from "./ActionsOfText.mjs";

// The name a member had at the base commit, before the first shape run, as its oldName gives it.
const BASE_ROUND = Object.freeze({ label: "base", order: 0 });

const VISIBILITY_RANKS = Object.freeze({ private: 0, package: 1, "package-private": 1, protected: 2, public: 3 });

/**
 * @typedef {{ name: string, oldName?: string, type?: string, visibility?: string, parameters?: Array<{ name: string, type?: string }>, returns?: string, body?: string, calls?: string[] }} ModelMember
 * @typedef {{ name: string, oldName?: string, file?: string, fields?: ModelMember[], methods?: ModelMember[] }} ModelClass
 * @typedef {{ label: string, order: number }} Round
 * @typedef {{ round: Round, model: { classes?: ModelClass[] } }} RoundModel
 * @typedef {{ identity: string, round: Round, name: string, kind: string }} NameStep
 * @typedef {{ identity: string, round: Round, visibility: string, member: string }} VisibilityStep
 * @typedef {{ member: string, action: string, round: Round, detail: string }} ModelEvent
 */

/**
 * @param {RoundModel[]} roundModels shape models in the order of their rounds
 * @returns {{ nameSteps: NameStep[], visibilitySteps: VisibilityStep[], events: ModelEvent[] }}
 */
export function readModelChanges(roundModels) {
  const nameSteps = [];
  const visibilitySteps = [];
  const events = [];
  let classesBefore = new Map();

  for (const { round, model } of roundModels) {
    const classesNow = indexClassesOfModel(model, classesBefore);

    for (const [identity, classNow] of classesNow) {
      const classBefore = classesBefore.get(identity);
      if (!classBefore && classNow.oldName) nameSteps.push({ identity, round: BASE_ROUND, name: classNow.oldName, kind: "class" });
      nameSteps.push({ identity, round, name: classNow.name, kind: "class" });
      const fieldPairs = pairMembers(classBefore?.fields ?? [], classNow.fields ?? [], readFieldShape);
      const methodPairs = pairMembers(classBefore?.methods ?? [], classNow.methods ?? [], readMethodShape);

      const where = { classIdentity: identity, className: classNow.name, round };
      addMemberSteps(nameSteps, visibilitySteps, where, fieldPairs, "field");
      addMemberSteps(nameSteps, visibilitySteps, where, methodPairs, "method");

      if (classBefore) events.push(...listExtractAndInlineEvents(classBefore, classNow, methodPairs, round));
    }

    classesBefore = classesNow;
  }

  return { nameSteps, visibilitySteps, events };
}

// Each class keeps the identity it had in the round before, found by its name, its oldName or, for a class the model
// renamed with no oldName, by the same file and the same method names.
function indexClassesOfModel(model, classesBefore) {
  const classesNow = new Map();
  const identityByName = new Map();

  for (const [identity, theClass] of classesBefore) {
    identityByName.set(theClass.name, identity);
    if (theClass.oldName) identityByName.set(theClass.oldName, identity);
  }

  const unmatched = [];

  for (const theClass of model.classes ?? []) {
    if (theClass.removed === true) continue;
    const identity = identityByName.get(theClass.name) ?? identityByName.get(theClass.oldName ?? "");
    if (identity && !classesNow.has(identity)) classesNow.set(identity, theClass);
    else unmatched.push(theClass);
  }

  for (const theClass of unmatched) {
    const identity = findRenamedClassIdentity(theClass, classesBefore, classesNow) ?? theClass.oldName ?? theClass.name;
    if (!classesNow.has(identity)) classesNow.set(identity, theClass);
  }

  return classesNow;
}

function findRenamedClassIdentity(theClass, classesBefore, classesNow) {
  const methodNames = listMethodNames(theClass);
  if (methodNames.length === 0) return null;

  const candidates = [...classesBefore].filter(([identity, before]) => !classesNow.has(identity)
    && before.file === theClass.file
    && listMethodNames(before).join(",") === methodNames.join(","));

  return candidates.length === 1 ? candidates[0][0] : null;
}

function listMethodNames(theClass) {
  return (theClass.methods ?? []).map((method) => method.name).sort();
}

const readFieldShape = (field) => String(field.type ?? "");

const readMethodShape = (method) => `${(method.parameters ?? []).map((parameter) => parameter.type ?? "").join(",")}->${method.returns ?? ""}`;

// Pairs each member of the round with its member of the round before; an unpaired member is added or gone.
function pairMembers(membersBefore, membersNow, readShape) {
  const pairs = [];
  const before = new Set(membersBefore);
  const now = new Set(membersNow);

  // A member that keeps its name is paired first, so a method that now carries the old name of its caller never takes the place of that caller.
  for (const isTheSame of [isTheSameName, isTheSameMember]) {
    for (const member of membersNow) {
      if (!now.has(member)) continue;
      const candidates = membersBefore.filter((candidate) => before.has(candidate) && isTheSame(candidate, member));
      const match = candidates.find((candidate) => readShape(candidate) === readShape(member)) ?? candidates[0];
      if (!match) continue;
      pairs.push({ before: match, now: member });
      before.delete(match);
      now.delete(member);
    }
  }

  for (const member of [...now]) {
    const sameShapeGone = [...before].filter((candidate) => readShape(candidate) === readShape(member));
    const sameShapeAdded = [...now].filter((candidate) => readShape(candidate) === readShape(member));
    if (sameShapeGone.length !== 1 || sameShapeAdded.length !== 1) continue;
    pairs.push({ before: sameShapeGone[0], now: member });
    before.delete(sameShapeGone[0]);
    now.delete(member);
  }

  for (const member of now) pairs.push({ before: null, now: member });
  for (const member of before) pairs.push({ before: member, now: null });

  return pairs;
}

// An overloaded method, such as 1 of 2 constructors, carries its parameter types, so 2 overloads never read as 1 member.
function readFirstIdentity(member, pairs, kind) {
  const name = member.oldName ?? member.name;
  const overloads = pairs.filter(({ now }) => now && (now.oldName ?? now.name) === name);
  return kind === "method" && overloads.length > 1 ? `${name}(${readMethodShape(member)})` : name;
}

// A member added in this round that takes the name another member of the class carries as its identity is a member of its own, such as a part extracted from that member, and never that member renamed.
function readIdentityOfAnAddedMember(member, pairs, kind) {
  const firstIdentity = readFirstIdentity(member, pairs, kind);
  const isTakenByAnotherMember = pairs.some(({ before, now }) => before && now !== member && memberIdentities.get(before) === firstIdentity);
  return isTakenByAnotherMember ? `${firstIdentity} (added)` : firstIdentity;
}

function isTheSameName(before, now) {
  return before.name === now.name;
}

function isTheSameMember(before, now) {
  const identityBefore = before.oldName ?? before.name;
  return before.name === now.name || identityBefore === (now.oldName ?? now.name) || identityBefore === now.name;
}

// The identity of a member is the name it had when it was first seen, carried from round to round.
const memberIdentities = new WeakMap();

function addMemberSteps(nameSteps, visibilitySteps, { classIdentity, className, round }, pairs, kind) {
  for (const { before, now } of pairs) {
    if (!now) continue;
    const memberIdentity = (before && memberIdentities.get(before)) ?? readIdentityOfAnAddedMember(now, pairs, kind);
    memberIdentities.set(now, memberIdentity);
    const identity = `${classIdentity}#${memberIdentity}`;
    if (!before && now.oldName) nameSteps.push({ identity, round: BASE_ROUND, name: now.oldName, kind });
    nameSteps.push({ identity, round, name: now.name, kind });
    if (now.visibility) visibilitySteps.push({ identity, round, visibility: now.visibility, member: `${className}#${now.name}` });
  }
}

function listExtractAndInlineEvents(classBefore, classNow, methodPairs, round) {
  const events = [];

  for (const { before, now } of methodPairs) {
    if (!before && now) {
      for (const caller of listCallersInClass(classNow, now.name)) {
        events.push({ member: `${classNow.name}#${caller.name}`, action: ACTIONS.EXTRACT, round, detail: `new part ${classNow.name}#${now.name}` });
      }
    }

    if (before && !now) {
      for (const caller of listCallersInClass(classBefore, before.name)) {
        if (!(classNow.methods ?? []).some((method) => method.name === caller.name)) continue;
        events.push({ member: `${classNow.name}#${caller.name}`, action: ACTIONS.INLINE, round, detail: `part ${classBefore.name}#${before.name} gone` });
      }
    }
  }

  return events;
}

function listCallersInClass(theClass, methodName) {
  const callPattern = new RegExp(`(^|[^\\w.])${escapePattern(methodName)}\\s*\\(`);

  return (theClass.methods ?? []).filter((method) => method.name !== methodName
    && ((method.calls ?? []).some((call) => call.endsWith(`#${methodName}`)) || callPattern.test(String(method.body ?? ""))));
}

function escapePattern(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * @param {NameStep[]} nameSteps
 * @returns {Array<{ identity: string, kind: string, first: { from: string, to: string, round: Round }, second: { from: string, to: string, round: Round }, returnsToAnEarlierName: boolean }>}
 */
export function listRenameChurn(nameSteps) {
  const churn = [];

  for (const steps of groupByIdentity(nameSteps).values()) {
    const renames = listRenamesOfSteps(steps);

    for (let at = 1; at < renames.length; at += 1) {
      const earlierNames = new Set(renames.slice(0, at).flatMap((rename) => [rename.from, rename.to]));
      churn.push({
        identity: steps[0].identity,
        kind: steps[0].kind,
        first: renames[at - 1],
        second: renames[at],
        returnsToAnEarlierName: earlierNames.has(renames[at].to),
      });
    }
  }

  return churn;
}

function listRenamesOfSteps(steps) {
  const renames = [];

  for (let at = 1; at < steps.length; at += 1) {
    if (steps[at].name === steps[at - 1].name) continue;
    renames.push({ from: steps[at - 1].name, to: steps[at].name, round: steps[at].round });
  }

  return renames;
}

/**
 * @param {VisibilityStep[]} visibilitySteps
 * @returns {Array<{ identity: string, first: { from: string, to: string, round: Round }, second: { from: string, to: string, round: Round } }>}
 */
export function listVisibilityChurn(visibilitySteps) {
  const churn = [];

  for (const steps of groupByIdentity(visibilitySteps).values()) {
    const moves = [];

    for (let at = 1; at < steps.length; at += 1) {
      const direction = Math.sign(readVisibilityRank(steps[at].visibility) - readVisibilityRank(steps[at - 1].visibility));
      if (direction !== 0) moves.push({ from: steps[at - 1].visibility, to: steps[at].visibility, round: steps[at].round, direction });
    }

    for (let at = 1; at < moves.length; at += 1) {
      if (moves[at].direction === moves[at - 1].direction) continue;
      churn.push({ identity: steps[0].identity, first: moves[at - 1], second: moves[at] });
    }
  }

  return churn;
}

/**
 * @param {VisibilityStep[]} visibilitySteps
 * @returns {ModelEvent[]}
 */
export function listVisibilityEvents(visibilitySteps) {
  const events = [];

  for (const steps of groupByIdentity(visibilitySteps).values()) {
    for (let at = 1; at < steps.length; at += 1) {
      const direction = Math.sign(readVisibilityRank(steps[at].visibility) - readVisibilityRank(steps[at - 1].visibility));
      if (direction === 0) continue;
      events.push({
        member: steps[at].member,
        action: direction < 0 ? ACTIONS.MAKE_PRIVATE : ACTIONS.MAKE_PUBLIC,
        round: steps[at].round,
        detail: `${steps[at - 1].visibility} to ${steps[at].visibility}`,
      });
    }
  }

  return events;
}

function readVisibilityRank(visibility) {
  return VISIBILITY_RANKS[visibility] ?? VISIBILITY_RANKS.package;
}

function groupByIdentity(steps) {
  const groups = new Map();

  for (const step of steps) {
    if (!groups.has(step.identity)) groups.set(step.identity, []);
    groups.get(step.identity).push(step);
  }

  return groups;
}
