import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { scratchChange, WalkedExtract, removeScratchRepositories } = await import("./scratch-change.mjs");
const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { readBoundaryRank } = await import(path.join(scripts, "code/extract/tree/BoundaryRank.mjs"));
const { ModuleReading } = await import(path.join(scripts, "code/extract/abstractions/module/generic/reading/ModuleReading.mjs"));
const { getOrJoinModuleFinder } = await import(path.join(scripts, "code/extract/finders/LanguageStrategies.mjs"));

const walkedChangeOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const walked = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  walked.run();
  return walked;
};

const publishedSetIn = (files, language, root) => {
  const { repository } = scratchChange(files, { "NOTES.md": ["a note"] });
  const reading = new ModuleReading(repository);
  return getOrJoinModuleFinder(language).readPublishedSet(reading, root, null);
};

const openedOf = published => published.openings.map(opening => `${opening.path}:${opening.line} opens ${opening.opens}${opening.names && opening.names.length ? ` (${opening.names.join(", ")})` : ""}`);

test.after(removeScratchRepositories);

const MAIN = "shop/src/main/java/com/example/shop";

const APPLICATION_CLASS = {
  [`${MAIN}/ShopApplication.java`]: ["package com.example.shop;", "", "@org.springframework.boot.autoconfigure.SpringBootApplication", "public class ShopApplication {", "}"],
  "shop/pom.xml": ["<project>", "  <dependencies>", "    <dependency><groupId>org.springframework.modulith</groupId><artifactId>spring-modulith-starter-core</artifactId></dependency>", "  </dependencies>", "</project>"],
};

const ORDER_MODULE = {
  [`${MAIN}/order/package-info.java`]: ["@org.springframework.modulith.ApplicationModule", "package com.example.shop.order;"],
  [`${MAIN}/order/app/api/OrderPlacing.java`]: ["package com.example.shop.order.app.api;", "", "import com.example.shop.order.app.domain.model.Order;", "", "public interface OrderPlacing {", "    Order place(String customerId);", "}"],
  [`${MAIN}/order/app/domain/model/Order.java`]: ["package com.example.shop.order.app.domain.model;", "", "public record Order(String customerId) {", "}"],
  [`${MAIN}/order/app/domain/model/package-info.java`]: ["@org.springframework.modulith.NamedInterface(\"order-model\")", "package com.example.shop.order.app.domain.model;"],
  [`${MAIN}/order/app/spi/OrderStore.java`]: ["package com.example.shop.order.app.spi;", "", "import com.example.shop.order.app.domain.model.Order;", "", "public interface OrderStore {", "    void save(Order order);", "}"],
  [`${MAIN}/order/in/rest/OrderController.java`]: ["package com.example.shop.order.in.rest;", "", "import com.example.shop.order.app.api.OrderPlacing;", "", "public class OrderController {", "    private final OrderPlacing placing;", "    public OrderController(OrderPlacing placing) { this.placing = placing; }", "}"],
  [`${MAIN}/order/out/db/OrderStoreUsingJpa.java`]: ["package com.example.shop.order.out.db;", "", "import com.example.shop.order.app.spi.OrderStore;", "import com.example.shop.order.app.domain.model.Order;", "", "public class OrderStoreUsingJpa implements OrderStore {", "    public void save(Order order) { }", "}"],
};

const folderRolesAt = (extracted, filePath) => extracted.codeGraphOf().findFolderRoles(filePath);

const rankOfTheFile = (extracted, filePath) => readBoundaryRank([], folderRolesAt(extracted, filePath), "EXPOSED");

test("should rank a file of the offered port as a module boundary and a controller of the in adapter as an entry", () => {
  // given
  const base = { ...APPLICATION_CLASS, ...ORDER_MODULE };
  const change = { [`${MAIN}/order/app/api/OrderPlacing.java`]: [...ORDER_MODULE[`${MAIN}/order/app/api/OrderPlacing.java`].slice(0, -1), "    void cancel(String orderId);", "}"] };

  // when
  const walked = walkedChangeOf(base, change);
  const ranks = [`${MAIN}/order/app/api/OrderPlacing.java`, `${MAIN}/order/in/rest/OrderController.java`, `${MAIN}/order/out/db/OrderStoreUsingJpa.java`].map(filePath => rankOfTheFile(walked, filePath));

  // then
  assert.deepEqual(ranks, ["MODULE_BOUNDARY", "IN_CODE", "OUT_CODE"]);
});

test("should open the folder a named interface opens inside the app of a Spring Modulith module with a hexagonal shape", () => {
  // given
  const base = { ...APPLICATION_CLASS, ...ORDER_MODULE };
  const change = { [`${MAIN}/order/app/domain/model/Order.java`]: ["package com.example.shop.order.app.domain.model;", "", "public record Order(String customerId, String note) {", "}"] };

  // when
  const walked = walkedChangeOf(base, change);
  const roles = folderRolesAt(walked, `${MAIN}/order/app/domain/model/Order.java`).map(role => role.kind);
  const shapes = walked.output.buildCodeGraphFile().moduleShapes.map(shape => shape.root);

  // then
  assert.ok(roles.includes("OPENING"));
  assert.deepEqual(shapes, [`${MAIN}/order`]);
});

test("should read what a barrel and the package exports open as the published set of a TypeScript module", () => {
  // given
  const files = {
    "packages/billing/src/index.ts": ["export { InvoicePort } from \"./app/api/invoice-port\";", "export * from \"./app/domain/model\";"],
    "packages/billing/src/app/api/invoice-port.ts": ["export interface InvoicePort {}"],
    "packages/billing/src/app/domain/model/invoice.ts": ["export class Invoice {}"],
    "packages/billing/src/package.json": ["{", "  \"name\": \"billing\",", "  \"exports\": {", "    \".\": \"./index.ts\",", "    \"./model\": \"./app/domain/model/invoice.ts\"", "  }", "}"],
  };

  // when
  const published = publishedSetIn(files, "javascript", "packages/billing/src");

  // then
  assert.deepEqual(openedOf(published), [
    "packages/billing/src/index.ts:1 opens packages/billing/src/app/api/invoice-port (InvoicePort)",
    "packages/billing/src/index.ts:2 opens packages/billing/src/app/domain/model",
    "packages/billing/src/package.json:4 opens packages/billing/src/index",
    "packages/billing/src/package.json:5 opens packages/billing/src/app/domain/model/invoice",
  ]);
});

test("should read what the package init file imports as the published set of a Python module", () => {
  // given
  const files = {
    "rating/src/rating/__init__.py": ["from .ports.tariffs import TariffSource", "from .domain import models", "__all__ = [\"TariffSource\", \"models\"]"],
    "rating/src/rating/ports/tariffs.py": ["class TariffSource:", "    pass"],
    "rating/src/rating/domain/models.py": ["class Tariff:", "    pass"],
  };

  // when
  const published = publishedSetIn(files, "python", "rating/src/rating");

  // then
  assert.deepEqual(openedOf(published), [
    "rating/src/rating/__init__.py:1 opens rating/src/rating/ports/tariffs (TariffSource)",
    "rating/src/rating/__init__.py:2 opens rating/src/rating/domain (models)",
  ]);
});
