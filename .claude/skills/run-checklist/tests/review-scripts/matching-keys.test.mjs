import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { formatPlaceListText } = await import(path.join(scripts, "review/prepare/formats/ListFileText.mjs"));
const { listTracks } = await import(path.join(scripts, "review/prepare/selection/TrackSelection.mjs"));
const { collectLoopIndexNames, isAMadeUpValue } = await import(path.join(scripts, "review/prepare/abstractions/walks/decisions/MatchingKeyLines.mjs"));

test.after(() => removeScratchRepositories());

const YARD = "yard/src/main/java/com/example/freightyard";
const SLOTS_API = `${YARD}/slots/api`;
const SLOTS_SPI = `${YARD}/slots/spi`;
const SLOTS_APP = `${YARD}/slots/app`;
const QUOTES = `${YARD}/quotes`;

const javaFile = (packageName, imports, lines) => [`package com.example.freightyard.${packageName};`, "", ...imports.map(name => `import ${name};`), ...(imports.length ? [""] : []), ...lines];

const pickupRequestWith = keyMember => javaFile("slots.api", [], [`public record PickupRequest(String ${keyMember}, String parcelCode, String customerCode, int crateCount) {`, "}"]);

const pickupEstimateWith = keyMember => javaFile("slots.api", [], [`public record PickupEstimate(String ${keyMember}, String slot) {`, "}"]);

const API_FOR_PICKUP_ESTIMATION = javaFile("slots.api", ["java.util.List"], [
  "public interface ApiForPickupEstimation {",
  "",
  "    List<PickupEstimate> estimate(List<PickupRequest> requests);",
  "}",
]);

const YARD_ITEM = javaFile("slots.spi", [], ["public record YardItem(int position, String parcelCode, int crateCount) {", "}"]);

const YARD_PLANNER = javaFile("slots.spi", ["java.util.List", "java.util.Map"], [
  "public interface YardPlanner {",
  "",
  "    Map<Integer, String> planSlots(List<YardItem> items);",
  "}",
]);

const SERVICE_IMPORTS = [
  "com.example.freightyard.slots.api.ApiForPickupEstimation",
  "com.example.freightyard.slots.api.PickupEstimate",
  "com.example.freightyard.slots.api.PickupRequest",
  "com.example.freightyard.slots.spi.YardItem",
  "com.example.freightyard.slots.spi.YardPlanner",
  "java.util.ArrayList",
  "java.util.List",
  "java.util.Map",
];

const pickupEstimationServiceWith = keyMember => javaFile("slots.app", SERVICE_IMPORTS, [
  "public class PickupEstimationService implements ApiForPickupEstimation {",
  "",
  "    private final YardPlanner yardPlanner;",
  "",
  "    public PickupEstimationService(YardPlanner yardPlanner) {",
  "        this.yardPlanner = yardPlanner;",
  "    }",
  "",
  "    @Override",
  "    public List<PickupEstimate> estimate(List<PickupRequest> requests) {",
  "        List<YardItem> items = new ArrayList<>();",
  "        for (PickupRequest request : requests) {",
  "            items.add(new YardItem(items.size() + 1, request.parcelCode(), request.crateCount()));",
  "        }",
  "        Map<Integer, String> slotsByPosition = yardPlanner.planSlots(items);",
  "        List<PickupEstimate> estimates = new ArrayList<>();",
  "        for (int index = 0; index < requests.size(); index++) {",
  "            PickupRequest request = requests.get(index);",
  "            String slot = slotsByPosition.get(items.get(index).position());",
  `            estimates.add(new PickupEstimate(request.${keyMember}(), slot));`,
  "        }",
  "        return estimates;",
  "    }",
  "}",
]);

const SHIPMENT = javaFile("quotes", [], ["public record Shipment(String orderNumber, String parcelCode, String customerCode, int crateCount) {", "}"]);

const QUOTE_IMPORTS = [
  "com.example.freightyard.slots.api.ApiForPickupEstimation",
  "com.example.freightyard.slots.api.PickupEstimate",
  "com.example.freightyard.slots.api.PickupRequest",
  "java.util.ArrayList",
  "java.util.HashMap",
  "java.util.List",
  "java.util.Map",
];

const quoteDraftingWith = (keyMember, keyLine) => javaFile("quotes", QUOTE_IMPORTS, [
  "public class QuoteDrafting {",
  "",
  "    private final ApiForPickupEstimation pickupEstimation;",
  "",
  "    public QuoteDrafting(ApiForPickupEstimation pickupEstimation) {",
  "        this.pickupEstimation = pickupEstimation;",
  "    }",
  "",
  "    public Map<Shipment, String> draftPickupSlots(List<Shipment> shipments) {",
  "        Map<String, Shipment> shipmentsByKey = new HashMap<>();",
  "        List<PickupRequest> requests = new ArrayList<>();",
  "        for (Shipment shipment : shipments) {",
  `            ${keyLine}`,
  `            shipmentsByKey.put(${keyMember}, shipment);`,
  `            requests.add(new PickupRequest(${keyMember}, shipment.parcelCode(), shipment.customerCode(), shipment.crateCount()));`,
  "        }",
  "        Map<Shipment, String> slotsByShipment = new HashMap<>();",
  "        for (PickupEstimate estimate : pickupEstimation.estimate(requests)) {",
  `            slotsByShipment.put(shipmentsByKey.get(estimate.${keyMember}()), estimate.slot());`,
  "        }",
  "        return slotsByShipment;",
  "    }",
  "}",
]);

const SHIPMENT_LABEL = javaFile("quotes", [], ["public record ShipmentLabel(String labelKey, String parcelCode) {", "}"]);

const LABEL_PRINTING = javaFile("quotes", ["java.util.ArrayList", "java.util.HashMap", "java.util.List", "java.util.Map"], [
  "public class LabelPrinting {",
  "",
  "    public List<String> printLabels(List<Shipment> shipments) {",
  "        Map<String, Shipment> shipmentsByKey = new HashMap<>();",
  "        List<ShipmentLabel> labels = new ArrayList<>();",
  "        for (Shipment shipment : shipments) {",
  "            String labelKey = String.valueOf(shipmentsByKey.size());",
  "            shipmentsByKey.put(labelKey, shipment);",
  "            labels.add(new ShipmentLabel(labelKey, shipment.parcelCode()));",
  "        }",
  "        List<String> printed = new ArrayList<>();",
  "        for (ShipmentLabel label : labels) {",
  "            printed.add(label.parcelCode() + \" \" + shipmentsByKey.get(label.labelKey()).customerCode());",
  "        }",
  "        return printed;",
  "    }",
  "}",
]);

const BASE = { "yard/README.md": ["# Freight yard"] };

const yardWith = (keyMember, keyLine) => ({
  "yard/pom.xml": ["<project><artifactId>yard</artifactId></project>"],
  [`${SLOTS_API}/PickupRequest.java`]: pickupRequestWith(keyMember),
  [`${SLOTS_API}/PickupEstimate.java`]: pickupEstimateWith(keyMember),
  [`${SLOTS_API}/ApiForPickupEstimation.java`]: API_FOR_PICKUP_ESTIMATION,
  [`${SLOTS_SPI}/YardItem.java`]: YARD_ITEM,
  [`${SLOTS_SPI}/YardPlanner.java`]: YARD_PLANNER,
  [`${SLOTS_APP}/PickupEstimationService.java`]: pickupEstimationServiceWith(keyMember),
  [`${QUOTES}/Shipment.java`]: SHIPMENT,
  [`${QUOTES}/QuoteDrafting.java`]: quoteDraftingWith(keyMember, keyLine),
  [`${QUOTES}/ShipmentLabel.java`]: SHIPMENT_LABEL,
  [`${QUOTES}/LabelPrinting.java`]: LABEL_PRINTING,
});

const KEY_FROM_A_LIST_POSITION = yardWith("requestKey", "String requestKey = String.valueOf(shipmentsByKey.size());");

const KEY_FROM_AN_ORDER_NUMBER = yardWith("orderNumber", "String orderNumber = shipment.orderNumber();");

const walkedTreeOf = change => {
  const { repository } = scratchChange(BASE, change);
  return new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], [])).run();
};

const methodNamed = (tree, displayName) => tree.listEveryAbstraction().find(abstraction => abstraction.displayName === displayName);

const matchingKeysOf = abstraction => abstraction.sameDecisionAt.filter(occurrence => occurrence.kind === "MATCHING_KEY");

const rolesOf = occurrence => occurrence.places.map(place => [place.role, place.member, path.basename(place.path), place.line]);

const placeListOf = abstraction => formatPlaceListText({ track: "DECISION", sameDecisionAt: abstraction.sameDecisionAt, homeModule: abstraction.homeModule, searchScope: abstraction.searchScope });

test("should list where a key made from a list position is made, carried across the api and matched back when a caller invents the key of each request", () => {
  // given
  const change = KEY_FROM_A_LIST_POSITION;

  // when
  const tree = walkedTreeOf(change);

  // then
  const [matchingKey] = matchingKeysOf(methodNamed(tree, "PickupEstimationService#estimate"));
  assert.equal(matchingKey.key, "PickupRequest.requestKey");
  assert.deepEqual(rolesOf(matchingKey), [
    ["made", "requestKey", "QuoteDrafting.java", 23],
    ["made", "requestKey", "QuoteDrafting.java", 24],
    ["made", "requestKey", "QuoteDrafting.java", 25],
    ["made", "position", "PickupEstimationService.java", 24],
    ["carried", "position", "PickupEstimationService.java", 26],
    ["carried", "requestKey", "PickupEstimationService.java", 31],
    ["matched", "requestKey", "QuoteDrafting.java", 29],
    ["matched", "position", "PickupEstimationService.java", 30],
  ]);
});

test("should judge the operation that takes the request for a decision in several places when a key made from a list position crosses it", () => {
  // given
  const change = KEY_FROM_A_LIST_POSITION;

  // when
  const tree = walkedTreeOf(change);

  // then
  assert.ok(listTracks(methodNamed(tree, "PickupEstimationService#estimate")).includes("DECISION"));
  assert.ok(listTracks(methodNamed(tree, "ApiForPickupEstimation#estimate")).includes("DECISION"));
});

test("should write each place of the matching key under its role in the place list of the decision judge", () => {
  // given
  const tree = walkedTreeOf(KEY_FROM_A_LIST_POSITION);

  // when
  const text = placeListOf(methodNamed(tree, "PickupEstimationService#estimate"));

  // then
  assert.match(text, /^Matching key `PickupRequest\.requestKey`:$/m);
  assert.match(text, /^- made `requestKey` · no module found · yard\/src\/main\/java\/com\/example\/freightyard\/quotes\/QuoteDrafting\.java:23: String requestKey = String\.valueOf\(shipmentsByKey\.size\(\)\);$/m);
  assert.match(text, /^- carried `requestKey` · no module found · .*PickupEstimationService\.java:31: estimates\.add\(new PickupEstimate\(request\.requestKey\(\), slot\)\);$/m);
  assert.match(text, /^- matched `requestKey` · no module found · .*QuoteDrafting\.java:29: /m);
  assert.match(text, /^- carried `position` · no module found · .*PickupEstimationService\.java:26: Map<Integer, String> slotsByPosition = yardPlanner\.planSlots\(items\);$/m);
});

test("should list no matching key when the caller fills the key with an order number it already has", () => {
  // given
  const change = KEY_FROM_AN_ORDER_NUMBER;

  // when
  const tree = walkedTreeOf(change);

  // then
  assert.deepEqual(matchingKeysOf(methodNamed(tree, "PickupEstimationService#estimate")), []);
  assert.deepEqual(matchingKeysOf(methodNamed(tree, "ApiForPickupEstimation#estimate")), []);
});

test("should list no matching key when 1 method builds a map by list position and reads it again itself", () => {
  // given
  const change = KEY_FROM_A_LIST_POSITION;

  // when
  const tree = walkedTreeOf(change);

  // then
  assert.deepEqual(matchingKeysOf(methodNamed(tree, "LabelPrinting#printLabels")), []);
  assert.deepEqual(matchingKeysOf(methodNamed(tree, "QuoteDrafting#draftPickupSlots")), []);
});

test("should read a list position, a growing size and a counter as values made up to match, and a business value as none of them", () => {
  // given
  const body = [
    { line: 1, text: "for (int index = 0; index < lines.size(); index++) {" },
    { line: 2, text: "for index, line in enumerate(lines):" },
  ];

  // when
  const loopIndexNames = collectLoopIndexNames(body);

  // then
  assert.deepEqual([...loopIndexNames], ["index"]);
  assert.equal(isAMadeUpValue("String.valueOf(index)", loopIndexNames), true);
  assert.equal(isAMadeUpValue("str(len(keys_by_line))", loopIndexNames), true);
  assert.equal(isAMadeUpValue("nextLineNumber++", loopIndexNames), true);
  assert.equal(isAMadeUpValue("shipment.orderNumber()", loopIndexNames), false);
});

const PYTHON_YARD = {
  "yard/pyproject.toml": ["[project]", "name = \"yard\""],
  "yard/slots/api.py": ["from dataclasses import dataclass", "", "", "@dataclass(frozen=True)", "class PickupRequest:", "    request_key: str", "    parcel_code: str", "    crate_count: int", "", "", "@dataclass(frozen=True)", "class PickupEstimate:", "    request_key: str", "    slot: str"],
  "yard/slots/planner.py": ["from dataclasses import dataclass", "", "", "@dataclass(frozen=True)", "class YardItem:", "    position: int", "    parcel_code: str", "    crate_count: int"],
  "yard/slots/service.py": [
    "from slots.api import PickupEstimate, PickupRequest",
    "from slots.planner import YardItem",
    "",
    "",
    "class PickupEstimationService:",
    "    def __init__(self, yard_planner):",
    "        self.yard_planner = yard_planner",
    "",
    "    def estimate(self, requests: list[PickupRequest]) -> list[PickupEstimate]:",
    "        items = []",
    "        for request in requests:",
    "            items.append(YardItem(len(items) + 1, request.parcel_code, request.crate_count))",
    "        slots_by_position = self.yard_planner.plan_slots(items)",
    "        estimates = []",
    "        for index, request in enumerate(requests):",
    "            slot = slots_by_position[items[index].position]",
    "            estimates.append(PickupEstimate(request.request_key, slot))",
    "        return estimates",
  ],
  "yard/quotes/drafting.py": [
    "from slots.api import PickupRequest",
    "from slots.service import PickupEstimationService",
    "",
    "",
    "class QuoteDrafting:",
    "    def __init__(self, pickup_estimation: PickupEstimationService):",
    "        self.pickup_estimation = pickup_estimation",
    "",
    "    def draft_pickup_slots(self, shipments):",
    "        shipments_by_key = {}",
    "        requests = []",
    "        for shipment in shipments:",
    "            request_key = str(len(shipments_by_key))",
    "            shipments_by_key[request_key] = shipment",
    "            requests.append(PickupRequest(request_key, shipment.parcel_code, shipment.crate_count))",
    "        slots_by_shipment = {}",
    "        for estimate in self.pickup_estimation.estimate(requests):",
    "            slots_by_shipment[shipments_by_key[estimate.request_key]] = estimate.slot",
    "        return slots_by_shipment",
  ],
};

test("should list the same matching key in Python when a caller keys its requests by the size of a growing dictionary", () => {
  // given
  const change = PYTHON_YARD;

  // when
  const tree = walkedTreeOf(change);

  // then
  const [matchingKey] = matchingKeysOf(methodNamed(tree, "PickupEstimationService#estimate"));
  assert.equal(matchingKey.key, "PickupRequest.request_key");
  assert.deepEqual(rolesOf(matchingKey), [
    ["made", "request_key", "drafting.py", 13],
    ["made", "request_key", "drafting.py", 14],
    ["made", "request_key", "drafting.py", 15],
    ["made", "position", "service.py", 12],
    ["carried", "position", "service.py", 13],
    ["carried", "request_key", "service.py", 17],
    ["matched", "request_key", "drafting.py", 18],
    ["matched", "position", "service.py", 16],
  ]);
});
