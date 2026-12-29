const SHIPPING_DECISION_ID = "design:/orders/free-shipping";

export const SHIPPING_DECISION_FIELDS = Object.freeze({
  abstractionId: SHIPPING_DECISION_ID,
  otherDecisions: [
    { number: 1, abstractionId: "design:/basket/free-delivery", decision: "An order above 50 euros pays no delivery.", place: { heading: "Basket" } },
    { number: 2, abstractionId: "design:/checkout/delivery-cost", decision: "Each order pays 4 euros for delivery.", place: { heading: "Checkout" } },
  ],
  decision: "An order above 50 euros ships free",
  placeByTextFieldNameMap: { decision: { heading: "Orders" } },
  checkingTexts: [
    { number: 1, text: "an order of 40 euros ships free." },
    { number: 2, text: "an order of 20 euros ships free" },
  ],
  possiblePairs: [],
  partsAndWholes: [],
});

export const createPlaces = verdictByPlaceMap => ({
  settles: "when an order ships free",
  holdsFor: "each order",
  places: Object.entries(verdictByPlaceMap).map(([place, verdict]) => ({ place: Number(place), settles: "when an order ships free", holdsFor: "each order", verdict })),
});

const listContradictingPlaces = verdictByPlaceMap => Object.keys(verdictByPlaceMap).filter(place => verdictByPlaceMap[place] === "contradicts").map(Number);

export const createHolding = canBothHoldByPlaceMap => ({
  places: Object.entries(canBothHoldByPlaceMap).map(([place, canBothHold]) => ({ place: Number(place), moment: "when an order is paid", canBothHold })),
});

export const createSameDecision = (verdictByPlaceMap = { 2: "repeats" }) => ({
  whereElseItIsDecided: { samePoint: Object.keys(verdictByPlaceMap).map(Number) },
  repeatsOrContradicts: createPlaces(verdictByPlaceMap),
  whatItTells: { tells: "rule" },
  whetherBothCanHold: createHolding(Object.fromEntries(listContradictingPlaces(verdictByPlaceMap).map(place => [place, false]))),
});

const createDecider = name => ({ isNamed: name !== undefined, who: name ?? "" });

export const createDeciders = (here, elsewhere) => ({ here: [createDecider(here)], elsewhere: Object.entries(elsewhere).map(([place, name]) => ({ place: Number(place), ...createDecider(name) })) });

export const createOtherSide = answers => ({ fields: { otherDecisions: [{ number: 1, abstractionId: SHIPPING_DECISION_ID }] }, answers });

export const createFinderOfTheAgreeingSide = ({ repeatsOrContradicts }) => abstractionId => {
  const { number } = SHIPPING_DECISION_FIELDS.otherDecisions.find(other => other.abstractionId === abstractionId);
  const { verdict } = repeatsOrContradicts.places.find(({ place }) => place === number);
  return createOtherSide(createSameDecision({ 1: verdict }));
};
