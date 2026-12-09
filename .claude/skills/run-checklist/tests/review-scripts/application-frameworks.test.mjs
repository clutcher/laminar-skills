import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ApplicationFrameworks, findFrameworksMarkedIn } = await import(path.join(scripts, "code/extract/abstractions/application/generic/frameworks/ApplicationFrameworks.mjs"));
const { METHOD_FINDER_REGISTRY } = await import(path.join(scripts, "code/extract/abstractions/method/index.mjs"));
const { findExitModule, findIoGlobalCallee } = await import(path.join(scripts, "code/extract/calls/ExitRoles.mjs"));
const { FinderContext } = await import(path.join(scripts, "code/extract/finders/FinderContext.mjs"));

const ORDERS_POM = { path: "orders/pom.xml", lines: ["org.springframework.boot:spring-boot-starter-web", "org.mockito:mockito-core"] };

test("should name Spring and Mockito for the orders application whose pom declares them, with the pom as evidence", () => {
  // given
  const applications = new ApplicationFrameworks(["orders/pom.xml", "billing/pom.xml"], [ORDERS_POM]);

  // when
  const orders = applications.listDeclaredFor("orders/src/main/java/com/example/orders/OrderController.java");
  const billing = applications.listDeclaredFor("billing/src/main/java/com/example/billing/InvoiceService.java");

  // then
  assert.deepEqual(orders.map(framework => framework.name), ["mockito", "spring"]);
  assert.equal(orders[1].evidence.kind, "DECLARED");
  assert.equal(orders[1].evidence.foundBy, "MavenApplicationFinder");
  assert.equal(orders[1].evidence.detail, "orders/pom.xml names org.springframework.boot:spring-boot-starter-web");
  assert.deepEqual(billing, []);
});

test("should name JUnit for a test file that imports it in a repository with no build file, and nothing for a comment that names it", () => {
  // given
  const testLines = ["package com.example.orders;", "", "import org.junit.jupiter.api.Test;", "", "class OrderTotalTest {", "  @Test", "  void shouldAddTheShippingFee() {}", "}"];
  const commentLines = ["// import org.junit.jupiter.api.Test;", "class OrderTotal {}"];

  // when
  const marked = findFrameworksMarkedIn("src/test/java/com/example/orders/OrderTotalTest.java", testLines);
  const commented = findFrameworksMarkedIn("src/main/java/com/example/orders/OrderTotal.java", commentLines);

  // then
  assert.deepEqual(marked, [{ name: "junit", foundBy: "JvmJunitMethodRoleFinder", line: 3, mark: "import org.junit.jupiter.api.Test;" }]);
  assert.deepEqual(commented, []);
});

test("should read no Java framework mark in a Python file that holds the same words", () => {
  // given
  const lines = ["# a script that prints org.springframework names", "names = ['import org.springframework.stereotype.Service;']"];

  // when
  const marked = findFrameworksMarkedIn("tools/print_names.py", lines);

  // then
  assert.deepEqual(marked, []);
});

test("should admit the Spring role finder to a controller of an application that declares Spring and not to a TypeScript page beside it", () => {
  // given
  const applications = new ApplicationFrameworks(["shop/pom.xml"], [{ path: "shop/pom.xml", lines: ["org.springframework.boot:spring-boot-starter-web"] }]);

  // when
  const controllerRoles = METHOD_FINDER_REGISTRY.findRoleFinders(FinderContext.createForFile("shop/src/main/java/com/example/shop/CartController.java", applications.listFrameworksFor("shop/src/main/java/com/example/shop/CartController.java"))).map(finder => finder.name);
  const pageRoles = METHOD_FINDER_REGISTRY.findRoleFinders(FinderContext.createForFile("shop/web/src/cart-page.ts", applications.listFrameworksFor("shop/web/src/cart-page.ts"))).map(finder => finder.name);

  // then
  assert.ok(controllerRoles.includes("JvmSpringMethodRoleFinder"));
  assert.ok(controllerRoles.includes("JvmMethodRoleFinder"));
  assert.ok(!pageRoles.includes("JvmSpringMethodRoleFinder"));
});

test("should read a Spring Data repository as an exit boundary only in a Java file where Spring applies, and java.sql in every language of the JVM family", () => {
  // given
  const springRepository = "org.springframework.data.jpa.repository.JpaRepository";
  const withSpring = FinderContext.createForFile("orders/src/main/java/com/example/orders/OrderHistory.java", ["spring"]);
  const withoutSpring = FinderContext.createForFile("orders/src/main/java/com/example/orders/OrderHistory.java");
  const kotlin = FinderContext.createForFile("orders/src/main/kotlin/com/example/orders/OrderHistory.kt");

  // when
  const inASpringFile = findExitModule(springRepository, withSpring);
  const inAPlainFile = findExitModule(springRepository, withoutSpring);
  const jdbcInKotlin = findExitModule("java.sql.Connection", kotlin);

  // then
  assert.deepEqual(inASpringFile, { module: "org.springframework.data", foundBy: "JvmSpringMethodRoleFinder" });
  assert.equal(inAPlainFile, null);
  assert.deepEqual(jdbcInKotlin, { module: "java.sql", foundBy: "JvmMethodRoleFinder" });
});

test("should admit the Spring, JUnit and Mockito role finders to a Kotlin test of a Spring application as to a Java one", () => {
  // given
  const applications = new ApplicationFrameworks(["shop/pom.xml"], [{ path: "shop/pom.xml", lines: ["org.springframework.boot:spring-boot-starter-web", "org.springframework.boot:spring-boot-starter-test"] }]);

  // when
  const inKotlin = METHOD_FINDER_REGISTRY.findRoleFinders(FinderContext.createForFile("shop/src/test/kotlin/com/example/shop/CartControllerTest.kt", applications.listFrameworksFor("shop/src/test/kotlin/com/example/shop/CartControllerTest.kt"))).map(finder => finder.name);
  const inJava = METHOD_FINDER_REGISTRY.findRoleFinders(FinderContext.createForFile("shop/src/test/java/com/example/shop/CartControllerTest.java", applications.listFrameworksFor("shop/src/test/java/com/example/shop/CartControllerTest.java"))).map(finder => finder.name);

  // then
  for (const face of ["JvmSpringMethodRoleFinder", "JvmJunitMethodRoleFinder", "JvmMockitoMethodRoleFinder"]) {
    assert.ok(inKotlin.includes(face), face);
    assert.ok(inJava.includes(face), face);
  }
});

test("should read fetch as an I/O global of TypeScript and not of Go", () => {
  // given
  const typeScript = FinderContext.createForFile("harbour/src/tides.ts");
  const go = FinderContext.createForFile("harbour/tides.go");

  // when
  const inTypeScript = findIoGlobalCallee("fetch", typeScript);
  const inGo = findIoGlobalCallee("fetch", go);

  // then
  assert.deepEqual(inTypeScript, { module: "fetch", foundBy: "TypeScriptMethodRoleFinder" });
  assert.equal(inGo, null);
});
