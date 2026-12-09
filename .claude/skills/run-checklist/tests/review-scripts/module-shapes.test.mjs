import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ModuleShapes } = await import(path.join(scripts, "code/extract/abstractions/module/generic/shapes/ModuleShapes.mjs"));
const { MODULE_FINDER_REGISTRY } = await import(path.join(scripts, "code/extract/abstractions/module/index.mjs"));
const { SHAPE_FOLDER_KINDS } = await import(path.join(scripts, "code/extract/abstractions/module/generic/shapes/ShapeFolderKinds.mjs"));

const ORDER = "shop/src/main/java/com/example/shop/order";

const shapesOf = (paths, imports = {}) => ModuleShapes.findShapes(MODULE_FINDER_REGISTRY.shapeFinders, paths, filePath => imports[filePath] || []);

const BOOK_LAYOUT = [
  `${ORDER}/app/api/ApiForOrderPlacing.java`,
  `${ORDER}/app/domain/OrderPlacingService.java`,
  `${ORDER}/app/domain/model/Order.java`,
  `${ORDER}/app/spi/OrderRepository.java`,
  `${ORDER}/in/rest/OrderController.java`,
  `${ORDER}/out/db/OrderRepositoryUsingJpa.java`,
];

const BOOK_IMPORTS = {
  [`${ORDER}/in/rest/OrderController.java`]: [`${ORDER}/app/api/ApiForOrderPlacing.java`],
  [`${ORDER}/out/db/OrderRepositoryUsingJpa.java`]: [`${ORDER}/app/spi/OrderRepository.java`, `${ORDER}/app/domain/model/Order.java`],
  [`${ORDER}/app/domain/OrderPlacingService.java`]: [`${ORDER}/app/api/ApiForOrderPlacing.java`, `${ORDER}/app/spi/OrderRepository.java`],
};

test("should read the book's module layout as 1 hexagonal shape with its api, spi, in and out folders when the in and out code imports the app", () => {
  // given
  const shapes = shapesOf(BOOK_LAYOUT, BOOK_IMPORTS);

  // when
  const folderKinds = [`${ORDER}/app/api`, `${ORDER}/app/spi`, `${ORDER}/in/rest`, `${ORDER}/out/db`, `${ORDER}/app/domain/model`, `${ORDER}/app`, ORDER]
    .map(folder => shapes.findShapeFolder(folder).folderKind);

  // then
  assert.equal(shapes.shapes.length, 1);
  assert.equal(shapes.shapes[0].root, ORDER);
  assert.deepEqual(folderKinds, [SHAPE_FOLDER_KINDS.API, SHAPE_FOLDER_KINDS.SPI, SHAPE_FOLDER_KINDS.IN_CODE, SHAPE_FOLDER_KINDS.OUT_CODE, SHAPE_FOLDER_KINDS.HIDDEN, SHAPE_FOLDER_KINDS.APP, SHAPE_FOLDER_KINDS.ROOT]);
});

test("should give the api folder of a shape the api and spi role and never the in code role", () => {
  // given
  const shapes = shapesOf(BOOK_LAYOUT, BOOK_IMPORTS);

  // when
  const api = shapes.findFolderRole(`${ORDER}/app/api`);
  const controllers = shapes.findFolderRole(`${ORDER}/in/rest`);

  // then
  assert.deepEqual([api.kind, api.facts.side], ["API_SPI", "offered"]);
  assert.deepEqual([controllers.kind, controllers.facts.side], ["IN_OUT_CODE", "in"]);
});

test("should find no shape when a lone api folder holds the controllers", () => {
  // given
  const paths = ["shop/src/api/OrderController.ts", "shop/src/api/CartController.ts", "shop/src/services/OrderService.ts", "shop/src/models/Order.ts"];
  const imports = { "shop/src/api/OrderController.ts": ["shop/src/services/OrderService.ts"] };

  // when
  const shapes = shapesOf(paths, imports);

  // then
  assert.deepEqual(shapes.shapes, []);
  assert.equal(shapes.findFolderRole("shop/src/api"), null);
});

test("should find no shape when the app imports its in and out folders and neither imports the app", () => {
  // given
  const paths = ["feed/app/FeedJob.py", "feed/in/raw_rows.py", "feed/out/clean_rows.py"];
  const imports = { "feed/app/FeedJob.py": ["feed/in/raw_rows.py", "feed/out/clean_rows.py"] };

  // when
  const shapes = shapesOf(paths, imports);

  // then
  assert.deepEqual(shapes.shapes, []);
});

test("should find no shape from a single word of any family", () => {
  // given
  const layouts = [
    ["billing/inbound/InvoiceListener.java", "billing/Invoice.java"],
    ["billing/driven/InvoiceStore.java", "billing/Invoice.java"],
    ["billing/ports/InvoiceStore.java", "billing/Invoice.java"],
    ["billing/core/spi/InvoiceStore.java", "billing/core/Invoice.java"],
    ["billing/adapters/primary/InvoiceForm.java", "billing/Invoice.java"],
  ];

  // when
  const found = layouts.map(paths => shapesOf(paths).shapes.length);

  // then
  assert.deepEqual(found, [0, 0, 0, 0, 0]);
});

test("should read ports and adapters folders with no sides as a shape when the adapters import the ports", () => {
  // given
  const root = "freight/src/freight";
  const paths = [`${root}/ports/tariff_source.py`, `${root}/adapters/http_tariff_source.py`, `${root}/domain/rating_service.py`];
  const imports = { [`${root}/adapters/http_tariff_source.py`]: [`${root}/ports/tariff_source.py`] };

  // when
  const shapes = shapesOf(paths, imports);

  // then
  assert.equal(shapes.shapes.length, 1);
  assert.deepEqual([shapes.findShapeFolder(`${root}/ports`).folderKind, shapes.findShapeFolder(`${root}/adapters`).folderKind, shapes.findShapeFolder(`${root}/domain`).folderKind], [SHAPE_FOLDER_KINDS.API_SPI, SHAPE_FOLDER_KINDS.IN_OUT_CODE, SHAPE_FOLDER_KINDS.HIDDEN]);
});

test("should read ports under a ports folder by the in and out words and adapters under an adapters folder", () => {
  // given
  const root = "rental/src/rental";
  const paths = [
    `${root}/application/ports/in/RentBike.kt`,
    `${root}/application/ports/out/BikeStore.kt`,
    `${root}/application/domain/Rental.kt`,
    `${root}/adapters/in/web/RentalController.kt`,
    `${root}/adapters/out/db/BikeStoreUsingSql.kt`,
  ];
  const imports = { [`${root}/adapters/in/web/RentalController.kt`]: [`${root}/application/ports/in/RentBike.kt`] };

  // when
  const shapes = shapesOf(paths, imports);

  // then
  assert.deepEqual([`${root}/application/ports/in`, `${root}/application/ports/out`, `${root}/adapters/in/web`, `${root}/adapters/out/db`].map(folder => shapes.findShapeFolder(folder).folderKind),
    [SHAPE_FOLDER_KINDS.API, SHAPE_FOLDER_KINDS.SPI, SHAPE_FOLDER_KINDS.IN_CODE, SHAPE_FOLDER_KINDS.OUT_CODE]);
});

test("should read driving and driven adapters around a hexagon as 1 shape", () => {
  // given
  const root = "parking/src/parking";
  const paths = [`${root}/hexagon/driving/ParkCar.ts`, `${root}/hexagon/driven/SpotStore.ts`, `${root}/driving/http/ParkingController.ts`, `${root}/driven/sql/SpotStoreUsingSql.ts`];
  const imports = { [`${root}/driving/http/ParkingController.ts`]: [`${root}/hexagon/driving/ParkCar.ts`] };

  // when
  const shapes = shapesOf(paths, imports);

  // then
  assert.equal(shapes.shapes.length, 1);
  assert.deepEqual([shapes.findShapeFolder(`${root}/driving/http`).folderKind, shapes.findShapeFolder(`${root}/driven/sql`).folderKind], [SHAPE_FOLDER_KINDS.IN_CODE, SHAPE_FOLDER_KINDS.OUT_CODE]);
});

test("should keep the outer shape and never read its app as a shape of its own", () => {
  // given
  const shapes = shapesOf(BOOK_LAYOUT, BOOK_IMPORTS);

  // when
  const roots = shapes.shapes.map(shape => shape.root);

  // then
  assert.deepEqual(roots, [ORDER]);
});

test("should read a shape whose folders start with a capital, as PHP and C# name them", () => {
  // given
  const root = "kennel/src/Boarding";
  const paths = [`${root}/App/Api/BookStay.php`, `${root}/App/Spi/KennelSlots.php`, `${root}/In/Http/StayController.php`, `${root}/Out/Db/KennelSlotsUsingPdo.php`];

  // when
  const shapes = shapesOf(paths);

  // then
  assert.deepEqual([`${root}/App/Api`, `${root}/App/Spi`, `${root}/In/Http`, `${root}/Out/Db`].map(folder => shapes.findShapeFolder(folder).folderKind),
    [SHAPE_FOLDER_KINDS.API, SHAPE_FOLDER_KINDS.SPI, SHAPE_FOLDER_KINDS.IN_CODE, SHAPE_FOLDER_KINDS.OUT_CODE]);
});

test("should name each hexagonal shape by its folder words and never by ports or adapters", () => {
  // given
  const rentalRoot = "rental/src/rental";
  const rentalPaths = [
    `${rentalRoot}/application/ports/in/RentBike.kt`,
    `${rentalRoot}/application/ports/out/BikeStore.kt`,
    `${rentalRoot}/application/domain/Rental.kt`,
    `${rentalRoot}/adapters/in/web/RentalController.kt`,
    `${rentalRoot}/adapters/out/db/BikeStoreUsingSql.kt`,
  ];
  const rentalImports = { [`${rentalRoot}/adapters/in/web/RentalController.kt`]: [`${rentalRoot}/application/ports/in/RentBike.kt`] };

  // when
  const families = [shapesOf(BOOK_LAYOUT, BOOK_IMPORTS), shapesOf(rentalPaths, rentalImports)].map(shapes => shapes.shapes[0].family);

  // then
  assert.deepEqual(families, ["api and spi, in and out", "in and out as api and spi"]);
});
