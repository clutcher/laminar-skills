# solution-design-of-instrument-shop-rentals

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Solution design: rentals of the instrument shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-25 | `document:/` | |
| `document:/overview` | Overview | 27-29 | `document:/` | |
| `document:/problem-and-constraints` | Problem and constraints | 31-33 | `document:/` | |
| `document:/options-considered` | Options considered | 35-41 | `document:/` | |
| `document:/proposed-solution` | Proposed solution | 43-45 | `document:/` | |
| `document:/proposed-solution/what-the-customer-pays` | What the customer pays | 47-49 | `document:/proposed-solution` | |
| `document:/proposed-solution/what-the-customer-pays/rental-contract` | Rental contract | 51-58 | `document:/proposed-solution/what-the-customer-pays` | |
| `document:/proposed-solution/what-the-customer-pays/rental-contract/price-rule` | Price rule | 55 | `document:/proposed-solution/what-the-customer-pays/rental-contract` | each price gives an amount in euros with the tax, and the period that it covers. |
| `document:/proposed-solution/what-the-customer-pays/deposit` | Deposit | 60-66 | `document:/proposed-solution/what-the-customer-pays` | |
| `document:/proposed-solution/what-the-customer-pays/deposit/deposit-rule` | Deposit rule | 64 | `document:/proposed-solution/what-the-customer-pays/deposit` | each deposit states its amount in euros and the day on which the customer gets it back. |
| `document:/proposed-solution/return-of-an-instrument` | Return of an instrument | 68-70 | `document:/proposed-solution` | |
| `document:/proposed-solution/return-of-an-instrument/reminder-before-the-return-day` | Reminder before the return day | 72-79 | `document:/proposed-solution/return-of-an-instrument` | |
| `document:/proposed-solution/data-records` | Data records | 81-83 | `document:/proposed-solution` | |
| `document:/proposed-solution/data-records/rental` | Rental | 85-93 | `document:/proposed-solution/data-records` | |
| `document:/proposed-solution/data-records/rental-line` | Rental line | 95-97 | `document:/proposed-solution/data-records` | |
| `document:/integration-and-data-flows` | Integration and data flows | 99-101 | `document:/` | |
| `document:/integration-and-data-flows/payment` | Payment | 103-111 | `document:/integration-and-data-flows` | |
| `document:/integration-and-data-flows/repair-order` | Repair order | 113-122 | `document:/integration-and-data-flows` | |
| `document:/integration-and-data-flows/reply-of-the-courier` | Reply of the courier | 124-133 | `document:/integration-and-data-flows` | |
| `document:/operational-and-security-posture` | Operational and security posture | 135-137 | `document:/` | |
| `document:/operational-and-security-posture/personal-data` | Personal data | 139-141 | `document:/operational-and-security-posture` | |
| `document:/operational-and-security-posture/personal-data/customer` | Customer | 143-151 | `document:/operational-and-security-posture/personal-data` | |
| `document:/operational-and-security-posture/personal-data/teacher` | Teacher | 153-163 | `document:/operational-and-security-posture/personal-data` | |
| `document:/operational-and-security-posture/shop-day` | Shop day | 165-174 | `document:/operational-and-security-posture` | |
| `document:/operational-and-security-posture/monthly-report` | Monthly report | 176-184 | `document:/operational-and-security-posture` | |
| `document:/rollout-and-risks` | Rollout and risks | 186-193 | `document:/` | |
| `document:/cost-and-effort` | Cost and effort | 195-197 | `document:/` | |
| `document:/open-questions` | Open questions | 199-201 | `document:/` | |
| `document:/work-at-the-counter` | Work at the counter | 203-205 | `document:/` | |
| `document:/work-at-the-counter/handover-of-a-cello` | Handover of a cello | 207-216 | `document:/work-at-the-counter` | |
| `document:/work-at-the-counter/tuning-of-a-violin` | Tuning of a violin | 218-225 | `document:/work-at-the-counter` | |
| `document:/insurance` | Insurance | 227-229 | `document:/` | |
| `document:/insurance/insurance-claim` | Insurance claim | 231-243 | `document:/insurance` | |
| `document:/insurance/bank-account-of-the-insurer` | Bank account of the insurer | 245-254 | `document:/insurance` | |
| `document:/school-visits` | School visits | 256-269 | `document:/` | |
| `document:/rental-room` | Rental room | 271-279 | `document:/` | |
| `document:/refunds` | Refunds | 281-286 | `document:/` | |
| `document:/technical-design` | Technical design | 288-290 | `document:/` | |
| `document:/technical-design/components` | Components | 292-299 | `document:/technical-design` | |
| `document:/technical-design/data-model` | Data model | 301-307 | `document:/technical-design` | |
| `design:/stay-with-paper-cards` | Stay with paper cards | 39 | `document:/options-considered` | |
| `design:/rental-program-from-a-vendor` | Rental program from a vendor | 40 | `document:/options-considered` | |
| `design:/rental-system-of-our-own` | Rental system of our own | 41 | `document:/options-considered` | |
| `design:/weekly-price` | Weekly price | 56 | `document:/proposed-solution/what-the-customer-pays/rental-contract` | |
| `design:/school-year-price` | School year price | 57 | `document:/proposed-solution/what-the-customer-pays/rental-contract` | |
| `design:/signature` | Signature | 58 | `document:/proposed-solution/what-the-customer-pays/rental-contract` | |
| `design:/fixed-deposit` | Fixed deposit | 65 | `document:/proposed-solution/what-the-customer-pays/deposit` | |
| `design:/share-of-the-price` | Share of the price | 66 | `document:/proposed-solution/what-the-customer-pays/deposit` | |
| `design:/email-reminder` | Email reminder | 76 | `document:/proposed-solution/return-of-an-instrument/reminder-before-the-return-day` | |
| `design:/text-message` | Text message | 77 | `document:/proposed-solution/return-of-an-instrument/reminder-before-the-return-day` | |
| `design:/letter` | Letter | 78 | `document:/proposed-solution/return-of-an-instrument/reminder-before-the-return-day` | |
| `design:/reminder-choice` | Reminder choice | 79 | `document:/proposed-solution/return-of-an-instrument/reminder-before-the-return-day` | |
| `design:/instrument` | Instrument | 89 | `document:/proposed-solution/data-records/rental` | |
| `design:/renter` | Renter | 90 | `document:/proposed-solution/data-records/rental` | |
| `design:/state` | State | 91 | `document:/proposed-solution/data-records/rental` | |
| `design:/last-day` | Last day | 92 | `document:/proposed-solution/data-records/rental` | |
| `design:/birthday-of-the-customer` | Birthday of the customer | 93 | `document:/proposed-solution/data-records/rental` | |
| `design:/payment-choice` | Payment choice | 107 | `document:/integration-and-data-flows/payment` | |
| `design:/ways-to-pay` | Ways to pay | 108 | `document:/integration-and-data-flows/payment` | |
| `design:/ways-to-pay/card` | Card | 109 | `design:/ways-to-pay` | |
| `design:/ways-to-pay/bank-transfer` | Bank transfer | 110 | `design:/ways-to-pay` | |
| `design:/ways-to-pay/direct-debit` | Direct debit | 111 | `design:/ways-to-pay` | |
| `design:/customer-name` | Customer name | 119 | `document:/integration-and-data-flows/repair-order` | |
| `design:/instrument~2` | Instrument | 120 | `document:/integration-and-data-flows/repair-order` | |
| `design:/work` | Work | 121 | `document:/integration-and-data-flows/repair-order` | |
| `design:/finishing-day` | Finishing day | 122 | `document:/integration-and-data-flows/repair-order` | |
| `design:/street` | Street | 130 | `document:/integration-and-data-flows/reply-of-the-courier` | |
| `design:/postal-code` | Postal code | 131 | `document:/integration-and-data-flows/reply-of-the-courier` | |
| `design:/city` | City | 132 | `document:/integration-and-data-flows/reply-of-the-courier` | |
| `design:/parcel-state` | Parcel state | 133 | `document:/integration-and-data-flows/reply-of-the-courier` | |
| `design:/first-name` | First name | 149 | `document:/operational-and-security-posture/personal-data/customer` | |
| `design:/last-name` | Last name | 150 | `document:/operational-and-security-posture/personal-data/customer` | |
| `design:/language` | Language | 151 | `document:/operational-and-security-posture/personal-data/customer` | |
| `design:/name` | Name | 159 | `document:/operational-and-security-posture/personal-data/teacher` | |
| `design:/subject` | Subject | 160 | `document:/operational-and-security-posture/personal-data/teacher` | |
| `design:/street~2` | Street | 161 | `document:/operational-and-security-posture/personal-data/teacher` | |
| `design:/postal-code~2` | Postal code | 162 | `document:/operational-and-security-posture/personal-data/teacher` | |
| `design:/city~2` | City | 163 | `document:/operational-and-security-posture/personal-data/teacher` | |
| `design:/tasks` | Tasks | 169 | `document:/operational-and-security-posture/shop-day` | |
| `design:/tasks/tune-the-pianos` | Tune the pianos | 170 | `design:/tasks` | |
| `design:/tasks/count-the-strings` | Count the strings | 171 | `design:/tasks` | |
| `design:/evening-tasks` | Evening tasks | 172 | `document:/operational-and-security-posture/shop-day` | |
| `design:/evening-tasks/close-the-till` | Close the till | 173 | `design:/evening-tasks` | |
| `design:/evening-tasks/lock-the-cabinet` | Lock the cabinet | 174 | `design:/evening-tasks` | |
| `design:/rentals-page` | Rentals page | 180 | `document:/operational-and-security-posture/monthly-report` | |
| `design:/repairs-page` | Repairs page | 181 | `document:/operational-and-security-posture/monthly-report` | |
| `design:/returns-page` | Returns page | 182 | `document:/operational-and-security-posture/monthly-report` | |
| `design:/printing` | Printing | 183 | `document:/operational-and-security-posture/monthly-report` | |
| `design:/recipients` | Recipients | 184 | `document:/operational-and-security-posture/monthly-report` | |
| `design:/head-of-the-shop` | Head of the shop | 192 | `document:/rollout-and-risks` | |
| `design:/platform-lead` | Platform lead | 193 | `document:/rollout-and-risks` | |
| `design:/check-the-passport` | Check the passport | 211 | `document:/work-at-the-counter/handover-of-a-cello` | |
| `design:/turn-the-pegs` | Turn the pegs | 212 | `document:/work-at-the-counter/handover-of-a-cello` | |
| `design:/look-along-the-neck` | Look along the neck | 213 | `document:/work-at-the-counter/handover-of-a-cello` | |
| `design:/play-a-scale` | Play a scale | 214 | `document:/work-at-the-counter/handover-of-a-cello` | |
| `design:/collect-the-deposit` | Collect the deposit | 215 | `document:/work-at-the-counter/handover-of-a-cello` | |
| `design:/sign-the-contract` | Sign the contract | 216 | `document:/work-at-the-counter/handover-of-a-cello` | |
| `design:/give-the-note` | Give the note | 222 | `document:/work-at-the-counter/tuning-of-a-violin` | |
| `design:/tune-the-a-string` | Tune the A string | 223 | `document:/work-at-the-counter/tuning-of-a-violin` | |
| `design:/tune-the-other-strings` | Tune the other strings | 224 | `document:/work-at-the-counter/tuning-of-a-violin` | |
| `design:/play-the-pairs` | Play the pairs | 225 | `document:/work-at-the-counter/tuning-of-a-violin` | |
| `design:/damaged-instrument` | Damaged instrument | 237 | `document:/insurance/insurance-claim` | |
| `design:/day-of-the-damage` | Day of the damage | 238 | `document:/insurance/insurance-claim` | |
| `design:/cause` | Cause | 239 | `document:/insurance/insurance-claim` | |
| `design:/account-holder` | Account holder | 240 | `document:/insurance/insurance-claim` | |
| `design:/iban` | IBAN | 241 | `document:/insurance/insurance-claim` | |
| `design:/bic` | BIC | 242 | `document:/insurance/insurance-claim` | |
| `design:/repair-cost` | Repair cost | 243 | `document:/insurance/insurance-claim` | |
| `design:/owner` | Owner | 251 | `document:/insurance/bank-account-of-the-insurer` | |
| `design:/account-number` | Account number | 252 | `document:/insurance/bank-account-of-the-insurer` | |
| `design:/bank-name` | Bank name | 253 | `document:/insurance/bank-account-of-the-insurer` | |
| `design:/currency` | Currency | 254 | `document:/insurance/bank-account-of-the-insurer` | |
| `design:/before-the-visit` | Before the visit | 260 | `document:/school-visits` | |
| `design:/before-the-visit/choose-the-instruments` | Choose the instruments | 261 | `design:/before-the-visit` | |
| `design:/before-the-visit/find-the-phone-number` | Find the phone number | 262 | `design:/before-the-visit` | |
| `design:/before-the-visit/call-the-secretary` | Call the secretary | 263 | `design:/before-the-visit` | |
| `design:/before-the-visit/note-the-day` | Note the day | 264 | `design:/before-the-visit` | |
| `design:/before-the-visit/reserve-the-van` | Reserve the van | 265 | `design:/before-the-visit` | |
| `design:/in-the-classroom` | In the classroom | 266 | `document:/school-visits` | |
| `design:/in-the-classroom/play-each-instrument` | Play each instrument | 267 | `design:/in-the-classroom` | |
| `design:/in-the-classroom/let-the-pupils-try` | Let the pupils try | 268 | `design:/in-the-classroom` | |
| `design:/in-the-classroom/hand-out-the-price-list` | Hand out the price list | 269 | `design:/in-the-classroom` | |
| `design:/climate` | Climate | 275 | `document:/rental-room` | |
| `design:/climate/temperature` | Temperature | 276 | `design:/climate` | |
| `design:/climate/humidity` | Humidity | 277 | `design:/climate` | |
| `design:/shelves` | Shelves | 278 | `document:/rental-room` | |
| `design:/door` | Door | 279 | `document:/rental-room` | |
| `design:/refund` | Refund | 285 | `document:/refunds` | |
| `design:/refund-fee` | Refund fee | 286 | `document:/refunds` | |
| `design:/api-gateway` | API gateway | 296 | `document:/technical-design/components` | |
| `design:/account-service` | Account service | 297 | `document:/technical-design/components` | |
| `design:/rental-service` | Rental service | 298 | `document:/technical-design/components` | |
| `design:/payment-service` | Payment service | 299 | `document:/technical-design/components` | |
| `design:/rentals` | rentals | 305 | `document:/technical-design/data-model` | |
| `design:/rental-lines` | rental_lines | 306 | `document:/technical-design/data-model` | |
| `design:/customers` | customers | 307 | `document:/technical-design/data-model` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| writes | `design:/reminder-choice` | `design:/email-reminder` | 79 | sends the email, the text message or the letter |
| writes | `design:/reminder-choice` | `design:/text-message` | 79 | sends the email, the text message or the letter |
| writes | `design:/reminder-choice` | `design:/letter` | 79 | sends the email, the text message or the letter |
