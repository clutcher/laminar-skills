import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { areNearTwins, standForTheSameThing } = await import(path.join(scripts, "review/prepare/abstractions/walks/decisions/NearTwinTypeSearch.mjs"));

const BERTH_BOOKING_ENTITY = ["id", "vesselName", "berthNumber", "arrivesOn", "leavesOn", "lengthMetres"];
const BERTH_BOOKING = ["vesselName", "berthNumber", "arrivesOn", "leavesOn", "lengthMetres"];
const BERTH_BOOKING_SUMMARY = ["vesselName", "arrivesOn", "leavesOn"];
const BERTH_REQUEST = ["vesselName", "lengthMetres"];
const CUSTOMER = ["name", "email", "street", "city", "postcode"];
const ADDRESS = ["street", "city", "postcode", "country"];
const CREATE_BOOKING = ["vesselName", "berthNumber", "arrivesOn", "leavesOn"];
const UPDATE_BOOKING = ["vesselName", "berthNumber", "arrivesOn", "leavesOn"];

test("should read a stored record and the domain record beside it as near twins when they share most of their members", () => {
  // given
  const pair = [BERTH_BOOKING_ENTITY, BERTH_BOOKING];

  // when
  const nearTwins = areNearTwins(...pair);

  // then
  assert.equal(nearTwins, true);
});

test("should read no near twins where a type copies only a few members of a larger one", () => {
  // given
  const pairs = [[BERTH_BOOKING, BERTH_BOOKING_SUMMARY], [BERTH_BOOKING, BERTH_REQUEST], [CUSTOMER, ADDRESS]];

  // when
  const found = pairs.map(pair => areNearTwins(...pair));

  // then
  assert.deepEqual(found, [false, false, false]);
});

test("should read 2 types with the same members as near twins, whatever they stand for", () => {
  // given
  const pair = [CREATE_BOOKING, UPDATE_BOOKING];

  // when
  const nearTwins = areNearTwins(...pair);

  // then
  assert.equal(nearTwins, true);
});

test("should read 2 types as standing for the same thing only where their names share a word beyond the role words", () => {
  // given
  const pairs = [["BerthBookingEntity", "BerthBooking"], ["PublicBerthBooking", "BerthBookingRecord"], ["RatePlanInput", "RoomSearchInput"], ["ProductLookupKey", "AvailabilityInput"]];

  // when
  const found = pairs.map(pair => standForTheSameThing(...pair));

  // then
  assert.deepEqual(found, [true, true, false, false]);
});
