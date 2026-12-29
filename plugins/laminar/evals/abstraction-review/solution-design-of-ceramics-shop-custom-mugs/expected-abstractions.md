# solution-design-of-ceramics-shop-custom-mugs

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Solution design: custom mugs of the ceramics shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-19 | `document:/` | |
| `document:/executive-summary` | Executive summary | 21-23 | `document:/` | |
| `document:/problem-and-constraints` | Problem and constraints | 25-27 | `document:/` | |
| `document:/options-considered` | Options considered | 29-35 | `document:/` | |
| `document:/proposed-solution` | Proposed solution | 37-39 | `document:/` | |
| `document:/proposed-solution/mug` | Mug | 41-50 | `document:/proposed-solution` | |
| `document:/proposed-solution/custom-order` | Custom order | 52-61 | `document:/proposed-solution` | |
| `document:/proposed-solution/care-booklet` | Care booklet | 63-69 | `document:/proposed-solution` | |
| `document:/proposed-solution/packing-an-order` | Packing an order | 71-80 | `document:/proposed-solution` | |
| `document:/proposed-solution/delivery-methods` | Delivery methods | 82-88 | `document:/proposed-solution` | |
| `document:/proposed-solution/gallery` | Gallery | 90-96 | `document:/proposed-solution` | |
| `document:/integration-and-data-flows` | Integration and data flows | 98-100 | `document:/` | |
| `document:/integration-and-data-flows/order-events` | Order events | 102-108 | `document:/integration-and-data-flows` | |
| `document:/integration-and-data-flows/export-to-the-kiln-planner` | Export to the kiln planner | 110-117 | `document:/integration-and-data-flows` | |
| `document:/operational-and-security-posture` | Operational and security posture | 119-121 | `document:/` | |
| `document:/operational-and-security-posture/storage-of-the-sketches` | Storage of the sketches | 123-127 | `document:/operational-and-security-posture` | |
| `document:/operational-and-security-posture/log-of-the-export` | Log of the export | 129-133 | `document:/operational-and-security-posture` | |
| `document:/rollout-and-risks` | Rollout and risks | 135-142 | `document:/` | |
| `document:/cost-and-effort` | Cost and effort | 144-146 | `document:/` | |
| `document:/cost-and-effort/choice-of-the-second-kiln` | Choice of the second kiln | 148 | `document:/cost-and-effort` | |
| `document:/cost-and-effort/choice-of-the-second-kiln/context` | Context | 150-152 | `document:/cost-and-effort/choice-of-the-second-kiln` | |
| `document:/cost-and-effort/choice-of-the-second-kiln/decision` | Decision | 154-156 | `document:/cost-and-effort/choice-of-the-second-kiln` | |
| `document:/cost-and-effort/choice-of-the-second-kiln/rent-of-the-back-room` | Rent of the back room | 158-160 | `document:/cost-and-effort/choice-of-the-second-kiln` | |
| `document:/cost-and-effort/choice-of-the-second-kiln/wage-of-the-kiln-operator` | Wage of the kiln operator | 162-164 | `document:/cost-and-effort/choice-of-the-second-kiln` | |
| `document:/cost-and-effort/choice-of-the-second-kiln/gas-bill` | Gas bill | 166-168 | `document:/cost-and-effort/choice-of-the-second-kiln` | |
| `document:/cost-and-effort/choice-of-the-second-kiln/risks` | Risks | 170-172 | `document:/cost-and-effort/choice-of-the-second-kiln` | |
| `document:/open-questions` | Open questions | 174-176 | `document:/` | |
| `design:/stay-with-email` | Stay with email | 33 | `document:/options-considered` | |
| `design:/form-in-the-online-shop` | Form in the online shop | 34 | `document:/options-considered` | |
| `design:/stall-on-a-craft-marketplace` | Stall on a craft marketplace | 35 | `document:/options-considered` | |
| `design:/glaze` | Glaze | 47 | `document:/proposed-solution/mug` | |
| `design:/volume` | Volume | 48 | `document:/proposed-solution/mug` | |
| `design:/handle-shape` | Handle shape | 49 | `document:/proposed-solution/mug` | |
| `design:/price` | Price | 50 | `document:/proposed-solution/mug` | |
| `design:/sketch` | Sketch | 56 | `document:/proposed-solution/custom-order` | |
| `design:/painter` | Painter | 57 | `document:/proposed-solution/custom-order` | |
| `design:/deposit` | Deposit | 58 | `document:/proposed-solution/custom-order` | |
| `design:/payment-deadline` | Payment deadline | 59 | `document:/proposed-solution/custom-order` | |
| `design:/bank-reference` | Bank reference | 60 | `document:/proposed-solution/custom-order` | |
| `design:/finishing-day` | Finishing day | 61 | `document:/proposed-solution/custom-order` | |
| `design:/page-count` | Page count | 67 | `document:/proposed-solution/care-booklet` | |
| `design:/paper` | Paper | 68 | `document:/proposed-solution/care-booklet` | |
| `design:/language` | Language | 69 | `document:/proposed-solution/care-booklet` | |
| `design:/check-the-mug` | Check the mug | 75 | `document:/proposed-solution/packing-an-order` | |
| `design:/choose-the-box` | Choose the box | 76 | `document:/proposed-solution/packing-an-order` | |
| `design:/paper-colour` | Paper colour | 77 | `document:/proposed-solution/packing-an-order` | |
| `design:/tag-shape` | Tag shape | 78 | `document:/proposed-solution/packing-an-order` | |
| `design:/bow-shape` | Bow shape | 79 | `document:/proposed-solution/packing-an-order` | |
| `design:/seal-the-box` | Seal the box | 80 | `document:/proposed-solution/packing-an-order` | |
| `design:/standard-van` | Standard van | 86 | `document:/proposed-solution/delivery-methods` | |
| `design:/cargo-bike` | Cargo bike | 87 | `document:/proposed-solution/delivery-methods` | |
| `design:/night-courier` | Night courier | 88 | `document:/proposed-solution/delivery-methods` | |
| `design:/thumbnail-size` | Thumbnail size | 94 | `document:/proposed-solution/gallery` | |
| `design:/zoom-level` | Zoom level | 95 | `document:/proposed-solution/gallery` | |
| `design:/photo-order` | Photo order | 96 | `document:/proposed-solution/gallery` | |
| `design:/order-placed` | Order placed | 106 | `document:/integration-and-data-flows/order-events` | |
| `design:/order-paid` | Order paid | 107 | `document:/integration-and-data-flows/order-events` | |
| `design:/order-shipped` | Order shipped | 108 | `document:/integration-and-data-flows/order-events` | |
| `design:/collect-the-paid-mugs` | Collect the paid mugs | 114 | `document:/integration-and-data-flows/export-to-the-kiln-planner` | |
| `design:/group-by-glaze` | Group by glaze | 115 | `document:/integration-and-data-flows/export-to-the-kiln-planner` | |
| `design:/send-the-firing-list` | Send the firing list | 116 | `document:/integration-and-data-flows/export-to-the-kiln-planner` | |
| `design:/log-file-age` | Log file age | 117 | `document:/integration-and-data-flows/export-to-the-kiln-planner` | |
| `design:/sketches-table` | Sketches table | 125 | `document:/operational-and-security-posture/storage-of-the-sketches` | |
| `design:/image-bucket` | Image bucket | 126 | `document:/operational-and-security-posture/storage-of-the-sketches` | |
| `design:/preview-cache` | Preview cache | 127 | `document:/operational-and-security-posture/storage-of-the-sketches` | |
| `design:/file-name` | File name | 131 | `document:/operational-and-security-posture/log-of-the-export` | |
| `design:/entry-format` | Entry format | 132 | `document:/operational-and-security-posture/log-of-the-export` | |
| `design:/readers` | Readers | 133 | `document:/operational-and-security-posture/log-of-the-export` | |
| `design:/head-of-the-workshop` | Head of the workshop | 141 | `document:/rollout-and-risks` | |
| `design:/platform-lead` | Platform lead | 142 | `document:/rollout-and-risks` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
