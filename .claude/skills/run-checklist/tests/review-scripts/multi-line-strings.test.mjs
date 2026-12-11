import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { asText, extractedChange, abstractionsOf, removeScratchRepositories, scripts, fileReadingOf } from "./scratch-change.mjs";

const { readDeclarations } = await import(path.join(scripts, "code/extract/walk/SourceWalk.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { numberFileLines, SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));
const { collectComments } = await import(path.join(scripts, "code/inputs/source/lines/CommentLines.mjs"));

test.after(removeScratchRepositories);

const tagsOf = (filePath, lines) => {
  const reading = fileReadingOf(filePath, lines);
  return reading.tags.map(tag => `${tag.line} ${tag.scale} ${tag.name} ${reading.readSpan(tag).from}-${reading.readSpan(tag).to}`);
};

const indexedOf = (filePath, lines) => readDeclarations(SourceText.createForFile(filePath, lines, findDriver(filePath))).map(found => `${found.line} ${found.scale} ${found.name}`);

const commentTextsOf = (filePath, lines) => collectComments(numberFileLines(lines), findDriver(filePath)).map(comment => `${comment.from}-${comment.to} ${comment.text}`);

const FARE_REPORT_JAVA = "harbour/src/main/java/com/example/ferry/FareReport.java";

const fareReportJava = ({ zoneField = "zone(code) {" } = {}) => [
  "public class FareReport {",
  "    private static final String QUERY = \"\"\"",
  `        select ${zoneField}`,
  "          total(price) {",
  "        // the crossings of one season",
  "        \"\"\";",
  "",
  "    public List<Fare> fares() {",
  "        return run(QUERY);",
  "    }",
  "}",
];

test("should read no line inside a Java text block as a declaration or a comment, and read the field that holds it as a named value", () => {
  // given
  const lines = fareReportJava();

  // when
  const tags = tagsOf(FARE_REPORT_JAVA, lines);
  const indexed = indexedOf(FARE_REPORT_JAVA, lines);
  const comments = commentTextsOf(FARE_REPORT_JAVA, lines);

  // then
  assert.deepEqual(tags, ["1 CLASS FareReport 1-11", "2 VARIABLE QUERY 2-6", "8 METHOD fares 8-10"]);
  assert.deepEqual(indexed, ["1 CLASS FareReport", "2 VARIABLE QUERY", "8 METHOD fares"]);
  assert.deepEqual(comments, []);
});

test("should give a change inside a Java text block to the field that holds it, and keep the method below it out of the change", () => {
  // given
  const base = { [FARE_REPORT_JAVA]: fareReportJava() };
  const change = { [FARE_REPORT_JAVA]: fareReportJava({ zoneField: "zone(code, season) {" }) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(abstractionsOf(tree, FARE_REPORT_JAVA).map(asText), [
    "CLASS FareReport INTERNALS_CHANGED 1-11",
    "VARIABLE FareReport#QUERY BOUNDARY_CHANGED 2-6",
  ]);
});

const STRING_FAMILIES = [
  {
    language: "Kotlin raw string",
    path: "harbour/src/main/kotlin/FareTable.kt",
    lines: [
      "class FareTable {",
      "    private val query = \"\"\"",
      "        fun zone(code: String) {",
      "        // the crossings of one season",
      "    \"\"\"",
      "",
      "    fun fares(): List<Fare> {",
      "        return run(query)",
      "    }",
      "}",
    ],
    tags: ["1 CLASS FareTable 1-10", "2 VARIABLE query 2-5", "7 METHOD fares 7-9"],
  },
  {
    language: "Scala raw string",
    path: "harbour/src/main/scala/FareTable.scala",
    lines: [
      "object FareTable {",
      "  val query = \"\"\"",
      "    def zone(code: String) = {",
      "    // the crossings of one season",
      "  \"\"\"",
      "",
      "  def fares(): Seq[Fare] = run(query)",
      "}",
    ],
    tags: ["1 CLASS FareTable 1-8", "2 VARIABLE query 2-5", "7 METHOD fares 7-7"],
  },
  {
    language: "Swift multi-line string",
    path: "harbour/Sources/FareTable.swift",
    lines: [
      "struct FareTable {",
      "    let query = \"\"\"",
      "        func zone(code: String) {",
      "        // the crossings of one season",
      "        \"\"\"",
      "",
      "    func fares() -> [Fare] {",
      "        return run(query)",
      "    }",
      "}",
    ],
    tags: ["1 CLASS FareTable 1-10", "2 VARIABLE query 2-5", "7 METHOD fares 7-9"],
  },
  {
    language: "C# raw and verbatim strings",
    path: "harbour/Fares/FareTable.cs",
    lines: [
      "public class FareTable",
      "{",
      "    private const string Query = \"\"\"",
      "        public void Zone(string code)",
      "        // the crossings of one season",
      "        \"\"\";",
      "    private const string Legacy = @\"",
      "        public void Harbour(string code)",
      "        // the \"\"old\"\" crossings",
      "        \";",
      "",
      "    public List<Fare> Fares()",
      "    {",
      "        return Run(Query);",
      "    }",
      "}",
    ],
    tags: ["1 CLASS FareTable 1-16", "3 VARIABLE Query 3-6", "7 VARIABLE Legacy 7-10", "12 METHOD Fares 12-15"],
  },
  {
    language: "Go raw string",
    path: "harbour/fares/fares.go",
    lines: [
      "package fares",
      "",
      "const query = `",
      "func zone(code string) {",
      "// the crossings of one season",
      "`",
      "",
      "func Fares() []Fare {",
      "\treturn run(query)",
      "}",
    ],
    tags: ["3 VARIABLE query 3-6", "8 METHOD Fares 8-10"],
  },
  {
    language: "Rust raw string",
    path: "harbour/src/fares.rs",
    lines: [
      "const QUERY: &str = r#\"",
      "fn zone(code: &str) {",
      "// the \"quoted\" crossings of one season",
      "\"#;",
      "",
      "fn fares() -> Vec<Fare> {",
      "    run(QUERY)",
      "}",
    ],
    tags: ["1 VARIABLE QUERY 1-4", "6 METHOD fares 6-8"],
  },
  {
    language: "Python triple-quoted strings",
    path: "harbour/fares/table.py",
    lines: [
      "QUERY = \"\"\"",
      "def zone(code):",
      "# the crossings of one season",
      "\"\"\"",
      "LEGACY = '''",
      "class Harbour:",
      "'''",
      "",
      "",
      "def fares():",
      "    return run(QUERY)",
    ],
    tags: ["1 VARIABLE QUERY 1-4", "5 VARIABLE LEGACY 5-7", "10 METHOD fares 10-11"],
  },
  {
    language: "Ruby heredoc",
    path: "harbour/lib/fare_table.rb",
    lines: [
      "class FareTable",
      "  QUERY = <<~SQL",
      "    def zone(code)",
      "    # the crossings of one season",
      "  SQL",
      "",
      "  def fares",
      "    run(QUERY)",
      "  end",
      "end",
    ],
    tags: ["1 CLASS FareTable 1-10", "2 VARIABLE QUERY 2-5", "7 METHOD fares 7-9"],
  },
  {
    language: "PHP heredoc",
    path: "harbour/src/FareTable.php",
    lines: [
      "<?php",
      "class FareTable",
      "{",
      "    const QUERY = <<<SQL",
      "        function zone($code) {",
      "        # the crossings of one season",
      "        SQL;",
      "",
      "    public function fares()",
      "    {",
      "        return $this->run(self::QUERY);",
      "    }",
      "}",
    ],
    tags: ["2 CLASS FareTable 2-13", "4 VARIABLE QUERY 4-7", "9 METHOD fares 9-12"],
  },
];

for (const family of STRING_FAMILIES) {
  test(`should read no line inside a ${family.language} as a declaration or a comment, and read the value that holds it as a named value`, () => {
    // given
    const { lines } = family;

    // when
    const tags = tagsOf(family.path, lines);
    const comments = commentTextsOf(family.path, lines);

    // then
    assert.deepEqual(tags, family.tags);
    assert.deepEqual(comments, []);
  });
}

const BERTHS_PY = "harbour/fares/berths.py";

const berthsPy = [
  "class Berth:",
  "    \"\"\"A place where one ferry moors.",
  "",
  "    # a berth is never shared",
  "    \"\"\"",
  "",
  "    def moor(self, ferry):",
  "        \"\"\"Moors the ferry unless the berth is taken.\"\"\"",
  "        # the harbour master decides on a tie",
  "        return self.free and ferry.fits(self)",
];

test("should read each Python docstring as one comment, once, with no hash line inside it read on its own", () => {
  // given
  const lines = berthsPy;

  // when
  const comments = commentTextsOf(BERTHS_PY, lines);
  const tags = tagsOf(BERTHS_PY, lines);

  // then
  assert.deepEqual(comments, [
    "2-5 A place where one ferry moors. # a berth is never shared",
    "8-9 Moors the ferry unless the berth is taken. the harbour master decides on a tie",
  ]);
  assert.deepEqual(tags, ["1 CLASS Berth 1-10", "7 METHOD moor 7-10"]);
});
