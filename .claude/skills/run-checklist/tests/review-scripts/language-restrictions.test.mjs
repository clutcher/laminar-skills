import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { isTestPath } = await import(path.join(scripts, "code/inputs/source/TestCode.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { SourceFile } = await import(path.join(scripts, "code/extract/abstractions/module/generic/reading/SourceFile.mjs"));
const { readCallEffects } = await import(path.join(scripts, "code/extract/finders/LanguageStrategies.mjs"));
const holdsAHiddenDependency = (lines, language) => readCallEffects(language).holdsAHiddenDependency(lines);
const { staysInMemoryByShape } = await import(path.join(scripts, "code/extract/abstractions/method/generic/calls/InMemoryCalls.mjs"));

test("should read a test file by the naming of its own language and by a test folder in every language", () => {
  // given
  const named = ["ferries/sailings_test.go", "orders/OrderTotalTest.java", "billing/test_invoice.py", "web/cart.spec.ts"];
  const namedForAnotherLanguage = ["web/CartTest.ts", "billing/invoice_test.java"];
  const inATestFolder = "web/src/__tests__/cart.ts";

  // when
  const read = path => isTestPath(path);

  // then
  assert.deepEqual(named.map(read), [true, true, true, true]);
  assert.deepEqual(namedForAnotherLanguage.map(read), [false, false]);
  assert.equal(read(inATestFolder), true);
});

test("should read a Go method with a receiver in a Go file and not in a Python file that holds the same line", () => {
  // given
  const head = "func (s *SailingStore) Open(id string) error {";

  // when
  const inGo = findDriver("ferries/sailings.go").readDeclaration(head);
  const inPython = findDriver("ferries/sailings.py").readDeclaration(head);

  // then
  assert.deepEqual({ name: inGo.name, scope: inGo.scope }, { name: "Open", scope: "SailingStore" });
  assert.notEqual(inPython.scope, "SailingStore");
});

test("should read the environment of a TypeScript process as a hidden dependency only in TypeScript", () => {
  // given
  const line = "const region = process.env.REGION;";

  // when
  const inTypeScript = holdsAHiddenDependency([line], "javascript");
  const inGo = holdsAHiddenDependency([line], "golang");

  // then
  assert.equal(inTypeScript, true);
  assert.equal(inGo, false);
});

test("should keep a LINQ selection in memory in C# and not a query builder call of the same name in Go", () => {
  // given
  const select = { callee: "Select", args: 1 };

  // when
  const inCSharp = staysInMemoryByShape(select, "csharp");
  const inGo = staysInMemoryByShape(select, "golang");

  // then
  assert.equal(inCSharp, true);
  assert.equal(inGo, false);
});

test("should read a dotted import as a path to a type in Kotlin and not in Swift or Dart, which import no type by a dotted path", () => {
  // given
  const kotlin = new SourceFile("app/src/main/kotlin/com/example/ferry/Sailings.kt", ["import com.example.ferry.timetable.SailingTable"], []);
  const swift = new SourceFile("app/Sources/Ferry/Sailings.swift", ["import Ferry.SailingTable"], []);
  const dart = new SourceFile("app/lib/ferry/sailings.dart", ["import 'package:ferry/sailing_table.dart' as SailingTable;"], []);

  // when
  const read = [kotlin, swift, dart].map(file => file.findImport("SailingTable"));

  // then
  assert.deepEqual(read[0], { full: "com.example.ferry.timetable.SailingTable", container: "com.example.ferry.timetable", bySpecifier: false });
  assert.deepEqual(read.slice(1), [null, null]);
});
