import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { removeScratchRepositories, scratchChange, scripts, WalkedExtract } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));

test.after(() => removeScratchRepositories());

const BERTHS_FOLDER = "marina/src/main/kotlin/com/example/marina/berths";
const KIOSK_FOLDER = "kiosk";
const FERRY_FOLDER = "ferry";
const PIER_FOLDER = "services/pier";

const HARBOUR_BASE = {
  "settings.gradle.kts": ["rootProject.name = \"harbour\"", "include(\"marina\")"],
  "marina/build.gradle.kts": ["plugins {", "    kotlin(\"jvm\") version \"2.0.21\"", "}"],
  [`${BERTHS_FOLDER}/BerthRequest.kt`]: ["package com.example.marina.berths", "", "data class BerthRequest(val boatName: String)"],
  "ferry/pom.xml": ["<project>", "  <artifactId>ferry</artifactId>", "  <version>1.0.0</version>", "</project>"],
  "ferry/src/main/java/com/example/ferry/Crossing.java": ["package com.example.ferry;", "", "public record Crossing(String from, String to) {", "}"],
  "kiosk/package.json": ["{", "  \"name\": \"kiosk\",", "  \"version\": \"1.0.0\"", "}"],
  "kiosk/ticketPrice.js": ["export function findTicketPrice(ride) {", "  return ride.basePrice;", "}"],
  "services/lighthouse/pom.xml": ["<project>", "  <artifactId>lighthouse</artifactId>", "</project>"],
  "services/lighthouse/src/main/java/com/example/lighthouse/Beacon.java": ["package com.example.lighthouse;", "", "public record Beacon(String name) {", "}"],
};

const HARBOUR_CHANGE = {
  "marina/build.gradle.kts": ["plugins {", "    kotlin(\"jvm\") version \"2.0.21\"", "}", "", "version = \"1.1.0\""],
  [`${BERTHS_FOLDER}/BerthRequest.kt`]: ["package com.example.marina.berths", "", "data class BerthRequest(val boatName: String, val lengthInMetres: Int)"],
  "ferry/pom.xml": ["<project>", "  <artifactId>ferry</artifactId>", "  <version>1.1.0</version>", "</project>"],
  "kiosk/package.json": ["{", "  \"name\": \"kiosk\",", "  \"version\": \"1.1.0\"", "}"],
  "kiosk/ticketPrice.js": ["export function findTicketPrice(ride, discount) {", "  return ride.basePrice - discount;", "}"],
  "services/pier/pom.xml": ["<project>", "  <artifactId>pier</artifactId>", "</project>"],
};

const extractTheHarbourChange = () => new WalkedExtract(ChangeReader.createFromRevisions(scratchChange(HARBOUR_BASE, HARBOUR_CHANGE).repository, "main...change", [], [])).run();

const listFoldersWithAModule = tree => tree.listEveryAbstraction().filter(abstraction => abstraction.scale === "MODULE").map(abstraction => abstraction.path);

const listApplications = tree => tree.listEveryAbstraction().filter(abstraction => abstraction.scale === "APPLICATION").map(abstraction => abstraction.path);

test("should give no module to the ferry folder when the only file the change touches in it is its Maven build file", () => {
  // given
  const tree = extractTheHarbourChange();

  // when
  const folders = listFoldersWithAModule(tree);

  // then
  assert.equal(folders.includes(FERRY_FOLDER), false);
});

test("should keep the ferry application when the only file the change touches in it is its Maven build file", () => {
  // given
  const tree = extractTheHarbourChange();

  // when
  const applications = listApplications(tree);

  // then
  assert.equal(applications.includes(FERRY_FOLDER), true);
});

test("should keep the module of the kiosk folder when the change touches its package file and its ticket price code together", () => {
  // given
  const tree = extractTheHarbourChange();

  // when
  const folders = listFoldersWithAModule(tree);

  // then
  assert.equal(folders.includes(KIOSK_FOLDER), true);
});

test("should give the marina folder no module but keep the module of the berths folder when the change touches the marina build script and the berth request below it", () => {
  // given
  const tree = extractTheHarbourChange();

  // when
  const folders = listFoldersWithAModule(tree);

  // then
  assert.deepEqual({ marina: folders.includes("marina"), berths: folders.includes(BERTHS_FOLDER) }, { marina: false, berths: true });
});

test("should give no module to a new pier folder that holds only a Maven build file, nor to the services folder it joins", () => {
  // given
  const tree = extractTheHarbourChange();

  // when
  const folders = listFoldersWithAModule(tree);

  // then
  assert.deepEqual(folders.filter(folder => folder === PIER_FOLDER || folder === "services"), []);
});
