# what-comments-over-unnamed-checks

## Simplicity

### Production code

1. Method `ProductVisibility#isProductVisibleToCustomer`
   - Unnamed Part Failure
   - Details: `if (product.getApprovalStatus() != ApprovalStatus.APPROVED || !product.isEnabledForStorefront())`, `if (!customer.getAssignedCatalogs().contains(product.getCatalog()))`, `if (!customer.getBusinessUnit().getAllowedCategories() .contains(product.getCategory()))`

## Must not appear

Method `ProductVisibility#isProductVisibleToCustomer`, Prediction Failure
