import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { ChangeReader } from "../../../../../plugins/laminar/skills/review/scripts/code/inputs/change/ChangeReader.mjs";
import { NearTwinTypeSearch } from "../../../../../plugins/laminar/skills/review/scripts/review/prepare/abstractions/walks/decisions/NearTwinTypeSearch.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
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

test("should quote each shared member of the twin at its own line when the decision judge reads the pair", () => {
  // given
  const createdFiles = { [BERTH_BOOKING_ENTITY]: berthBookingEntity, [BERTH_BOOKING]: berthBooking };

  // when
  const planned = planTheReviewOfAChange({ [PLACEHOLDER]: ["harbour"] }, createdFiles, { judges: ["judge-simplicity-decision"] });

  // then
  assert.deepEqual(planned.findJudgeCall("judge-simplicity-decision", "BerthBookingEntity").readSection("Near twin").slice(0, 7), [
    "Near twin `BerthBooking` · 5 of 5 members shared:",
    `- no module found · ${BERTH_BOOKING}:3: public class BerthBooking {`,
    "  4: private String vesselName;",
    "  5: private int berthNumber;",
    "  6: private String arrivesOn;",
    "  7: private String leavesOn;",
    "  8: private int lengthMetres;",
  ]);
});

test("should count the field on the last line of a Python class when a second class copies its fields", () => {
  // given
  const fields = ["    vessel_name: str", "    berth_number: int", "    arrives_on: str", "    leaves_on: str", "    length_metres: int"];

  // when
  const nearTwins = nearTwinsOfTheChange({
    "harbour/booking/berth_booking.py": ["@dataclass", "class BerthBooking:", ...fields],
    "harbour/storage/berth_booking_row.py": ["@dataclass", "class BerthBookingRow:", "    row_id: int", ...fields],
  });

  // then
  assert.deepEqual(nearTwins, [{ lead: "berth_booking_row.py", twins: ["BerthBooking 5/5"] }]);
});
