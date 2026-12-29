export class OpenCalls {
  constructor() {
    this.calls = [];
    this.fragments = [];
  }

  openFragment() {
    this.fragments.push({ callsBefore: this.calls, callsOpenedInside: [], callsWhereAnotherBranchRuns: this.calls, holdsSeveralBranches: false });
  }

  startNextBranch() {
    const fragment = this.fragments.at(-1);
    fragment.callsWhereAnotherBranchRuns = fragment.holdsSeveralBranches ? [...fragment.callsWhereAnotherBranchRuns, ...this.calls] : this.calls;
    fragment.holdsSeveralBranches = true;
    this.calls = [...new Set([...fragment.callsBefore, ...fragment.callsOpenedInside])];
  }

  closeFragment() {
    const { callsWhereAnotherBranchRuns } = this.fragments.pop();
    this.calls = [...new Set([...callsWhereAnotherBranchRuns, ...this.calls])];
  }

  openCall({ fromKey, toKey }) {
    const call = { fromKey, toKey };
    this.calls = [...this.calls, call];
    for (const { callsOpenedInside } of this.fragments) callsOpenedInside.push(call);
  }

  closeCallThatIsAnswered({ fromKey, toKey }) {
    const index = this.calls.findLastIndex(call => call.fromKey === toKey && call.toKey === fromKey);
    if (index === -1) return false;
    this.calls = this.calls.toSpliced(index, 1);
    return true;
  }

  closeLatestCall() {
    this.calls = this.calls.slice(0, -1);
  }
}
