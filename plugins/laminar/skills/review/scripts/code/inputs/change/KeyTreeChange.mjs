import { Scale } from "../../graph/abstractions/Scale.mjs";
import { CHANGE_KINDS } from "./AbstractionChange.mjs";
import { readTextAfterTheChange, readTextBeforeTheChange } from "./TextAroundTheChange.mjs";

export const MAX_KEY_CLASSES_PER_FILE = 12;

const holdsTheSameNames = (left, right) => left.length === right.length && left.every(name => right.includes(name));

const declaresA = scale => reviewedKey => reviewedKey.declaration.scale === scale.name;

const holdsChangedLeaves = reviewedClass => reviewedClass.changedLeaves.length > 0;

const isACreatedKeyOrAChangedLeaf = reviewedKey => reviewedKey.changeKind === CHANGE_KINDS.CREATED || (declaresA(Scale.VARIABLE)(reviewedKey) && Boolean(reviewedKey.changeKind));

const compareByPlace = (left, right) => left.key.line - right.key.line || left.key.segments.length - right.key.segments.length;

function groupByEnclosingAbstraction(leaves) {
  const leavesByEnclosingAbstractionMap = new Map();
  for (const leaf of leaves) {
    if (!leavesByEnclosingAbstractionMap.has(leaf.key.enclosingAbstraction)) leavesByEnclosingAbstractionMap.set(leaf.key.enclosingAbstraction, []);
    leavesByEnclosingAbstractionMap.get(leaf.key.enclosingAbstraction).push(leaf);
  }
  return [...leavesByEnclosingAbstractionMap.values()];
}

export class KeyTreeChange {
  constructor(file, driver) {
    this.file = file;
    this.driver = driver;
    this.after = file.existsAfterTheChange ? driver.readKeyTree(readTextAfterTheChange(file)) : driver.readKeyTree([]);
    this.before = driver.readKeyTree(readTextBeforeTheChange(file));
  }

  get trivialHunkCount() {
    return 0;
  }

  readKeyChangeKind(key) {
    const keyBefore = this.before.findKey(key.path);
    if (!keyBefore) return CHANGE_KINDS.CREATED;
    if (key.holdsInnerAbstractions !== keyBefore.holdsInnerAbstractions) return CHANGE_KINDS.BOUNDARY_CHANGED;
    if (key.holdsInnerAbstractions) return holdsTheSameNames(key.innerAbstractionNames, keyBefore.innerAbstractionNames) ? null : CHANGE_KINDS.BOUNDARY_CHANGED;
    return key.value === keyBefore.value ? null : CHANGE_KINDS.INTERNALS_CHANGED;
  }

  readTheKeysOfTheChange() {
    return this.after.listKeys()
      .map(key => ({ key, declaration: this.driver.readDeclarationOfKey(key), changeKind: this.readKeyChangeKind(key) }))
      .filter(reviewedKey => reviewedKey.declaration.scale);
  }

  listReviewedKeys() {
    const keys = this.readTheKeysOfTheChange();
    const changedLeaves = keys.filter(declaresA(Scale.VARIABLE)).filter(reviewedKey => reviewedKey.changeKind);
    const changedPaths = new Set(keys.filter(isACreatedKeyOrAChangedLeaf).map(reviewedKey => reviewedKey.key.path));
    const holdsAChangedInnerAbstraction = reviewedKey => reviewedKey.key.innerAbstractions.some(innerAbstraction => changedPaths.has(innerAbstraction.path));
    const classes = keys.filter(declaresA(Scale.CLASS))
      .filter(reviewedKey => reviewedKey.changeKind || holdsAChangedInnerAbstraction(reviewedKey))
      .map(reviewedKey => ({
        ...reviewedKey,
        changeKind: reviewedKey.changeKind || CHANGE_KINDS.INTERNALS_CHANGED,
        changedLeaves: changedLeaves.filter(leaf => leaf.key.enclosingAbstraction === reviewedKey.key),
      }));
    const kept = [...classes.filter(holdsChangedLeaves), ...classes.filter(reviewedClass => !holdsChangedLeaves(reviewedClass))].slice(0, MAX_KEY_CLASSES_PER_FILE);
    const classKeys = new Set(classes.map(reviewedClass => reviewedClass.key));
    const leafGroups = groupByEnclosingAbstraction(changedLeaves.filter(leaf => !classKeys.has(leaf.key.enclosingAbstraction)));
    return {
      classes: kept.sort(compareByPlace),
      leafGroupsOutsideAClass: leafGroups.slice(0, MAX_KEY_CLASSES_PER_FILE),
      groupsLeftOut: classes.length - kept.length + Math.max(0, leafGroups.length - MAX_KEY_CLASSES_PER_FILE),
    };
  }
}
