import test, { after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { ABSTRACTIONS_SCRIPTS_FOLDER, REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";
import { convertChange } from "./codeRunFixture.mjs";
import { removeScratchRepositories } from "../review-scripts/scratch-change.mjs";

const { listAbstractionFields } = await import("./handBuiltFilesFixture.mjs");
const { isStatedInTheLines } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../abstractions/StatedTextMatch.mjs"));

const ORDER = [
  "package com.shop;",
  "",
  "public record Order(Long id,",
  "        String customerFirstName, String customerLastName,",
  "        @Column(\"a,address\") String customerEmail,",
  "        Map<String, List<Item>> itemsBySku, Map<String, Integer> countsBySku) {",
  "    public static final Order NONE = null;",
  "    public record SupportCall(String agentName, Instant calledAt) {}",
  "    public void open() {} public void close() {}",
  "}",
];

const PARCEL_STATUS = ["package com.shop;", "", "public enum ParcelStatus {", "    PACKED(\"p,1\"), SENT(\"s\"), @Deprecated LOST(\"l\");", "    private final String code;", "}"];

const DEPOT = [
  "package com.shop;",
  "",
  "public class Depot {",
  "    public Map<String, Integer> stockBySku = Map.of(\"a\", 1), reserved;",
  "    public static final int LIMIT = 3;",
  "    static int openCount;",
  "}",
];

const PERIOD = ["package com.shop;", "", "public record Period(@Size(min = 1, max = 2) String label) {}"];

const BASKET = ["package com.shop", "", "data class Basket(val id: String, var linesBySku: Map<String, List<Item>> = emptyMap(), val note: String = \"a, b\") {", "    companion object { const val MAXIMUM = 2 }", "}"];

const RECEIPT = ["export class Receipt {", "  lines: Map<string, number> = new Map(); tag = 'a;b';", "  static readonly NONE = 1;", "}", "export interface Money { amount: number, currency: string }"];

const CRATE = ["class Crate:", "    street: str; city: str = \"a, b\"", "    LIMIT = 3", "", "    def __init__(self, a):", "        self.row = a; self.shelf = a"];

const SETTINGS = ["lending:", "  reminders:", "    days-before-due: 3", "    execution:", "      pool-size: 4"];

const shop = convertChange({ "README.md": ["# Shop"] }, {
  "src/main/java/com/shop/Order.java": ORDER,
  "src/main/java/com/shop/ParcelStatus.java": PARCEL_STATUS,
  "src/main/java/com/shop/Depot.java": DEPOT,
  "src/main/java/com/shop/Period.java": PERIOD,
  "src/main/kotlin/com/shop/Basket.kt": BASKET,
  "src/web/receipt.ts": RECEIPT,
  "src/py/crate.py": CRATE,
  "src/main/resources/application.yml": SETTINGS,
});

const listMembers = (name, kind) => listAbstractionFields(shop.abstractionsFile, shop.findNamed(name).id)[kind];

const listTexts = (name, kind) => listMembers(name, kind).map(({ visiblePart }) => visiblePart);

after(removeScratchRepositories);

test("should give each record component its own declaration when a line declares several", () => {
  assert.deepEqual(listTexts("Order", "publicFields"), [
    "Long id",
    "String customerFirstName",
    "String customerLastName",
    "@Column(\"a,address\") String customerEmail,",
    "Map<String, List<Item>> itemsBySku",
    "Map<String, Integer> countsBySku",
  ]);
});

test("should give a method its own declaration when another method stands on its line", () => {
  assert.deepEqual(listTexts("Order", "publicMethods"), ["public void open() {}"]);
});

test("should give an enum value its own declaration when a line declares several", () => {
  assert.deepEqual(listTexts("ParcelStatus", "publicFields"), ["PACKED(\"p,1\")", "SENT(\"s\")", "@Deprecated LOST(\"l\")"]);
});

test("should give a field its own declaration when its Java, Kotlin, TypeScript or Python line holds more", () => {
  assert.deepEqual(listTexts("Depot", "publicFields"), ["public Map<String, Integer> stockBySku = Map.of(\"a\", 1)", "static int openCount;"]);
  assert.deepEqual(listTexts("Basket", "publicFields").slice(0, 3), ["val id: String", "var linesBySku: Map<String, List<Item>> = emptyMap()", "val note: String = \"a, b\""]);
  assert.deepEqual(listTexts("Receipt", "publicFields"), ["lines: Map<string, number> = new Map()"]);
  assert.deepEqual(listTexts("Money", "publicFields"), ["amount: number", "currency: string"]);
  assert.deepEqual(listTexts("Crate", "publicFields"), ["street: str", "self.row = a"]);
});

test("should keep each quoted text on its line when the text is a part of the line", () => {
  // when
  const statedTexts = shop.abstractionsFile.abstractions.map(({ visiblePart }) => visiblePart).filter(statedText => statedText?.place.source === "source/src/main/java/com/shop/Order.java");

  // then
  for (const { text, place } of statedTexts) assert.ok(isStatedInTheLines(text, ORDER, place), text);
});

test("should list no argument of an annotation among the fields of a class", () => {
  assert.deepEqual(listMembers("Period", "publicFields").filter(({ name }) => name === "min" || name === "max"), []);
});

test("should list no nested type among the fields of a class", () => {
  assert.equal(shop.findNamed("SupportCall").mention, "not as a part");
  assert.equal(shop.findNamed("Companion").mention, "not as a part");
});

test("should list no static constant among the fields of a class", () => {
  for (const name of ["NONE", "LIMIT", "MAXIMUM"]) assert.equal(shop.findNamed(name).mention, "not as a part", name);
});

test("should keep a group of configuration keys among the parts of the group around it", () => {
  assert.equal(shop.findNamed("execution").mention, undefined);
});
