import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { holdsTheFramework } = await import(path.join(scripts, "code/extract/abstractions/application/generic/frameworks/FrameworkPresence.mjs"));

test("should find a framework already listed for an order service by its name", () => {
  // given
  const listed = [{ name: "spring", foundBy: "JvmSpringClassFinder" }, { name: "junit", foundBy: "JvmJunitMethodRoleFinder" }];

  // when
  const holdsSpring = holdsTheFramework(listed, "spring");

  // then
  assert.equal(holdsSpring, true);
});

test("should not find a framework that the order service does not list", () => {
  // given
  const listed = [{ name: "spring", foundBy: "JvmSpringClassFinder" }];

  // when
  const holdsMockito = holdsTheFramework(listed, "mockito");

  // then
  assert.equal(holdsMockito, false);
});
