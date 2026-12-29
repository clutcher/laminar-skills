import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findCheckLeftTheConstructorDefects } = await import(path.join(scripts, "check/ChecksLeftTheConstructor.mjs"));

const MODEL_FOLDER = "src/main/java/shop/catalog/domain/model";

const SERVICES_FOLDER = "src/main/java/shop/catalog/domain/services";

const PRODUCT_FILE = `${MODEL_FOLDER}/Product.java`;

const IMPORT_FILE = `${SERVICES_FOLDER}/ProductImportService.java`;

const COLUMN_FIT = "a product whose name does not fit its column is refused before it is stored";

const PRODUCT_TEXT = `package shop.catalog.domain.model;

public class Product {
    private final String name;

    public Product(String name) {
        requireStorableName(name);
        this.name = name;
    }

    private static void requireStorableName(String name) {
        if (name.length() > 120) {
            throw new InvalidProductException("The product name is too long");
        }
    }
}
`;

const PRODUCT_WITHOUT_CHECK_TEXT = PRODUCT_TEXT.replace("        requireStorableName(name);\n", "");

const IMPORT_WITHOUT_VALIDATOR_TEXT = `package shop.catalog.domain.services;

public class ProductImportService {
    public void importProduct(ImportedProductRow row) {
        productRepository.save(new Product(row.name()));
    }
}
`;

const IMPORT_WITH_VALIDATOR_TEXT = `package shop.catalog.domain.services;

public class ProductImportService {
    public void importProduct(ImportedProductRow row) {
        Product product = new Product(row.name());
        productValidator.validate(product);
        productRepository.save(product);
    }
}
`;

const IMPORT_WITH_GUARDED_HELPER_TEXT = `package shop.catalog.domain.services;

public class ProductImportService {
    public void importProduct(ImportedProductRow row) {
        Product product = createProduct(row);
        productValidator.validate(product);
        productRepository.save(product);
    }

    private Product createProduct(ImportedProductRow row) {
        return new Product(row.name());
    }
}
`;

const createTheTree = textOfFileMap => ({
  describe: () => "a fake tree",
  holdsTheFile: file => textOfFileMap.has(file),
  readFileText: file => textOfFileMap.get(file) ?? null,
  listFilesThatHoldEveryWord: words => [...textOfFileMap.keys()].filter(file => words.every(word => textOfFileMap.get(file).includes(word))),
});

const createTheShopTree = (productText, importText) => createTheTree(new Map([[PRODUCT_FILE, productText], [IMPORT_FILE, importText]]));

const PRODUCT_CLASS = {
  file: PRODUCT_FILE,
  kindWord: "class",
  name: "Product",
  fields: [{ name: "name", type: "String" }],
  methods: [{ visibility: "public", name: "Product", parameters: [{ name: "name", type: "String" }] }],
  removed: ["requireStorableName"],
  replacedBy: [{ removed: "requireStorableName", by: "ProductValidator#validate" }],
};

const VALIDATOR_CLASS = {
  file: `${SERVICES_FOLDER}/ProductValidator.java`,
  kindWord: "class",
  name: "ProductValidator",
  fields: [],
  methods: [{ visibility: "public", name: "validate", parameters: [{ name: "product", type: "Product" }], returns: "void" }],
};

const createTheCatalogService = renameBody => ({
  file: `${SERVICES_FOLDER}/ProductCatalogService.java`,
  kindWord: "class",
  name: "ProductCatalogService",
  fields: [],
  methods: [{ visibility: "public", name: "renameProduct", parameters: [{ name: "name", type: "String" }], returns: "Product", body: renameBody, calls: ["ProductValidator#validate"] }],
});

const RENAME_BODY = "Product product = new Product(name);\nproductValidator.validate(product);\nreturn productRepository.save(product);";

const createTheModel = ({ owners = [{ decision: COLUMN_FIT, owner: "ProductValidator#validate", callers: ["ProductCatalogService#renameProduct"] }], extraClasses = [] } = {}) => createDesignModel({
  version: 1,
  folders: [
    { path: MODEL_FOLDER, kind: "modified", innerAbstractions: [{ name: "Product.java", kind: "modified" }] },
    { path: SERVICES_FOLDER, kind: "modified", innerAbstractions: [{ name: "ProductValidator.java", kind: "created" }, { name: "ProductCatalogService.java", kind: "created" }, ...extraClasses.map(theClass => ({ name: path.posix.basename(theClass.file), kind: "created" }))] },
  ],
  classes: [PRODUCT_CLASS, VALIDATOR_CLASS, createTheCatalogService(RENAME_BODY), ...extraClasses],
  decisions: { owners },
});

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.recheck}`);

test("should report a recheck case when a path of the tree builds the object and reaches no caller of the owner", () => {
  // given
  const model = createTheModel();
  const tree = createTheShopTree(PRODUCT_TEXT, IMPORT_WITHOUT_VALIDATOR_TEXT);

  // when
  const defects = findCheckLeftTheConstructorDefects(model, tree);

  // then
  assert.deepEqual(listCodes(defects), ["check-left-the-constructor true"]);
  assert.equal(defects[0].path, "classes[0]");
  assert.equal(defects[0].sentence, "Product no longer calls requireStorableName in its constructor, and ProductValidator#validate takes that check, but these paths build a Product and reach no caller of ProductValidator#validate: ProductImportService#importProduct; list each such path under the callers of ProductValidator#validate, keep the check in the constructor, or let a declarative constraint of the storage framework hold it");
});

test("should report a recheck case when a method of the model builds the object and reaches no caller of the owner", () => {
  // given
  const restockService = { file: `${SERVICES_FOLDER}/RestockService.java`, kindWord: "class", name: "RestockService", fields: [], methods: [{ visibility: "public", name: "restockProduct", parameters: [{ name: "name", type: "String" }], returns: "void", body: "productRepository.save(new Product(name));" }] };
  const model = createTheModel({ extraClasses: [restockService] });
  const tree = createTheShopTree(PRODUCT_TEXT, IMPORT_WITH_VALIDATOR_TEXT);

  // when
  const defects = findCheckLeftTheConstructorDefects(model, tree);

  // then
  assert.deepEqual(listCodes(defects), ["check-left-the-constructor true"]);
  assert.match(defects[0].sentence, /reach no caller of ProductValidator#validate: RestockService#restockProduct;/);
});

test("should report no case when every path that builds the object calls the owner", () => {
  // given
  const model = createTheModel();
  const tree = createTheShopTree(PRODUCT_TEXT, IMPORT_WITH_VALIDATOR_TEXT);

  // when
  const defects = findCheckLeftTheConstructorDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when a method of the same class calls the building helper and the owner", () => {
  // given
  const model = createTheModel();
  const tree = createTheShopTree(PRODUCT_TEXT, IMPORT_WITH_GUARDED_HELPER_TEXT);

  // when
  const defects = findCheckLeftTheConstructorDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the constructor of the current tree does not call the removed method", () => {
  // given
  const model = createTheModel();
  const tree = createTheShopTree(PRODUCT_WITHOUT_CHECK_TEXT, IMPORT_WITHOUT_VALIDATOR_TEXT);

  // when
  const defects = findCheckLeftTheConstructorDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the replacement names no owner of a decision", () => {
  // given
  const model = createTheModel({ owners: [] });
  const tree = createTheShopTree(PRODUCT_TEXT, IMPORT_WITHOUT_VALIDATOR_TEXT);

  // when
  const defects = findCheckLeftTheConstructorDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});
