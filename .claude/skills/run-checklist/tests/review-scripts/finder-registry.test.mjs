import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { FinderContext } = await import(path.join(scripts, "code/extract/finders/FinderContext.mjs"));
const { METHOD_FINDER_REGISTRY } = await import(path.join(scripts, "code/extract/abstractions/method/index.mjs"));
const { MODULE_FINDER_REGISTRY } = await import(path.join(scripts, "code/extract/abstractions/module/index.mjs"));
const { APPLICATION_FINDER_REGISTRY } = await import(path.join(scripts, "code/extract/abstractions/application/index.mjs"));

test("should pick the language finder for a Java order service and leave framework finders to a context that names them", () => {
  // given
  const java = FinderContext.createForLanguage("java");
  const javaWithSpring = new FinderContext({ language: "java", frameworks: ["spring"] });

  // when
  const finder = METHOD_FINDER_REGISTRY.findFinder(java);
  const plainRoles = METHOD_FINDER_REGISTRY.findRoleFinders(java).map(roleFinder => roleFinder.framework);
  const springRoles = METHOD_FINDER_REGISTRY.findRoleFinders(javaWithSpring).map(roleFinder => roleFinder.framework);

  // then
  assert.equal(finder.language, "java");
  assert.equal(finder.framework, null);
  assert.ok(plainRoles.every(framework => framework === null));
  assert.ok(springRoles.includes("spring"));
});

test("should pick the Spring Modulith module finder only for a context that names the framework", () => {
  // given
  const java = FinderContext.createForLanguage("java");
  const javaWithModulith = new FinderContext({ language: "java", frameworks: ["spring-modulith"] });

  // when
  const plain = MODULE_FINDER_REGISTRY.findFinder(java);
  const roles = MODULE_FINDER_REGISTRY.findRoleFinders(javaWithModulith);

  // then
  assert.equal(plain.framework, null);
  assert.deepEqual(roles.map(role => role.framework), ["spring-modulith"]);
});

test("should apply the Maven finder to the pom of the orders application and not to its Java sources", () => {
  // given
  const maven = APPLICATION_FINDER_REGISTRY.finders.find(finder => finder.buildSystem === "maven");

  // when
  const appliesToThePom = maven.appliesTo(new FinderContext({ file: "orders/pom.xml" }));
  const appliesToASource = maven.appliesTo(new FinderContext({ language: "java", file: "orders/src/main/java/com/example/orders/OrderService.java" }));

  // then
  assert.equal(appliesToThePom, true);
  assert.equal(appliesToASource, false);
});

test("should find no finder for a language no face reads", () => {
  // given
  const unknown = FinderContext.createForLanguage("cobol");

  // when
  const finder = METHOD_FINDER_REGISTRY.findFinder(unknown);

  // then
  assert.equal(finder, null);
});
