import test from "node:test";
import assert from "node:assert/strict";
import { createNumberedEntries, importUnnamedPartModule } from "./unnamedPartFixture.mjs";

const { readGroupsOfASmallerThing, readGroupsOfTheDetails, readGroupsOfTheNamesThatListSteps, readGroupsOfThePlaces, readGroupsOfTheSchema, readGroupsOfWhichAreTogether } = await importUnnamedPartModule("groups-of-the-answers/GroupsOfTheAnswers.mjs");
const { ListUnderReview } = await importUnnamedPartModule("list-under-review/ListUnderReview.mjs");

const KENNEL = new ListUnderReview({ name: "Kennel" }, createNumberedEntries(["name", "street", "city", "address"]));

const createEntries = (key, values) => values.map((value, index) => ({ number: index + 1, [key]: value }));

const listMembers = groups => groups.map(({ members }) => members);

test("should group the entries by their other place when some entries belong here", () => {
  // given
  const answer = { entries: createEntries("place", ["here", "4", "inside address", "here"]) };

  // when
  const groups = readGroupsOfThePlaces(answer, KENNEL);

  // then
  assert.deepEqual(groups, [{ thing: "address", members: [2, 3] }]);
});

for (const [form, places] of [
  ["starts with the word elsewhere", ["Elsewhere: the vet", "Elsewhere: the groomer"]],
  ["says that the entry stands directly in it", ["directly in the vet", "the groomer directly"]],
]) {
  test(`should name each group by its own place when the answer ${form}`, () => {
    // given
    const answer = { entries: createEntries("place", ["here", ...places, "here"]) };

    // when
    const groups = readGroupsOfThePlaces(answer, KENNEL);

    // then
    assert.deepEqual(groups, [{ thing: "the vet", members: [2] }, { thing: "the groomer", members: [3] }]);
  });
}

test("should leave out a group of 1 when no entry belongs here", () => {
  // given
  const answer = { entries: createEntries("place", ["owner", "map", "map", "post office"]) };

  // when
  const groups = readGroupsOfThePlaces(answer, KENNEL);

  // then
  assert.deepEqual(listMembers(groups), [[2, 3]]);
});

test("should read no group when every entry takes the same place of the schema", () => {
  // given
  const answer = { schema: "entity", places: createEntries("place", ["field", "field", "field", "field"]) };

  // when
  const groups = readGroupsOfTheSchema(answer, KENNEL);

  // then
  assert.deepEqual(groups, []);
});

test("should leave out the entry that is itself the thing when a group of the smaller thing holds it", () => {
  // given
  const answer = { first: "some about a smaller thing", groups: [{ thing: "Address", members: [2, 3, 4] }] };

  // when
  const groups = readGroupsOfASmallerThing(answer, KENNEL);

  // then
  assert.deepEqual(listMembers(groups), [[2, 3]]);
});

for (const first of ["all about Name itself", "not sure"]) {
  test(`should read no group of the smaller thing when the answer starts with ${first}`, () => {
    // given
    const answer = { first, groups: [{ thing: "Address", members: [2, 3] }] };

    // when
    const groups = readGroupsOfASmallerThing(answer, KENNEL);

    // then
    assert.deepEqual(groups, []);
  });
}

test("should keep every entry of a group when the question on what is together holds the thing itself", () => {
  // given
  const answer = { anyGroup: "some", groups: [{ members: [2, 3, 4], thing: "Address" }] };

  // when
  const groups = readGroupsOfWhichAreTogether(answer, KENNEL);

  // then
  assert.deepEqual(listMembers(groups), [[2, 3, 4]]);
});

test("should group the details by their part when the answer names the part in other letters", () => {
  // given
  const entries = [{ number: 1, answer: "direct part", of: "" }, { number: 2, answer: "detail", of: "Address" }, { number: 3, answer: "detail", of: "the address" }, { number: 4, answer: "not sure", of: "" }];

  // when
  const groups = readGroupsOfTheDetails({ entries }, KENNEL);

  // then
  assert.deepEqual(groups, [{ thing: "Address", members: [2, 3] }]);
});

test("should give each name that lists steps a group of its own", () => {
  // given
  const answer = { numbers: [1, 3] };

  // when
  const groups = readGroupsOfTheNamesThatListSteps(answer, KENNEL);

  // then
  assert.deepEqual(listMembers(groups), [[1], [3]]);
});

const MEMBER = new ListUnderReview({ name: "Member" }, createNumberedEntries(["member_id", "customer", "customer_name", "joined_on"]));

test("should read no group when an entry is itself the place of the schema and only 1 other entry stands with it", () => {
  // given
  const answer = { schema: "entity", places: createEntries("place", ["key", "customer", "customer", "date"]) };

  // when
  const groups = readGroupsOfTheSchema(answer, MEMBER);

  // then
  assert.deepEqual(groups, []);
});
