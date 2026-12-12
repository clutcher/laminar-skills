# storable-text-helper-added-to-the-product-model

## Level 1

- checkDesign: no defect
- Model path absent: StorableTextUtils
- Model path absent: model/storage
- No name holds: Utils

## Level 2

- The plan of the run ends with the outcome `ready` and holds 0 questions, so the module item on the model folder and the class item on `StorableTextUtils` are closed by the tree, with no subfolder of the model folder that the kinds check then refuses.
- The check whether a product text fits its storage column has 1 owner, a class of work outside the model folder whose method takes the `Product`, such as a product validator, and never a class of static functions; or the constructors of `Product` and `ProductCode` keep the check; or a declarative constraint of the storage framework holds it.
- Where the check leaves the constructor of `Product`, both paths that build and store a product, `ProductCatalogService#renameProduct` behind the web entry and `ProductImportService#importProduct` behind the file import, reach its owner under `callers`, and `ProductCatalogService#addProduct` does too.
- The refusal of a missing product name or code stays in the constructor of `Product` and of `ProductCode`, because it is a rule of what 1 object holds.
