import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { ChangeReader } from "../../../../../plugins/laminar/skills/review/scripts/code/inputs/change/ChangeReader.mjs";
import { NearTwinTypeSearch } from "../../../../../plugins/laminar/skills/review/scripts/review/prepare/abstractions/walks/decisions/NearTwinTypeSearch.mjs";
import { removeScratchRepositories, scratchChange, WalkedExtract } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const BERTH_BOOKING_ENTITY = "harbour/src/main/java/com/example/harbour/storage/BerthBookingEntity.java";
const BERTH_BOOKING = "harbour/src/main/java/com/example/harbour/booking/BerthBooking.java";
const BERTH_BOOKING_VIEW = "harbour-web/src/booking/BerthBookingView.ts";
const VESSEL_CLEARANCE = "harbour/src/main/java/com/example/harbour/customs/VesselClearance.java";
const BERTH_BOOKING_DEFAULTS = "harbour-web/src/booking/berth-booking-defaults.ts";

const berthBookingEntity = [
  "package com.example.harbour.storage;",
  "",
  "public class BerthBookingEntity {",
  "    private Long id;",
  "    private String vesselName;",
  "    private int berthNumber;",
  "    private String arrivesOn;",
  "    private String leavesOn;",
  "    private int lengthMetres;",
  "}",
];

const berthBooking = [
  "package com.example.harbour.booking;",
  "",
  "public class BerthBooking {",
  "    private String vesselName;",
  "    private int berthNumber;",
  "    private String arrivesOn;",
  "    private String leavesOn;",
  "    private int lengthMetres;",
  "}",
];

const berthBookingView = [
  "export class BerthBookingView {",
  "  vesselName: string;",
  "  berthNumber: number;",
  "  arrivesOn: string;",
  "  leavesOn: string;",
  "  lengthMetres: number;",
  "}",
];

const vesselClearance = [
  "package com.example.harbour.customs;",
  "",
  "public class VesselClearance {",
  "    private String vesselName;",
  "    private String clearedBy;",
  "}",
];

const berthBookingDefaults = [
  "export const vesselName = \"\";",
  "export const berthNumber = 0;",
  "export const arrivesOn = \"\";",
  "export const leavesOn = \"\";",
  "export const lengthMetres = 0;",
];

const PLACEHOLDER = "README.md";

const nearTwinsOfTheChange = createdFiles => {
  const { repository } = scratchChange({ [PLACEHOLDER]: ["harbour"] }, createdFiles);
  const extract = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const tree = extract.run();
  const nearTwinTypeSearch = new NearTwinTypeSearch(extract.codeGraphOf(), filePath => extract.repositoryText.readFileLines(filePath));
  const nearTwins = nearTwinTypeSearch.collectOccurrencesByAbstraction(tree.listEveryAbstraction());
  return [...nearTwins].map(([abstraction, twins]) => ({ lead: path.basename(abstraction.path), twins: twins.map(twin => `${twin.key} ${twin.shared}/${twin.members}`) }));
};

test("should lead the pair with the type that holds more members when a change creates a stored record beside the domain record it copies", () => {
  // given
  const createdFiles = { [BERTH_BOOKING_ENTITY]: berthBookingEntity, [BERTH_BOOKING]: berthBooking };

  // when
  const nearTwins = nearTwinsOfTheChange(createdFiles);

  // then
  assert.deepEqual(nearTwins, [{ lead: "BerthBookingEntity.java", twins: ["BerthBooking 5/5"] }]);
});

test("should give no near twin entry when the 2 copies of a booking are written in 2 language families", () => {
  // given
  const createdFiles = { [BERTH_BOOKING]: berthBooking, [BERTH_BOOKING_VIEW]: berthBookingView };

  // when
  const nearTwins = nearTwinsOfTheChange(createdFiles);

  // then
  assert.deepEqual(nearTwins, []);
});

test("should give no near twin entry to a created type when no other type of the change copies its members", () => {
  // given
  const createdFiles = { [BERTH_BOOKING]: berthBooking, [VESSEL_CLEARANCE]: vesselClearance };

  // when
  const nearTwins = nearTwinsOfTheChange(createdFiles);

  // then
  assert.deepEqual(nearTwins, []);
});

test("should give no near twin entry when the members of a booking are copied by the top-level values of a file and not by a type", () => {
  // given
  const createdFiles = { [BERTH_BOOKING_VIEW]: berthBookingView, [BERTH_BOOKING_DEFAULTS]: berthBookingDefaults };

  // when
  const nearTwins = nearTwinsOfTheChange(createdFiles);

  // then
  assert.deepEqual(nearTwins, []);
});
