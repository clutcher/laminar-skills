import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { removeScratchRepositories, scratchChange, scripts, WalkedExtract } from "./scratch-change.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));

const JAVA = "library/src/main/java/com/example/library";

const LANGUAGES = {
  Java: {
    base: {
      [`${JAVA}/notice/LoanNotice.java`]: [
        "package com.example.library.notice;",
        "",
        "public sealed interface LoanNotice {",
        "    record LoanOverdue(String bookId) implements LoanNotice {}",
        "}",
      ],
      [`${JAVA}/desk/ReturnDesk.java`]: ["package com.example.library.desk;", "", "public class ReturnDesk {", "}"],
      [`${JAVA}/desk/FineDesk.java`]: ["package com.example.library.desk;", "", "public class FineDesk {", "}"],
    },
    change: {
      [`${JAVA}/notice/LoanNotice.java`]: [
        "package com.example.library.notice;",
        "",
        "public sealed interface LoanNotice {",
        "    record LoanOverdue(String bookId) implements LoanNotice {}",
        "",
        "    static boolean isOverdue(LoanNotice notice) {",
        "        return notice instanceof LoanOverdue;",
        "    }",
        "}",
      ],
      [`${JAVA}/desk/ReturnDesk.java`]: [
        "package com.example.library.desk;",
        "",
        "import com.example.library.notice.LoanNotice;",
        "import com.example.library.notice.LoanNotice.LoanOverdue;",
        "",
        "public class ReturnDesk {",
        "    public boolean blocksReturn(LoanNotice notice) {",
        "        return notice instanceof LoanOverdue;",
        "    }",
        "}",
      ],
      [`${JAVA}/desk/FineDesk.java`]: [
        "package com.example.library.desk;",
        "",
        "import com.example.library.notice.LoanNotice;",
        "",
        "public class FineDesk {",
        "    public boolean chargesFine(LoanNotice notice) {",
        "        return notice instanceof LoanNotice.LoanOverdue;",
        "    }",
        "}",
      ],
    },
    bare: `${JAVA}/desk/ReturnDesk.java`,
  },
  Kotlin: {
    base: {
      [`${JAVA}/notice/HoldNotice.kt`]: [
        "package com.example.library.notice",
        "",
        "sealed interface HoldNotice {",
        "    data class HoldExpired(val bookId: String) : HoldNotice",
        "}",
      ],
      [`${JAVA}/desk/HoldShelf.kt`]: ["package com.example.library.desk", "", "class HoldShelf {", "}"],
      [`${JAVA}/desk/HoldLetter.kt`]: ["package com.example.library.desk", "", "class HoldLetter {", "}"],
    },
    change: {
      [`${JAVA}/notice/HoldNotice.kt`]: [
        "package com.example.library.notice",
        "",
        "sealed interface HoldNotice {",
        "    data class HoldExpired(val bookId: String) : HoldNotice",
        "",
        "    fun isExpired(): Boolean = this is HoldExpired",
        "}",
      ],
      [`${JAVA}/desk/HoldShelf.kt`]: [
        "package com.example.library.desk",
        "",
        "import com.example.library.notice.HoldNotice",
        "import com.example.library.notice.HoldNotice.HoldExpired",
        "",
        "class HoldShelf {",
        "    fun clears(notice: HoldNotice): Boolean = notice is HoldExpired",
        "}",
      ],
      [`${JAVA}/desk/HoldLetter.kt`]: [
        "package com.example.library.desk",
        "",
        "import com.example.library.notice.HoldNotice",
        "",
        "class HoldLetter {",
        "    fun sends(notice: HoldNotice): Boolean = notice is HoldNotice.HoldExpired",
        "}",
      ],
    },
    bare: `${JAVA}/desk/HoldShelf.kt`,
  },
  "C#": {
    base: {
      "Library/Notices/RenewalNotice.cs": [
        "namespace Library.Notices",
        "{",
        "    public abstract record RenewalNotice",
        "    {",
        "        public sealed record RenewalRefused(string BookId) : RenewalNotice;",
        "    }",
        "",
        "    public sealed record RenewalGranted(string BookId);",
        "}",
      ],
      "Library/Desk/RenewalDesk.cs": ["namespace Library.Desk", "{", "    public class RenewalDesk", "    {", "    }", "}"],
      "Library/Desk/RenewalLetter.cs": ["namespace Library.Desk", "{", "    public class RenewalLetter", "    {", "    }", "}"],
    },
    change: {
      "Library/Notices/RenewalNotice.cs": [
        "namespace Library.Notices",
        "{",
        "    public abstract record RenewalNotice",
        "    {",
        "        public sealed record RenewalRefused(string BookId) : RenewalNotice;",
        "",
        "        public bool IsRefused() => this is RenewalRefused;",
        "    }",
        "",
        "    public sealed record RenewalGranted(string BookId);",
        "}",
      ],
      "Library/Desk/RenewalDesk.cs": [
        "using RenewalRefused = Library.Notices.RenewalNotice.RenewalRefused;",
        "using RenewalGranted = Library.Notices.RenewalGranted;",
        "",
        "namespace Library.Desk",
        "{",
        "    public class RenewalDesk",
        "    {",
        "        public bool Blocks(object notice) => notice is RenewalRefused;",
        "",
        "        public bool Extends(object notice) => notice is RenewalGranted;",
        "    }",
        "}",
      ],
      "Library/Desk/RenewalLetter.cs": [
        "using Library.Notices;",
        "",
        "namespace Library.Desk",
        "{",
        "    public class RenewalLetter",
        "    {",
        "        public bool Sends(object notice) => notice is RenewalNotice.RenewalRefused;",
        "    }",
        "}",
      ],
    },
    bare: "Library/Desk/RenewalDesk.cs",
  },
  TypeScript: {
    base: {
      "web/src/notices/ReservationNotice.ts": [
        "export namespace ReservationNotice {",
        "  export class ReservationReady {",
        "    constructor(readonly bookId: string) {}",
        "  }",
        "}",
      ],
      "web/src/desk/pickupDesk.ts": ["export function pickupOf(notice: unknown): boolean {", "  return false;", "}"],
      "web/src/desk/pickupLetter.ts": ["export function letterOf(notice: unknown): boolean {", "  return false;", "}"],
    },
    change: {
      "web/src/notices/ReservationNotice.ts": [
        "export namespace ReservationNotice {",
        "  export class ReservationReady {",
        "    constructor(readonly bookId: string) {}",
        "  }",
        "",
        "  export function isReady(notice: unknown): boolean {",
        "    return notice instanceof ReservationReady;",
        "  }",
        "}",
      ],
      "web/src/desk/pickupDesk.ts": [
        "import { ReservationNotice } from \"../notices/ReservationNotice\";",
        "import ReservationReady = ReservationNotice.ReservationReady;",
        "",
        "export function pickupOf(notice: unknown): boolean {",
        "  return notice instanceof ReservationReady;",
        "}",
      ],
      "web/src/desk/pickupLetter.ts": [
        "import { ReservationNotice } from \"../notices/ReservationNotice\";",
        "",
        "export function letterOf(notice: unknown): boolean {",
        "  return notice instanceof ReservationNotice.ReservationReady;",
        "}",
      ],
    },
    bare: "web/src/desk/pickupDesk.ts",
  },
  Python: {
    base: {
      "library/notices/card_notice.py": [
        "class CardNotice:",
        "    class CardExpired:",
        "        def __init__(self, reader_id):",
        "            self.reader_id = reader_id",
      ],
      "library/desk/card_desk.py": ["def blocks_loan(notice):", "    return False"],
      "library/desk/card_letter.py": ["def sends_letter(notice):", "    return False"],
    },
    change: {
      "library/notices/card_notice.py": [
        "class CardNotice:",
        "    class CardExpired:",
        "        def __init__(self, reader_id):",
        "            self.reader_id = reader_id",
        "",
        "    def is_expired(self):",
        "        return isinstance(self, CardNotice.CardExpired)",
      ],
      "library/desk/card_desk.py": [
        "from library.notices.card_notice import CardNotice",
        "",
        "CardExpired = CardNotice.CardExpired",
        "",
        "",
        "def blocks_loan(notice):",
        "    return isinstance(notice, CardExpired)",
      ],
      "library/desk/card_letter.py": [
        "from library.notices.card_notice import CardNotice",
        "",
        "",
        "def sends_letter(notice):",
        "    return isinstance(notice, CardNotice.CardExpired)",
      ],
    },
    bare: "library/desk/card_desk.py",
  },
  Rust: {
    base: {
      "library/src/notices.rs": ["pub mod fines {", "    pub struct FineUnpaid {", "        pub reader_id: String,", "    }", "}"],
      "library/src/desk.rs": ["pub fn blocks_loan() -> bool {", "    false", "}"],
      "library/src/letter.rs": ["pub fn sends_letter() -> bool {", "    false", "}"],
    },
    change: {
      "library/src/notices.rs": [
        "pub mod fines {",
        "    pub struct FineUnpaid {",
        "        pub reader_id: String,",
        "    }",
        "",
        "    pub fn unpaid(reader_id: String) -> FineUnpaid {",
        "        FineUnpaid { reader_id }",
        "    }",
        "}",
      ],
      "library/src/desk.rs": [
        "use crate::notices::fines::FineUnpaid;",
        "",
        "pub fn blocks_loan(fine: Option<FineUnpaid>) -> bool {",
        "    fine.is_some()",
        "}",
      ],
      "library/src/letter.rs": [
        "use crate::notices::fines;",
        "",
        "pub fn sends_letter(fine: Option<fines::FineUnpaid>) -> bool {",
        "    fine.is_some()",
        "}",
      ],
    },
    bare: null,
  },
};

test.after(removeScratchRepositories);

const walkTheChangeIn = language => {
  const { base, change } = LANGUAGES[language];
  return new WalkedExtract(ChangeReader.createFromRevisions(scratchChange(base, change).repository, "main...change", [], [])).run();
};

const listNestedUsedBareFactsOf = tree => tree.listEveryAbstraction()
  .filter(abstraction => abstraction.facts && abstraction.facts.nestedUsedBare)
  .map(abstraction => `${abstraction.path} · ${abstraction.name} · nestedUsedBare: ${abstraction.facts.nestedUsedBare}`);

const EXPECTED_NESTED_USED_BARE_FACTS = {
  Java: [`${JAVA}/desk/ReturnDesk.java · LoanOverdue · nestedUsedBare: LoanNotice`],
  Kotlin: [`${JAVA}/desk/HoldShelf.kt · HoldExpired · nestedUsedBare: HoldNotice`],
  "C#": ["Library/Desk/RenewalDesk.cs · RenewalRefused · nestedUsedBare: RenewalNotice"],
  TypeScript: ["web/src/desk/pickupDesk.ts · ReservationReady · nestedUsedBare: ReservationNotice"],
  Python: ["library/desk/card_desk.py · CardExpired · nestedUsedBare: CardNotice"],
  Rust: [],
};

for (const language of Object.keys(LANGUAGES)) {
  test(`should flag only the nested ${language} type the change uses by its bare name from another file, and not the qualified use or the use inside the outer type`, () => {
    // given
    const tree = walkTheChangeIn(language);

    // when
    const nestedUsedBareFacts = listNestedUsedBareFactsOf(tree);

    // then
    assert.deepEqual(nestedUsedBareFacts, EXPECTED_NESTED_USED_BARE_FACTS[language]);
  });
}

test("should write the outer type name on the facts line of the class judge's input for a nested Java type used bare", () => {
  // given
  const { base, change } = LANGUAGES.Java;

  // when
  const { text } = planTheReviewOfAChange(base, change).findJudgeCall("judge-simplicity-class", "LoanNotice.LoanOverdue");

  // then
  assert.ok(text.split("\n").includes("Facts: nestedUsedBare: LoanNotice"), text);
});
