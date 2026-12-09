const MAIN_BRANCH_REFS = new Set(["main", "heads/main", "refs/heads/main"]);

export const MAIN_BRANCH_RULE = "main is never deleted, locally or on origin (D348)";

export function isMainBranchRef(refName) {
  return MAIN_BRANCH_REFS.has(refName);
}
