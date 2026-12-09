import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts, fileReadingOf } from "./scratch-change.mjs";


const spansOf = (filePath, lines) => {
  const reading = fileReadingOf(filePath, lines);
  return reading.tags.map(tag => `${tag.scale} ${tag.name} ${reading.readSpan(tag).from}-${reading.readSpan(tag).to}`);
};

const LANGUAGES = [
  {
    language: "Java",
    path: "harbour/src/main/java/com/example/ferry/Timetable.java",
    lines: [
      "public class Timetable {",
      "    public Departure next(Berth berth) {",
      "        return departures.after(berth);",
      "    }",
      "",
      "    public void cancel(Departure departure)",
      "            throws UnknownDepartureException {",
      "        departures.remove(departure);",
      "    }",
      "    // the harbour master keeps the paper copy",
      "}",
      "",
    ],
    spans: ["CLASS Timetable 1-11", "METHOD next 2-4", "METHOD cancel 6-9"],
  },
  {
    language: "TypeScript",
    path: "harbour/web/src/timetable/timetable.ts",
    lines: [
      "export class Timetable {",
      "  next(berth: Berth): Departure {",
      "    return this.departures.after(berth);",
      "  }",
      "",
      "  cancel(departure: Departure): void {",
      "    this.log(`cancelled ${departure.id} at ${departure.berth}`);",
      "    this.departures.remove(departure);",
      "  }",
      "}",
      "",
      "export default Timetable;",
    ],
    spans: ["CLASS Timetable 1-10", "METHOD next 2-4", "METHOD cancel 6-9"],
  },
  {
    language: "Kotlin",
    path: "harbour/src/main/kotlin/Timetable.kt",
    lines: [
      "class Timetable {",
      "    fun next(berth: Berth): Departure {",
      "        return departures.after(berth)",
      "    }",
      "",
      "    fun cancel(departure: Departure) {",
      "        departures.remove(departure)",
      "    }",
      "}",
    ],
    spans: ["CLASS Timetable 1-9", "METHOD next 2-4", "METHOD cancel 6-8"],
  },
  {
    language: "Python",
    path: "harbour/timetable.py",
    lines: [
      "class Timetable:",
      "    def next(self, berth):",
      "        return self.departures.after(berth)",
      "",
      "    def cancel(",
      "        self,",
      "        departure,",
      "    ):",
      "        \"\"\"Removes a departure.",
      "",
      "Kept for the paper copy.",
      "        \"\"\"",
      "        self.departures.remove(departure)",
      "",
      "",
      "if __name__ == \"__main__\":",
      "    Timetable().cancel(None)",
    ],
    spans: ["CLASS Timetable 1-13", "METHOD next 2-3", "METHOD cancel 5-13"],
  },
];

for (const { language, path: filePath, lines, spans } of LANGUAGES) {
  test(`should end the range of the last ${language} method of a class at the method's own closing line, not at the class's`, () => {
    // given
    const fileLines = lines;

    // when
    const read = spansOf(filePath, fileLines);

    // then
    assert.deepEqual(read, spans);
  });
}
