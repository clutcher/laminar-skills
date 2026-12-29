import test from "node:test";
import assert from "node:assert/strict";
import { createNumberedEntries, importUnnamedPartModule } from "./unnamedPartFixture.mjs";

const { joinGroupsIntoParts } = await importUnnamedPartModule("groups-of-the-answers/JoinedParts.mjs");
const { ListUnderReview } = await importUnnamedPartModule("list-under-review/ListUnderReview.mjs");

const CAMPING_WEEKEND = new ListUnderReview("Camping weekend", createNumberedEntries(["Tent", "Poles", "Pegs", "Stove", "Gas", "Route"]));

const createGroup = (thing, ...members) => ({ thing, members });

for (const [expectation, groups, expectedParts] of [
  ["keep 2 parts when the groups share only 1 entry", [createGroup("Shelter", 2, 3), createGroup("Ground", 3, 4)], [createGroup("Shelter", 2, 3), createGroup("Ground", 3, 4)]],
  ["give 1 part with the name of the earlier question when the groups share 2 entries", [createGroup("Shelter", 2, 3), createGroup("Night", 2, 3, 4)], [createGroup("Shelter", 2, 3, 4)]],
  ["give 1 part with the name of the later question when the earlier group has no name", [createGroup("", 2, 3), createGroup("Shelter", 2, 3)], [createGroup("Shelter", 2, 3)]],
  ["give 1 part when 2 groups hold the same single entry", [createGroup("Cooking", 5), createGroup("", 5)], [createGroup("Cooking", 5)]],
  ["leave out the entry that is the part itself when the joined part gets its name", [createGroup("", 1, 2, 3), createGroup("Tent", 2, 3)], [createGroup("Tent", 2, 3)]],
  ["keep 2 parts when the joined part would hold the whole list", [createGroup("Shelter", 1, 2, 3, 4), createGroup("Kitchen", 3, 4, 5, 6)], [createGroup("Shelter", 1, 2, 3, 4), createGroup("Kitchen", 3, 4, 5, 6)]],
  ["leave out a group when it only spans 2 parts that stand apart", [createGroup("Shelter", 2, 3), createGroup("Kitchen", 4, 5), createGroup("Gear", 2, 3, 4, 5)], [createGroup("Shelter", 2, 3), createGroup("Kitchen", 4, 5)]],
  ["keep a group over 2 parts when it holds an entry of neither part", [createGroup("Shelter", 2, 3), createGroup("Kitchen", 4, 5), createGroup("Gear", 1, 2, 3, 4, 5)], [createGroup("Shelter", 2, 3), createGroup("Kitchen", 4, 5), createGroup("Gear", 1, 2, 3, 4, 5)]],
  ["give the smaller part alone when the larger one adds only the thing itself", [createGroup("Tent", 2, 3), createGroup("Tent", 1, 2, 3)], [createGroup("Tent", 2, 3)]],
  ["keep a name that lists steps apart when it shares entries with a part", [createGroup("Shelter", 2, 3, 4), { ...createGroup("", 3), isAnotherFault: true }], [createGroup("Shelter", 2, 3, 4), createGroup("", 3)]],
  ["give no part when there is no group", [], []],
]) {
  test(`should ${expectation}`, () => {
    // when
    const parts = joinGroupsIntoParts(groups, CAMPING_WEEKEND);

    // then
    assert.deepEqual(parts, expectedParts);
  });
}
