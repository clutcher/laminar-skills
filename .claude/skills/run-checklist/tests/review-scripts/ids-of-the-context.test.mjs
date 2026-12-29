import test from "node:test";
import assert from "node:assert/strict";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const PARCEL_FILE = "locker/src/parcels.mjs";

// A file with a type of another name has no abstraction of its own, so the run lists none of its unchanged methods.
const createParcelFile = readsTheNextZone => [
  "export class ParcelStop extends Error {}",
  "",
  "const chooseFee = weight => (weight > 10 ? 15 : 5);",
  "",
  "const addFeeToParcels = parcels => {",
  "  const heavyParcels = parcels.filter(({ weight }) => weight > 10);",
  "  return heavyParcels.map(parcel => ({ ...parcel, fee: chooseFee(parcel.weight) }));",
  "};",
  "",
  "export const readParcels = (parcels, zone) => {",
  `  const parcelsOfTheZone = parcels.filter(parcel => parcel.zone === ${readsTheNextZone ? "zone + 1" : "zone"});`,
  "  const parcelsWithFee = addFeeToParcels(parcelsOfTheZone);",
  "  return parcelsWithFee;",
  "};",
];

test("should keep a step and the unchanged method that it calls apart when both have 1 name in 1 file", () => {
  // when
  const { built: { abstractionsFile } } = planTheReviewOfAChange({ [PARCEL_FILE]: createParcelFile(false) }, { [PARCEL_FILE]: createParcelFile(true) });

  // then
  const ids = abstractionsFile.abstractions.map(({ id }) => id);
  const named = abstractionsFile.abstractions.filter(({ name }) => name === "addFeeToParcels");
  assert.deepEqual(ids, [...new Set(ids)]);
  assert.deepEqual(named.map(({ scale, places: [{ fromLine }] }) => [scale, fromLine]), [[undefined, 12], ["method", 5]]);
});
