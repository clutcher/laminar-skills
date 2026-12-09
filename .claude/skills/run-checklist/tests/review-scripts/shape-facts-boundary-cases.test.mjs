import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ShapeFacts } = await import(path.join(scripts, "code/extract/abstractions/module/generic/shapes/ShapeFacts.mjs"));
const { ModuleShapes } = await import(path.join(scripts, "code/extract/abstractions/module/generic/shapes/ModuleShapes.mjs"));
const { ModuleBoundaries } = await import(path.join(scripts, "code/extract/abstractions/module/generic/shapes/ShapeFacts.mjs"));

const ORDER = "shop/order";
const APP = `${ORDER}/app`;
const DOMAIN = `${APP}/domain`;
const SPI = `${APP}/spi`;
const OUT = `${ORDER}/out`;

const THE_ORDER_SHAPE = {
  root: ORDER,
  family: "api and spi, in and out",
  app: APP,
  hidden: [DOMAIN],
  api: [`${APP}/api`],
  spi: [SPI],
  in: [`${ORDER}/in`],
  out: [OUT],
  apiSpi: [],
  inOut: [],
  direction: { inward: 0, outward: 0, agrees: true },
};

const shapeFactsOf = ({ files, types = [], importsByPath = {}, openings = [], outerRootByFolder = {} }) => {
  const shapes = ModuleShapes.createFromJSON([THE_ORDER_SHAPE]);
  const importsOf = filePath => importsByPath[filePath] || [];
  const paths = Object.keys(files);
  const moduleBoundaries = new ModuleBoundaries({
    shapes,
    moduleReading: { readIdentity: folder => ({ root: outerRootByFolder[folder] ?? (folder.startsWith(ORDER) ? ORDER : folder) }) },
    publishedSets: new Map([[ORDER, { openings }]]),
    importsOf,
    paths,
  });
  return new ShapeFacts({ shapes, moduleBoundaries, importsOf, types, readFileLines: filePath => files[filePath] || null, paths });
};

const isTheFolder = folder => listedFolder => listedFolder === folder;

test("should list every exposed domain type up to the cap of facts when a folder opens more than 8 of them", () => {
  // given
  const typeNames = ["Order", "OrderLine", "Customer", "Address", "Payment", "Refund", "Invoice", "Shipment", "Parcel", "Voucher"];
  const files = Object.fromEntries(typeNames.map(name => [`${DOMAIN}/${name}.java`, ["package shop.order.app.domain;", "", `public record ${name}() {}`]]));
  const types = typeNames.map(name => ({ name, path: `${DOMAIN}/${name}.java`, line: 3, to: 3, abstract: false, supertypes: [] }));
  const openings = [{ kind: "declared", path: `${ORDER}/package-info.java`, line: 1, text: "@NamedInterface(\"domain\")", opens: DOMAIN, names: [] }];
  const shapeFacts = shapeFactsOf({ files, types, openings });

  // when
  const facts = shapeFacts.readTheFactsOfTheFolder(DOMAIN, isTheFolder(DOMAIN));

  // then
  const exposedTypeHeads = facts.exposedDomain.filter(line => !line.startsWith("  "));
  assert.equal(exposedTypeHeads.length, typeNames.length);
});

test("should keep every implementation of a needed port together with its port when the port has many implementations", () => {
  // given
  const implementationNames = Array.from({ length: 30 }, (_, at) => `OrderStoreInMemory${at + 1}`);
  const files = {
    [`${SPI}/OrderStore.java`]: ["package shop.order.app.spi;", "", "public interface OrderStore {}"],
    ...Object.fromEntries(implementationNames.map(name => [`${SPI}/${name}.java`, ["package shop.order.app.spi;", "", `public class ${name} implements OrderStore {}`]])),
  };
  const types = [
    { name: "OrderStore", path: `${SPI}/OrderStore.java`, line: 3, to: 3, abstract: true, supertypes: [] },
    ...implementationNames.map(name => ({ name, path: `${SPI}/${name}.java`, line: 3, to: 3, abstract: false, supertypes: ["OrderStore"] })),
  ];
  const shapeFacts = shapeFactsOf({ files, types });

  // when
  const facts = shapeFacts.readTheFactsOfTheFolder(SPI, isTheFolder(SPI));

  // then
  assert.equal(facts.spiImplementedInsideApp.length, 1 + implementationNames.length);
});

test("should quote the wildcard import line when an app file imports the package of its out adapter", () => {
  // given
  const appFile = `${APP}/OrderPlacing.java`;
  const outFile = `${OUT}/OrderStoreUsingJpa.java`;
  const files = {
    [appFile]: ["package shop.order.app;", "", "import shop.order.out.*;", "", "public class OrderPlacing {}"],
    [outFile]: ["package shop.order.out;", "", "public class OrderStoreUsingJpa {}"],
  };
  const shapeFacts = shapeFactsOf({ files, importsByPath: { [appFile]: [outFile] } });

  // when
  const facts = shapeFacts.readTheFactsOfTheFolder(APP, isTheFolder(APP));

  // then
  assert.deepEqual(facts.appImportsInOut, [`${appFile}:3: import shop.order.out.*;`, `  imports ${outFile} from the out folder`]);
});

test("should never place an app import on the first line of the file when no line of the file names the adapter", () => {
  // given
  const appFile = `${APP}/OrderPlacing.go`;
  const outFile = `${OUT}/store.go`;
  const files = {
    [appFile]: ["package app", "", "import \"example.com/shop/persistence\"", "", "func Place() {}"],
    [outFile]: ["package out", "", "func Save() {}"],
  };
  const shapeFacts = shapeFactsOf({ files, importsByPath: { [appFile]: [outFile] } });

  // when
  const facts = shapeFacts.readTheFactsOfTheFolder(APP, isTheFolder(APP));

  // then
  assert.equal((facts.appImportsInOut || []).some(line => line.startsWith(`${appFile}:1:`)), false);
});

test("should list no crossing when a module nested inside the shaped module imports a hidden domain type of it", () => {
  // given
  const reportsFile = `${ORDER}/reports/OrderReport.java`;
  const orderFile = `${DOMAIN}/Order.java`;
  const files = {
    [orderFile]: ["package shop.order.app.domain;", "", "public record Order() {}"],
    [reportsFile]: ["package shop.order.reports;", "", "import shop.order.app.domain.Order;", "", "public class OrderReport {}"],
  };
  const shapeFacts = shapeFactsOf({ files, importsByPath: { [reportsFile]: [orderFile] }, outerRootByFolder: { [`${ORDER}/reports`]: `${ORDER}/reports` } });

  // when
  const facts = shapeFacts.readTheFactsOfTheFolder(DOMAIN, isTheFolder(DOMAIN));

  // then
  assert.equal(facts.crossings, undefined);
});

test("should not take the shape as sure when an adapter implements a same-named port of another module", () => {
  // given
  const appFile = `${APP}/OrderPlacing.java`;
  const outFile = `${OUT}/BillingOrderStoreClient.java`;
  const billingApiFile = "shop/billing/OrderStore.java";
  const files = {
    [`${SPI}/OrderStore.java`]: ["package shop.order.app.spi;", "", "public interface OrderStore {}"],
    [billingApiFile]: ["package shop.billing;", "", "public interface OrderStore {}"],
    [outFile]: ["package shop.order.out;", "", "import shop.billing.OrderStore;", "", "public class BillingOrderStoreClient implements OrderStore {}"],
    [appFile]: ["package shop.order.app;", "", "import shop.order.out.BillingOrderStoreClient;", "", "public class OrderPlacing {}"],
  };
  const types = [
    { name: "OrderStore", path: `${SPI}/OrderStore.java`, line: 3, to: 3, abstract: true, supertypes: [] },
    { name: "OrderStore", path: billingApiFile, line: 3, to: 3, abstract: true, supertypes: [] },
    { name: "BillingOrderStoreClient", path: outFile, line: 5, to: 5, abstract: false, supertypes: ["OrderStore"] },
  ];
  const shapeFacts = shapeFactsOf({ files, types, importsByPath: { [outFile]: [billingApiFile], [appFile]: [outFile] } });

  // when
  const facts = shapeFacts.readTheFactsOfTheFolder(APP, isTheFolder(APP));

  // then
  assert.equal(facts.settledAppImports, undefined);
});

test("should take the shape as sure when an adapter implements the port of its own app", () => {
  // given
  const appFile = `${APP}/OrderPlacing.java`;
  const outFile = `${OUT}/OrderStoreUsingJpa.java`;
  const files = {
    [`${SPI}/OrderStore.java`]: ["package shop.order.app.spi;", "", "public interface OrderStore {}"],
    [outFile]: ["package shop.order.out;", "", "import shop.order.app.spi.OrderStore;", "", "public class OrderStoreUsingJpa implements OrderStore {}"],
    [appFile]: ["package shop.order.app;", "", "import shop.order.out.OrderStoreUsingJpa;", "", "public class OrderPlacing {}"],
  };
  const types = [
    { name: "OrderStore", path: `${SPI}/OrderStore.java`, line: 3, to: 3, abstract: true, supertypes: [] },
    { name: "OrderStoreUsingJpa", path: outFile, line: 5, to: 5, abstract: false, supertypes: ["OrderStore"] },
  ];
  const shapeFacts = shapeFactsOf({ files, types, importsByPath: { [appFile]: [outFile] } });

  // when
  const facts = shapeFacts.readTheFactsOfTheFolder(APP, isTheFolder(APP));

  // then
  assert.deepEqual(facts.settledAppImports.map(settledAppImport => settledAppImport.importLine.line), [3]);
});
