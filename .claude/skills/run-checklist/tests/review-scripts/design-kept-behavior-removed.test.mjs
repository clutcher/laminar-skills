import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { findLostBehavior, listRemovedMethods } = await import(path.join(scripts, "written/KeptBehavior.mjs"));
const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));

const LOCKER_DESK_FILE = "src/main/java/lockers/LockerDesk.java";

const OLD_LOCKER_DESK = `class LockerDesk {
  public Locker openLocker(String lockerId) {
    return findLocker(lockerId);
  }

  private Locker findLocker(String lockerId) {
    Locker locker = lockers.get(lockerId);
    if (locker == null) {
      String missingMessage = "The locker " + lockerId + " does not exist";
      throw new IllegalStateException(missingMessage);
    }

    return locker;
  }
}
`;

const WRITTEN_LOCKER_DESK = `class LockerDesk {
  public Locker openLocker(String lockerId) {
    return lockers.get(lockerId);
  }
}
`;

const WRITTEN_LOCKER_DESK_THAT_KEEPS_THE_TEXT = `class LockerDesk {
  public Locker openLocker(String lockerId) {
    if (!lockers.has(lockerId)) throw new IllegalStateException("The locker " + lockerId + " does not exist");
    return lockers.get(lockerId);
  }
}
`;

const findLostOf = (writtenText, removedMethods) => findLostBehavior({
  changedFiles: [LOCKER_DESK_FILE],
  readOldText: () => OLD_LOCKER_DESK,
  readWrittenText: () => writtenText,
  writtenProductionTexts: [writtenText],
  removedMethods,
});

const createRemoved = more => ({ file: LOCKER_DESK_FILE, oldFile: LOCKER_DESK_FILE, name: "findLocker", ...more });

test("should report the failure text of a removed method that no written statement keeps", () => {
  // given
  const removedMethods = [createRemoved({})];

  // when
  const lost = findLostOf(WRITTEN_LOCKER_DESK, removedMethods);

  // then
  assert.equal(lost.length, 1);
  assert.equal(lost[0].kind, "failure text");
  assert.equal(lost[0].says, "LockerDesk#findLocker lost the failure text \"the locker does not exist\"; the model removes the method and names no method or check that replaces it");
});

test("should report nothing when the written code keeps the text or the model names the replacement", () => {
  // given
  const removedMethods = [createRemoved({})];

  // when
  const lostWhenKept = findLostOf(WRITTEN_LOCKER_DESK_THAT_KEEPS_THE_TEXT, removedMethods);
  const lostWhenReplaced = findLostOf(WRITTEN_LOCKER_DESK, [createRemoved({ replacedBy: "LockerShelf#getLocker" })]);

  // then
  assert.deepEqual([...lostWhenKept, ...lostWhenReplaced], []);
});

test("should list each removed name of a class with the replacement the model names", () => {
  // given
  const model = createDesignModel({
    version: 1,
    folders: [{ path: "src/main/java/lockers", kind: "modified", innerAbstractions: [{ name: "LockerDesk.java", kind: "modified" }] }],
    classes: [{ file: LOCKER_DESK_FILE, kindWord: "class", name: "LockerDesk", removed: ["findLocker", "closeLocker"], replacedBy: [{ removed: "findLocker", by: "LockerShelf#getLocker" }] }],
    decisions: {},
  });

  // when
  const removedMethods = listRemovedMethods(model);

  // then
  assert.deepEqual(removedMethods.map(removed => `${removed.name} ${removed.replacedBy}`), ["findLocker LockerShelf#getLocker", "closeLocker undefined"]);
});
