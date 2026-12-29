# move-plan-of-a-coffee-shop-warehouse

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| `document:/` | Move plan: the new warehouse of the coffee shop | 6-8 | | |
| `document:/floors-of-the-new-hall` | Floors of the new hall | 10 | `document:/` | |
| `document:/floors-of-the-new-hall/ground-floor` | Ground floor | 12-19 | `document:/floors-of-the-new-hall` | |
| `document:/floors-of-the-new-hall/first-floor` | First floor | 21-26 | `document:/floors-of-the-new-hall` | |
| `document:/teams` | Teams | 28-33 | `document:/` | |
| `document:/shared-lists` | Shared lists | 35-40 | `document:/` | |
| `document:/steps-of-the-move` | Steps of the move | 42-44 | `document:/` | |
| `document:/steps-of-the-move/load-a-truck-at-the-old-hall` | Load a truck at the old hall | 46-54 | `document:/steps-of-the-move` | |
| `document:/steps-of-the-move/build-the-shelves` | Build the shelves | 56-62 | `document:/steps-of-the-move` | |
| `document:/boxes-of-the-move` | Boxes of the move | 64 | `document:/` | |
| `document:/boxes-of-the-move/box-3` | Box 3 | 66-72 | `document:/boxes-of-the-move` | |
| `document:/boxes-of-the-move/box-14` | Box 14 | 74-81 | `document:/boxes-of-the-move` | |
| `document:/suppliers` | Suppliers | 83-87 | `document:/` | |
| `document:/suppliers/supplier-address-rule` | Supplier address rule | 87 | `document:/suppliers` | a supplier sends every delivery after 2 March to the new hall. |
| `document:/rules-of-the-move` | Rules of the move | 89-92 | `document:/` | |
| `document:/rules-of-the-move/last-delivery-at-the-old-hall` | Last delivery at the old hall | 91 | `document:/rules-of-the-move` | the old hall takes its last delivery of a supplier on 2 March, and every later delivery goes to the new hall. |
| `document:/rules-of-the-move/staff-parking` | Staff parking | 92 | `document:/rules-of-the-move` | the staff park at the new hall from 3 March. |
| `document:/after-the-move` | After the move | 94-97 | `document:/` | |
| `design:/loading-dock` | Loading dock | 14 | `document:/floors-of-the-new-hall/ground-floor` | |
| `design:/receiving-area` | Receiving area | 15 | `document:/floors-of-the-new-hall/ground-floor` | |
| `design:/cold-room` | Cold room | 16 | `document:/floors-of-the-new-hall/ground-floor` | |
| `design:/picking-aisles` | Picking aisles | 17 | `document:/floors-of-the-new-hall/ground-floor` | |
| `design:/packing-area` | Packing area | 18 | `document:/floors-of-the-new-hall/ground-floor` | |
| `design:/side-door-code` | Side door code | 19 | `document:/floors-of-the-new-hall/ground-floor` | |
| `design:/office` | Office | 23 | `document:/floors-of-the-new-hall/first-floor` | |
| `design:/staff-room` | Staff room | 24 | `document:/floors-of-the-new-hall/first-floor` | |
| `design:/meeting-room` | Meeting room | 25 | `document:/floors-of-the-new-hall/first-floor` | |
| `design:/season-store` | Season store | 26 | `document:/floors-of-the-new-hall/first-floor` | |
| `design:/move-team` | Move team | 30 | `document:/teams` | |
| `design:/shop-counter` | Shop counter | 31 | `document:/teams` | |
| `design:/planner` | Planner | 32 | `document:/teams` | |
| `design:/shelf-team` | Shelf team | 33 | `document:/teams` | |
| `design:/stock-sheet` | Stock sheet | 39 | `document:/shared-lists` | |
| `design:/floor-map` | Floor map | 40 | `document:/shared-lists` | |
| `design:/label-the-pallets` | Label the pallets | 44 | `document:/steps-of-the-move` | |
| `design:/hand-back-the-old-keys` | Hand back the old keys | 96 | `document:/after-the-move` | |
| `design:/clean-the-old-hall` | Clean the old hall | 97 | `document:/after-the-move` | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| writes | `design:/move-team` | `design:/stock-sheet` | 30 | after each truck writes the count of each product on the truck into the Stock sheet |
| writes | `design:/shop-counter` | `design:/stock-sheet` | 31 | after each sale lowers the count of the product in the Stock sheet |
| writes | `design:/planner` | `design:/floor-map` | 32 | draws the zones of the new hall into the Floor map |
| writes | `design:/shelf-team` | `design:/floor-map` | 33 | writes the number of each shelf into the Floor map |
