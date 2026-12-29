# prd-of-a-stationery-shop-loyalty-card

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | PRD: the loyalty card of the stationery shop | 7 | | |
| `document:/table-of-contents` | Table of Contents | 9-25 | `document:/` | |
| `document:/summary` | Summary | 27-29 | `document:/` | |
| `document:/problem` | Problem | 31-35 | `document:/` | |
| `document:/goals-and-non-goals` | Goals and non-goals | 37-45 | `document:/` | |
| `document:/who-uses-it` | Who uses it | 47-53 | `document:/` | |
| `document:/what-we-build` | What we build | 55-77 | `document:/` | |
| `document:/rules-of-the-points` | Rules of the points | 79-87 | `document:/` | |
| `document:/rules-of-the-points/earning-points` | Earning points | 83 | `document:/rules-of-the-points` | the customer gets 1 point for each full euro of a purchase. |
| `document:/rules-of-the-points/end-of-points` | End of points | 84 | `document:/rules-of-the-points` | a customer loses a point 18 months after the purchase that earned it. |
| `document:/rules-of-the-points/gift-vouchers` | Gift vouchers | 85 | `document:/rules-of-the-points` | the customer gets no points for a gift voucher, because the person who uses it gets them. |
| `document:/from-the-till-to-the-card` | From the till to the card | 89-107 | `document:/` | |
| `document:/screens-and-receipt` | Screens and receipt | 109-124 | `document:/` | |
| `document:/life-of-a-card` | Life of a card | 126-143 | `document:/` | |
| `document:/data-that-we-keep` | Data that we keep | 145-158 | `document:/` | |
| `document:/acceptance-criteria` | Acceptance criteria | 160-167 | `document:/` | |
| `document:/test-list` | Test list | 169-178 | `document:/` | |
| `document:/success-metrics` | Success metrics | 180-188 | `document:/` | |
| `document:/release-plan` | Release plan | 190-194 | `document:/` | |
| `document:/open-questions` | Open questions | 196-199 | `document:/` | |
| `design:/sign-up-at-the-till` | Sign-up at the till | 59 | `document:/what-we-build` | |
| `design:/sign-up-on-the-website` | Sign-up on the website | 60 | `document:/what-we-build` | |
| `design:/voucher` | Voucher | 61 | `document:/what-we-build` | |
| `design:/office-card` | Office card | 62 | `document:/what-we-build` | |
| `design:/birthday-message` | Birthday message | 63 | `document:/what-we-build` | |
| `design:/card` | Card | 67 | `document:/what-we-build` | |
| `design:/card/points` | Points | 68 | `design:/card` | |
| `design:/loyalty-app/point-history` | Point history | 69, 100, 154 | `design:/loyalty-app` | |
| `design:/welcome-letter` | Welcome letter | 70 | `document:/what-we-build` | |
| `design:/welcome-letter/greeting` | Greeting | 71 | `design:/welcome-letter` | |
| `design:/welcome-letter/plastic-card` | Plastic card | 72 | `design:/welcome-letter` | |
| `design:/welcome-letter/short-guide` | Short guide | 73 | `design:/welcome-letter` | |
| `design:/welcome-letter/window-position` | Window position | 74 | `design:/welcome-letter` | |
| `design:/welcome-letter/postage` | Postage | 75 | `design:/welcome-letter` | |
| `design:/till` | till | 91 | `document:/from-the-till-to-the-card` | |
| `design:/till-service` | Till service | 95, 105 | `document:/from-the-till-to-the-card` | |
| `design:/point-calculator` | Point calculator | 95 | | |
| `design:/loyalty-app` | Loyalty app | 98 | | |
| `design:/loyalty-app/balance-screen` | Balance screen | 99 | `design:/loyalty-app` | |
| `design:/point-balance` | point balance | 105 | `document:/from-the-till-to-the-card` | |
| `design:/return-desk` | Return desk | 105 | `document:/from-the-till-to-the-card` | |
| `design:/active-card` | Active card | 132 | | |
| `design:/blocked-card` | Blocked card | 133 | | |
| `design:/closed-card` | Closed card | 134 | | |
| `design:/email-address` | email_address | 151 | `document:/data-that-we-keep` | |
| `design:/first-name` | first_name | 152 | `document:/data-that-we-keep` | |
| `design:/birthday` | birthday | 153 | `document:/data-that-we-keep` | |
| `design:/cards-in-use` | Cards in use | 184 | `document:/success-metrics` | |
| `design:/vouchers-per-month` | Vouchers per month | 185 | `document:/success-metrics` | |
| `design:/time-at-the-till` | Time at the till | 186 | `document:/success-metrics` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| calls | `design:/till-service` | `design:/point-calculator` | 95 | till[Till service] -->\|sends the total of the purchase\| calculator[Point calculator] |
| reads | `design:/loyalty-app/balance-screen` | `design:/loyalty-app/point-history` | 102 | balance -->\|reads the last 20 changes\| history |
| writes | `design:/till-service` | `design:/point-balance` | 105 | The Till service raises the point balance after each purchase |
| writes | `design:/return-desk` | `design:/point-balance` | 105 | the Return desk lowers the point balance when a customer brings something back |

## Checking texts

| Lines | Text |
|---|---|
| 164 | A purchase of 12.80 euros with a card shows 12 new points on the receipt. |
| 165 | Points from a purchase of 18 months ago are gone from the card on the next day. |
| 166 | A gift voucher of 20 euros gives no points. |
| 167 | A new customer has a card in less than 1 minute at the till. |
| 173 | Buy an eraser for 50 cents with a card, and see that the card has 1 new point. |
| 174 | Buy a pen without a card, and see that the receipt has no line about points. |

## Possible pairs

| First | Second | Difference |
|---|---|---|
| `design:/till` | `design:/till-service` | 1 name has 1 more word at its end |

## Not read

| Lines | Form | Reason |
|---|---|---|
| 96 | mermaid | a question of a flowchart and the arrow at it |
| 97 | mermaid | an arrow at a question of a flowchart |
| 113 | picture | no reader for pictures yet |
| 118-123 | none | the block names no form |
