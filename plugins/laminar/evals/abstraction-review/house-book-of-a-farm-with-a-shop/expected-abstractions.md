# house-book-of-a-farm-with-a-shop

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | House book of the farm with a shop | 6-8 | | |
| `document:/garden` | Garden | 10-18 | `document:/` | |
| `document:/room-3` | Room 3 | 20-28 | `document:/` | |
| `document:/shop-floor` | Shop floor | 30-38 | `document:/` | |
| `document:/sewing-a-curtain` | Sewing a curtain | 40-48 | `document:/` | |
| `document:/known-problems` | Known problems | 50-59 | `document:/` | |
| `document:/questions-that-guests-ask` | Questions that guests ask | 61-68 | `document:/` | |
| `document:/safety-plan-of-the-summer-party` | Safety plan of the summer party | 70-77 | `document:/` | |
| `document:/stall-card` | Stall card | 79-87 | `document:/` | |
| `document:/parking-permit` | Parking permit | 89-97 | `document:/` | |
| `document:/house-keys` | House keys | 99-106 | `document:/` | |
| `document:/washing-and-parking` | Washing and parking | 108-115 | `document:/` | |
| `design:/lawn` | Lawn | 14 | `document:/garden` | |
| `design:/orchard` | Orchard | 15 | `document:/garden` | |
| `design:/drain-plug-of-the-pond` | Drain plug of the pond | 16 | `document:/garden` | |
| `design:/vegetable-beds` | Vegetable beds | 17 | `document:/garden` | |
| `design:/terrace` | Terrace | 18 | `document:/garden` | |
| `design:/slatted-frame` | Slatted frame | 24 | `document:/room-3` | |
| `design:/mattress` | Mattress | 25 | `document:/room-3` | |
| `design:/fitted-sheet` | Fitted sheet | 26 | `document:/room-3` | |
| `design:/duvet` | Duvet | 27 | `document:/room-3` | |
| `design:/pillows` | Pillows | 28 | `document:/room-3` | |
| `design:/bread-counter` | Bread counter | 34 | `document:/shop-floor` | |
| `design:/cheese-counter` | Cheese counter | 35 | `document:/shop-floor` | |
| `design:/wine-corner` | Wine corner | 36 | `document:/shop-floor` | |
| `design:/vegetable-stand` | Vegetable stand | 37 | `document:/shop-floor` | |
| `design:/till` | Till | 38 | `document:/shop-floor` | |
| `design:/measure-the-window` | Measure the window | 44 | `document:/sewing-a-curtain` | |
| `design:/cut-the-fabric` | Cut the fabric | 45 | `document:/sewing-a-curtain` | |
| `design:/thread-the-needle` | Thread the needle | 46 | `document:/sewing-a-curtain` | |
| `design:/sew-the-hems` | Sew the hems | 47 | `document:/sewing-a-curtain` | |
| `design:/hang-the-curtain` | Hang the curtain | 48 | `document:/sewing-a-curtain` | |
| `design:/dripping-tap-in-the-kitchen` | Dripping tap in the kitchen | 56 | `document:/known-problems` | |
| `design:/loose-step-on-the-cellar-stairs` | Loose step on the cellar stairs | 57 | `document:/known-problems` | |
| `design:/slow-wifi-on-the-top-floor` | Slow wifi on the top floor | 58 | `document:/known-problems` | |
| `design:/squeaky-door-of-room-2` | Squeaky door of room 2 | 59 | `document:/known-problems` | |
| `design:/when-is-breakfast` | When is breakfast? | 65 | `document:/questions-that-guests-ask` | |
| `design:/can-i-bring-my-dog` | Can I bring my dog? | 66 | `document:/questions-that-guests-ask` | |
| `design:/where-does-the-bus-stop` | Where does the bus stop? | 67 | `document:/questions-that-guests-ask` | |
| `design:/how-do-i-pay` | How do I pay? | 68 | `document:/questions-that-guests-ask` | |
| `design:/lane-for-the-fire-engine` | Lane for the fire engine | 74 | `document:/safety-plan-of-the-summer-party` | |
| `design:/ways-out` | Ways out | 75 | `document:/safety-plan-of-the-summer-party` | |
| `design:/lost-children` | Lost children | 76 | `document:/safety-plan-of-the-summer-party` | |
| `design:/small-plasters` | Small plasters | 77 | `document:/safety-plan-of-the-summer-party` | |
| `design:/stall-number` | Stall number | 83 | `document:/stall-card` | |
| `design:/goods` | Goods | 84 | `document:/stall-card` | |
| `design:/size-of-the-stall` | Size of the stall | 85 | `document:/stall-card` | |
| `design:/stall-owner` | Stall owner | 86 | `document:/stall-card` | |
| `design:/rent-of-the-stall` | Rent of the stall | 87 | `document:/stall-card` | |
| `design:/permit-number` | Permit number | 93 | `document:/parking-permit` | |
| `design:/first-day` | First day | 94 | `document:/parking-permit` | |
| `design:/last-day` | Last day | 95 | `document:/parking-permit` | |
| `design:/parking-bay` | Parking bay | 96 | `document:/parking-permit` | |
| `design:/colour-of-the-car` | Colour of the car | 97 | `document:/parking-permit` | |
| `design:/cut-a-key` | Cut a key | 103 | `document:/house-keys` | |
| `design:/hand-out-a-key` | Hand out a key | 104 | `document:/house-keys` | |
| `design:/take-back-a-key` | Take back a key | 105 | `document:/house-keys` | |
| `design:/replace-a-lost-key` | Replace a lost key | 106 | `document:/house-keys` | |
| `design:/sort-the-linen` | Sort the linen | 112 | `document:/washing-and-parking` | |
| `design:/wash-the-linen` | Wash the linen | 113 | `document:/washing-and-parking` | |
| `design:/open-the-barrier` | Open the barrier | 114 | `document:/washing-and-parking` | |
| `design:/paint-the-parking-bays` | Paint the parking bays | 115 | `document:/washing-and-parking` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
