import { hasTheSameWords, namesNothing } from "../list-under-review/WordsOfAName.mjs";

const LEAST_SHARED_ENTRIES_OF_1_PART = 2;

const sortNumbers = numbers => [...numbers].sort((left, right) => left - right);

function areOnePart(left, right) {
  const sharedCount = left.members.filter(number => right.members.includes(number)).length;
  const holdTheSameEntries = sharedCount === left.members.length && sharedCount === right.members.length;
  return holdTheSameEntries || sharedCount >= LEAST_SHARED_ENTRIES_OF_1_PART;
}

const listMembersUnderTheThing = (group, thing, list) => (hasTheSameWords(group.thing, thing) ? group.members : list.removeTheEntryOfTheThing(group.members, thing));

function joinGroupIntoPart(part, group, list) {
  const thing = part.thing || group.thing;
  const members = [part, group].flatMap(each => listMembersUnderTheThing(each, thing, list));
  return { thing, members: [...new Set(members)] };
}

function holdsAnEntryOfNoPart(group, parts) {
  return group.members.some(number => !parts.some(({ members }) => members.includes(number)));
}

const holdsEveryEntryOf = (part, other) => other.members.every(number => part.members.includes(number));

const holdTheSameEntries = (left, right) => holdsEveryEntryOf(left, right) && holdsEveryEntryOf(right, left);

// The larger part is no other part where each entry that it adds is the thing itself, such as the lamp beside its bulb and its shade.
function addsOnlyTheThing(larger, smaller, list) {
  const addedNumbers = larger.members.filter(number => !smaller.members.includes(number));
  return holdsEveryEntryOf(larger, smaller) && addedNumbers.length > 0 && addedNumbers.every(number => hasTheSameWords(list.getEntryName(number), larger.thing));
}

function addGroupToParts(parts, group, list) {
  const partsOfTheGroup = parts.filter(part => areOnePart(part, group));
  if (partsOfTheGroup.length === 0) return [...parts, group];
  if (partsOfTheGroup.length > 1) return holdsAnEntryOfNoPart(group, partsOfTheGroup) ? [...parts, group] : parts;

  const [partOfTheGroup] = partsOfTheGroup;
  if (addsOnlyTheThing(group, partOfTheGroup, list)) return parts;
  if (addsOnlyTheThing(partOfTheGroup, group, list)) return parts.map(part => (part === partOfTheGroup ? group : part));
  if (list.isTheWholeList([...partOfTheGroup.members, ...group.members])) return [...parts, group];
  return parts.map(part => (part === partOfTheGroup ? joinGroupIntoPart(part, group, list) : part));
}

const removeAThingThatNamesNothing = ({ thing, members }) => ({ thing: namesNothing(thing) ? "" : thing, members });

const isTheFirstOfItsEntries = (part, index, parts) => parts.findIndex(other => holdTheSameEntries(other, part)) === index;

const addsOnlyTheThingOfASmallerPart = (part, parts, list) => parts.some(other => addsOnlyTheThing(part, other, list));

function joinDetailsIntoParts(details, list) {
  const parts = details.map(removeAThingThatNamesNothing).reduce((earlierParts, group) => addGroupToParts(earlierParts, group, list), []);
  return parts.filter((part, index) => isTheFirstOfItsEntries(part, index, parts) && !addsOnlyTheThingOfASmallerPart(part, parts, list));
}

// A part that stands inside a larger part stays, because the smaller part says more.
export function joinGroupsIntoParts(groups, list) {
  const [otherFaults, details] = [true, false].map(isAnotherFault => groups.filter(group => (group.isAnotherFault ?? false) === isAnotherFault));
  const parts = joinDetailsIntoParts(details, list);
  const otherParts = otherFaults.filter(otherFault => !parts.some(part => holdTheSameEntries(part, otherFault)));
  return [...parts, ...otherParts].map(({ thing, members }) => ({ thing, members: sortNumbers(members) }));
}
