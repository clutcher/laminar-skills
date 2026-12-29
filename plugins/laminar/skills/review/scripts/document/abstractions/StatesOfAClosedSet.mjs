import { createNameKeyOfAThing } from "../../abstractions/NameKeyCreation.mjs";
import { VALUE_REASON } from "./readers/ClosedSetValues.mjs";
import { STATE_REASON } from "./readers/diagrams/StateLines.mjs";

const FEWEST_STATES_OF_A_SET = 2;

const isAState = ({ reason, enclosingKey }) => reason === STATE_REASON && enclosingKey === undefined;

const isAValue = ({ reason }) => reason === VALUE_REASON;

function listTheSetWithItsEnclosingOnes(set, abstractions) {
  const enclosing = abstractions.find(({ key }) => key === set.enclosingKey);
  return enclosing === undefined ? [set] : [set, ...listTheSetWithItsEnclosingOnes(enclosing, abstractions)];
}

function listClosedSets(readings) {
  return readings.flatMap(({ abstractions }) => {
    const valuesBySetKeyMap = Map.groupBy(abstractions.filter(isAValue), ({ enclosingKey }) => enclosingKey);
    return [...valuesBySetKeyMap].map(([setKey, values]) => ({
      setWithItsEnclosingOnes: listTheSetWithItsEnclosingOnes(abstractions.find(({ key }) => key === setKey), abstractions),
      valueKeys: new Set(values.map(({ name }) => createNameKeyOfAThing(name.text))),
    }));
  });
}

const createKeyOfTheSet = setWithItsEnclosingOnes => setWithItsEnclosingOnes.map(({ name, declaredForm }) => `${createNameKeyOfAThing(name.text)} ${declaredForm}`).join(" in ");

function findOnlySetOfTheStates(states, closedSets) {
  if (states.length < FEWEST_STATES_OF_A_SET) return undefined;
  const fittingSets = closedSets.filter(({ valueKeys }) => states.every(({ name }) => valueKeys.has(createNameKeyOfAThing(name.text)))).map(({ setWithItsEnclosingOnes }) => setWithItsEnclosingOnes);
  return new Set(fittingSets.map(createKeyOfTheSet)).size === 1 ? fittingSets[0] : undefined;
}

const createKeyInTheReadingOfTheStates = key => `closed set ${key}`;

function createAbstractionThatJoinsTheSet({ key, name, enclosingKey, declaredForm, isAFieldOfStoredData, isATypeOfCode, joinsOnlyInItsOwner, isAPartOfTheForm, isNamedByAStandard, isABodyField, reason }) {
  return {
    key: createKeyInTheReadingOfTheStates(key),
    name,
    ...(enclosingKey === undefined ? {} : { enclosingKey: createKeyInTheReadingOfTheStates(enclosingKey) }),
    ...(declaredForm === undefined ? {} : { declaredForm }),
    isAFieldOfStoredData,
    isATypeOfCode,
    joinsOnlyInItsOwner,
    isAPartOfTheForm,
    isNamedByAStandard,
    isABodyField,
    limits: [],
    reason,
  };
}

function addStatesToTheirClosedSet(reading, closedSets) {
  const states = reading.abstractions.filter(isAState);
  const setWithItsEnclosingOnes = findOnlySetOfTheStates(states, closedSets);
  if (setWithItsEnclosingOnes === undefined) return reading;

  const joiningAbstractions = setWithItsEnclosingOnes.map(createAbstractionThatJoinsTheSet);
  const [{ key: enclosingKey }] = joiningAbstractions;
  const abstractions = reading.abstractions.map(abstraction => (states.includes(abstraction) ? { ...abstraction, enclosingKey, joinsOnlyInItsOwner: true } : abstraction));
  return { ...reading, abstractions: [...joiningAbstractions, ...abstractions] };
}

export function addStatesToTheirClosedSets(readings) {
  const closedSets = listClosedSets(readings);
  return readings.map(reading => addStatesToTheirClosedSet(reading, closedSets));
}
