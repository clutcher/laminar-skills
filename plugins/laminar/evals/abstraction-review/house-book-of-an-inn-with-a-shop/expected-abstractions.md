# house-book-of-an-inn-with-a-shop

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | House book of the inn with a shop | 6-8 | | |
| `document:/garden` | Garden | 10-18 | `document:/` | |
| `document:/bed-of-room-3` | Bed of room 3 | 20-28 | `document:/` | |
| `document:/shop-floor` | Shop floor | 30-39 | `document:/` | |
| `document:/sewing-a-curtain` | Sewing a curtain | 41-49 | `document:/` | |
| `document:/known-problems` | Known problems | 51-60 | `document:/` | |
| `document:/safety-plan-of-the-summer-party` | Safety plan of the summer party | 62-69 | `document:/` | |
| `document:/stall-card` | Stall card | 71-80 | `document:/` | |
| `document:/house-keys` | House keys | 82-89 | `document:/` | |
| `document:/washing-and-ironing` | Washing and ironing | 91-98 | `document:/` | |
| `design:/lawn` | Lawn | 14 | `document:/garden` | |
| `design:/orchard` | Orchard | 15 | `document:/garden` | |
| `design:/pond` | Pond | 16 | `document:/garden` | |
| `design:/vegetable-beds` | Vegetable beds | 17 | `document:/garden` | |
| `design:/terrace` | Terrace | 18 | `document:/garden` | |
| `design:/slatted-frame` | Slatted frame | 24 | `document:/bed-of-room-3` | |
| `design:/mattress` | Mattress | 25 | `document:/bed-of-room-3` | |
| `design:/fitted-sheet` | Fitted sheet | 26 | `document:/bed-of-room-3` | |
| `design:/duvet` | Duvet | 27 | `document:/bed-of-room-3` | |
| `design:/pillows` | Pillows | 28 | `document:/bed-of-room-3` | |
| `design:/bread-counter` | Bread counter | 34 | `document:/shop-floor` | |
| `design:/cheese-counter` | Cheese counter | 35 | `document:/shop-floor` | |
| `design:/red-wine-shelf` | Red wine shelf | 36 | `document:/shop-floor` | |
| `design:/white-wine-shelf` | White wine shelf | 37 | `document:/shop-floor` | |
| `design:/vegetable-stand` | Vegetable stand | 38 | `document:/shop-floor` | |
| `design:/till` | Till | 39 | `document:/shop-floor` | |
| `design:/measure-the-window` | Measure the window | 45 | `document:/sewing-a-curtain` | |
| `design:/cut-the-fabric` | Cut the fabric | 46 | `document:/sewing-a-curtain` | |
| `design:/press-the-fabric` | Press the fabric | 47 | `document:/sewing-a-curtain` | |
| `design:/sew-the-hems` | Sew the hems | 48 | `document:/sewing-a-curtain` | |
| `design:/hang-the-curtain` | Hang the curtain | 49 | `document:/sewing-a-curtain` | |
| `design:/dripping-tap-in-the-kitchen` | Dripping tap in the kitchen | 57 | `document:/known-problems` | |
| `design:/loose-step-on-the-cellar-stairs` | Loose step on the cellar stairs | 58 | `document:/known-problems` | |
| `design:/slow-wifi-on-the-top-floor` | Slow wifi on the top floor | 59 | `document:/known-problems` | |
| `design:/order-number-of-the-new-tap` | Order number of the new tap | 60 | `document:/known-problems` | |
| `design:/lane-for-the-fire-engine` | Lane for the fire engine | 66 | `document:/safety-plan-of-the-summer-party` | |
| `design:/ways-out` | Ways out | 67 | `document:/safety-plan-of-the-summer-party` | |
| `design:/lost-children` | Lost children | 68 | `document:/safety-plan-of-the-summer-party` | |
| `design:/first-aid` | First aid | 69 | `document:/safety-plan-of-the-summer-party` | |
| `design:/stall-number` | Stall number | 75 | `document:/stall-card` | |
| `design:/goods` | Goods | 76 | `document:/stall-card` | |
| `design:/size-of-the-stall` | Size of the stall | 77 | `document:/stall-card` | |
| `design:/name-of-the-stall-owner` | Name of the stall owner | 78 | `document:/stall-card` | |
| `design:/phone-number-of-the-stall-owner` | Phone number of the stall owner | 79 | `document:/stall-card` | |
| `design:/rent-of-the-stall` | Rent of the stall | 80 | `document:/stall-card` | |
| `design:/cut-a-key` | Cut a key | 86 | `document:/house-keys` | |
| `design:/file-the-teeth-of-a-new-key` | File the teeth of a new key | 87 | `document:/house-keys` | |
| `design:/take-back-a-key` | Take back a key | 88 | `document:/house-keys` | |
| `design:/replace-a-lost-key` | Replace a lost key | 89 | `document:/house-keys` | |
| `design:/sort-the-linen` | Sort the linen | 95 | `document:/washing-and-ironing` | |
| `design:/wash-the-linen` | Wash the linen | 96 | `document:/washing-and-ironing` | |
| `design:/iron-the-linen` | Iron the linen | 97 | `document:/washing-and-ironing` | |
| `design:/fold-the-linen` | Fold the linen | 98 | `document:/washing-and-ironing` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
