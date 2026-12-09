import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));

const FILE = "src/Greenhouse.java";

const createMethod = (name, parameters) => ({ name, parameters: parameters.map(([parameterName, type]) => ({ name: parameterName, type })) });

const holdsTheSignatureOf = (source, method) => {
  const repositoryRoot = createTemporaryFolder("design-annotated-parameters-");
  fs.mkdirSync(path.join(repositoryRoot, "src"));
  fs.writeFileSync(path.join(repositoryRoot, FILE), source);
  return readCurrentTree(repositoryRoot).holdsTheSignature(FILE, method);
};

test("should match a signature when a parameter holds a placeholder annotation", () => {
  // given
  const source = 'class Greenhouse { void setLimit(@Value("${greenhouse.limit}") int limit) {} }';

  // when
  const holds = holdsTheSignatureOf(source, createMethod("setLimit", [["limit", "int"]]));

  // then
  assert.equal(holds, true);
});

test("should match a signature when a parameter holds a qualifier annotation next to another parameter", () => {
  // given
  const source = 'class Greenhouse { void water(@Qualifier("a") Valve valve, String bedId) {} }';

  // when
  const holds = holdsTheSignatureOf(source, createMethod("water", [["valve", "Valve"], ["bedId", "String"]]));

  // then
  assert.equal(holds, true);
});

test("should match a signature when an annotation holds named values with a comma", () => {
  // given
  const source = "class Greenhouse { void name(@Size(min = 1, max = 3) String label, int count) {} }";

  // when
  const holds = holdsTheSignatureOf(source, createMethod("name", [["label", "String"], ["count", "int"]]));

  // then
  assert.equal(holds, true);
});

test("should match a signature when a string of an annotation holds a closing parenthesis and a comma", () => {
  // given
  const source = 'class Greenhouse { void tag(@Pattern(regexp = "[a-z),]+") String label, int count) {} }';

  // when
  const holds = holdsTheSignatureOf(source, createMethod("tag", [["label", "String"], ["count", "int"]]));

  // then
  assert.equal(holds, true);
});

test("should match a signature when 1 parameter holds 2 annotations", () => {
  // given
  const source = 'class Greenhouse { void tag(@NotNull @Size(max = 3) @Value("${x}") String label) {} }';

  // when
  const holds = holdsTheSignatureOf(source, createMethod("tag", [["label", "String"]]));

  // then
  assert.equal(holds, true);
});

test("should match a signature when the parameter list with annotations spans lines", () => {
  // given
  const source = `class Greenhouse {
  void plant(
      @Value("\${greenhouse.limit}") int limit,
      @Qualifier("a")
      Valve valve,
      String bedId
  ) {}
}`;

  // when
  const holds = holdsTheSignatureOf(source, createMethod("plant", [["limit", "int"], ["valve", "Valve"], ["bedId", "String"]]));

  // then
  assert.equal(holds, true);
});

test("should match a signature when a Kotlin, TypeScript or C# parameter holds an annotation, a decorator or an attribute", () => {
  // given
  const kotlin = 'class Greenhouse { fun setLimit(@Value("\\${x}") limit: Int, bedId: String): Unit {} }';
  const typescript = 'class Greenhouse { setLimit(@Inject("a)b") limit: number, bedId: string): void {} }';
  const csharp = 'class Greenhouse { void SetLimit([Range(1, 3)] int limit, [FromBody] Bed bed) {} }';

  // when
  const holds = [
    holdsTheSignatureOf(kotlin, createMethod("setLimit", [["limit", "Int"], ["bedId", "String"]])),
    holdsTheSignatureOf(typescript, createMethod("setLimit", [["limit", "number"], ["bedId", "string"]])),
    holdsTheSignatureOf(csharp, createMethod("SetLimit", [["limit", "int"], ["bed", "Bed"]])),
  ];

  // then
  assert.deepEqual(holds, [true, true, true]);
});

test("should not match a signature when the annotated parameter list holds another count", () => {
  // given
  const source = 'class Greenhouse { void setLimit(@Value("${x}") int limit, int extra) {} }';

  // when
  const holds = holdsTheSignatureOf(source, createMethod("setLimit", [["limit", "int"]]));

  // then
  assert.equal(holds, false);
});
