import test from "node:test";
import assert from "node:assert/strict";
import { fileReadingOf } from "./scratch-change.mjs";

const spansOf = (filePath, lines) => {
  const reading = fileReadingOf(filePath, lines);
  return reading.tags.map(tag => `${tag.scale} ${tag.name} ${reading.readSpan(tag).from}-${reading.readSpan(tag).to}`);
};

const LOCKER_PATH = "lockers/src/main/java/com/example/lockers/Locker.java";

test("should end the span of an interface method on its declaration line, not on the blank line or the closing brace after it", () => {
  // given
  const lines = [
    "public interface Locker {",
    "    String assign(Parcel parcel);",
    "",
    "    int count();",
    "}",
    "",
  ];

  // when
  const spans = spansOf(LOCKER_PATH, lines);

  // then
  assert.deepEqual(spans, ["CLASS Locker 1-5", "METHOD assign 2-2", "METHOD count 4-4"]);
});

test("should keep the span of an interface default method and of a class method with a body", () => {
  // given
  const lines = [
    "public interface Locker {",
    "    String assign(Parcel parcel);",
    "",
    "    default int count() {",
    "        return 1;",
    "    }",
    "}",
    "",
    "class Wall implements Locker {",
    "    public String assign(Parcel parcel) {",
    "        return \"wall\";",
    "    }",
    "}",
  ];

  // when
  const spans = spansOf(LOCKER_PATH, lines);

  // then
  assert.deepEqual(spans, ["CLASS Locker 1-7", "METHOD assign 2-2", "METHOD count 4-6", "CLASS Wall 9-13", "METHOD assign 10-12"]);
});

const BODILESS_DECLARATIONS = [
  {
    language: "Java with a trailing comment",
    path: LOCKER_PATH,
    lines: ["public interface Locker {", "    String assign(Parcel parcel); // the slot", "", "    int count();", "}", ""],
    spans: ["CLASS Locker 1-5", "METHOD assign 2-2", "METHOD count 4-4"],
  },
  {
    language: "Kotlin",
    path: "lockers/src/main/kotlin/Locker.kt",
    lines: ["interface Locker {", "    fun assign(parcel: Parcel): String", "", "    fun count(): Int", "}", ""],
    spans: ["CLASS Locker 1-5", "METHOD assign 2-2", "METHOD count 4-4"],
  },
  {
    language: "Scala",
    path: "lockers/src/main/scala/Locker.scala",
    lines: ["trait Locker {", "  def assign(parcel: Parcel): String", "", "  def count(): Int", "}", ""],
    spans: ["CLASS Locker 1-5", "METHOD assign 2-2", "METHOD count 4-4"],
  },
  {
    language: "Swift",
    path: "lockers/Sources/Locker.swift",
    lines: ["protocol Locker {", "    func assign(parcel: Parcel) -> String", "", "    func count() -> Int", "}", ""],
    spans: ["CLASS Locker 1-5", "METHOD assign 2-2", "METHOD count 4-4"],
  },
];

for (const { language, path: filePath, lines, spans } of BODILESS_DECLARATIONS) {
  test(`should end the span of the last ${language} interface method on its declaration line`, () => {
    // given
    const fileLines = lines;

    // when
    const read = spansOf(filePath, fileLines);

    // then
    assert.deepEqual(read, spans);
  });
}

test("should keep the span of a Kotlin method with an expression body", () => {
  // given
  const lines = [
    "class Locker {",
    "    fun count(): Int = 1",
    "",
    "    fun size(parcel: Parcel) = when {",
    "        parcel.isLarge() -> 2",
    "        else -> 1",
    "    }",
    "}",
    "",
  ];

  // when
  const spans = spansOf("lockers/src/main/kotlin/Locker.kt", lines);

  // then
  assert.deepEqual(spans, ["CLASS Locker 1-8", "METHOD count 2-2", "METHOD size 4-7"]);
});
