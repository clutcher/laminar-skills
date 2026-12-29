// aboutId names the 1 of the ids that a question is about, where several questions of a check have the same ids.
export class TargetAbstractionIds {
  constructor(ids, aboutId) {
    this.ids = Object.freeze([...ids]);
    if (aboutId !== undefined) this.aboutId = aboutId;
  }

  createKey() {
    return createKeyOfTheQuestion({ ids: this.ids });
  }
}

// Different for each question of 1 check. It takes also the target as a run file holds it.
export function createKeyOfTheQuestion({ ids, aboutId }) {
  const sortedIds = [...ids].sort();
  return JSON.stringify(aboutId === undefined ? sortedIds : { ids: sortedIds, aboutId });
}
