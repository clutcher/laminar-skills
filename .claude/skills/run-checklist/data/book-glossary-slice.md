The glossary of the book, cut down to the term, its 1-line definition and its retired wordings, so a clone with no book can run the word checks.
An entry with no definition line is a term that the checks need and the book glossary has not curated yet.
Built by `.claude/skills/set-up-clone/scripts/build-book-slice.mjs`; never edit it by hand.

### abstraction
**Canonical definition:** An abstraction is a simplified representation of something, with a boundary that exposes what is relevant and hides the rest.
**Retired:** "structural mistakes"

### abstraction level
**Canonical definition:** An abstraction level is the degree of detail at which something is represented, where higher abstraction levels show less detail and more intent.
**Retired:** "well-defined abstraction levels", "better abstraction levels"

### black box
**Canonical definition:** This input-output structure suggests treating the code under test as a black box: provide inputs, observe outputs, and ignore what happens inside.

### Command-Query Separation (CQS)
**Canonical definition:** Every method should be either a command or a query, but not both.

### compression
**Canonical definition:** The third mechanism compresses multiple elements into a single item, which reduces the load on working memory during reading.

### accidental complexity
**Canonical definition:** Accidental complexity comes from our choices and tools rather than from the problem we are solving: tangled code, poor naming, mixed levels, and unnecessary dependencies.

### essential complexity
**Canonical definition:** Essential complexity is inherent to the domain or algorithm, which means better code structure cannot eliminate it regardless of practitioner skill.

### correctness
**Use:** Correctness covers both explicit (written/specified) and implicit (assumed) requirements. Code that satisfies every written requirement but violates implicit expectations -- security, sane performance, consistent state -- is not correct.

### encapsulation
**Canonical definition:** Encapsulation is a process of separating a part from others and hiding its details from them.
**Retired:** "clean boundary", "clear boundary", "clean interface", "clear interfaces", "bounded region"

### encapsulation principle
**Canonical definition:** The principle of encapsulation: every part should hide its details from others, exposing only what they need to interact with it.

### end-to-end test
**Canonical definition:** An end-to-end test is an integration test where all exit boundaries connect to real systems.

### guard clause
**Canonical definition:** A guard clause is an early return at the top of a method that rejects one invalid state and exits before the main logic begins.

### high-quality code
**Canonical definition:** High-quality code is simple, correct, and fast enough. Full form: "High-quality code is simple enough for humans to understand and change, works correctly as intended, and performs adequately for its purpose."

### integration test
**Canonical definition:** An integration test is a test where the code under test spans from application entry boundary to exit boundary, or traverses the full application path from entry boundary when no exit boundary exists.

### laminar code
**Canonical definition:** Code that achieves all three qualities is laminar: simple to understand and change, correct in behavior, and fast enough for its purpose.

### Laminar Software Design (also: Laminar Design)
**Canonical definition:** Laminar Software Design is the activity of creating abstractions and defining the resulting abstraction levels to make software simple, correct, and fast enough.

### laminar structure
**Canonical definition:** Laminar structure is an arrangement of abstractions at ordered abstraction levels, where each abstraction is consistent inside and separated from others by a boundary you can trust.

### laminar software / turbulent software
**Canonical definition:** Laminar software is software that is simple, correct, and fast enough at its own scale and at every scale inside it. Turbulent software is software that is hard to understand or change, incorrect, or too slow for its purpose at its own scale or at any scale inside it.

### long-term memory
**Canonical definition:** That permanent system is what cognitive scientists call long-term memory, where knowledge remains without conscious effort.

### mental model
**Canonical definition:** This internal representation that you construct is what cognitive scientists call a mental model, which is the specific understanding you build while reading particular code.

### modular monolith
**Canonical definition:** A modular monolith is a single deployable application organized into modules with enforced boundaries between them, where each module hides its internal classes behind a public contract that other modules depend on.

### navigation context
**Canonical definition:** This context is the purpose and state you need to remember when you return from the callee to continue reading the caller.

### observable behavior
**Canonical definition:** Code is part of observable behavior when it exposes an operation or state that helps a client achieve a goal.

### Open-Closed Principle (OCP)
**Canonical definition:** A module should be open for extension but closed for modification.

### part
**Canonical definition:** An operation that belongs to what the boundary name describes is a part of the whole, like validateCart and chargePayment in order placing.

### detail (vs. part)
**Canonical definition:** An operation that belongs to one of those parts rather than to the whole is a detail, like the stock-checking loop in the mixed version.

### prediction
**Canonical definition:** When your brain recognizes a pattern, it immediately generates expectations about what that pattern contains and how it behaves.

### approach, technique (word reservation)
**Canonical definition:** Neither word may be used as the label for one of the book's own named terms or sets.

### principle (word reservation)
**Canonical definition:** The bare word "principle" names either one of the two foundational principles (encapsulation, single level of abstraction) or an external principle named and cited to its author (e.g. Stroustrup's zero-overhead, Parnas's information-hiding, Meyer's Command-Query Separation, Minsky's "make illegal states unrepresentable", Dijkstra's "organizing principle", the Open-Closed Principle).

### pure function
**Canonical definition:** A pure function removes this hidden dependency: the same inputs always produce the same outputs without observable side effects.

### recognition
**Canonical definition:** The first mechanism is pattern matching against stored schemas, which happens automatically without conscious decision.

### scale
**Canonical definition:** Scale is the granularity of the unit under design: the size of what an abstraction encapsulates. The ladder of scales runs variable -> method (function) -> class -> module -> system, and is usually quoted from method upward because the bottom rung is rarely a useful place to start.
**Retired:** "architectural scale", "implementation scale"

### schema
**Canonical definition:** A schema is a general knowledge template stored in long-term memory that represents a recurring pattern you have seen before.

### simplicity (simple code)
**Canonical definition:** Code is simple when readers can build a complete mental model fast and reason about changes without exceeding working memory limits.
**Retired:** "reads clearly"

### single level of abstraction (SLAP)
**Canonical definition:** Single level of abstraction is a quality of internals: everything inside an abstraction is a part of what the name describes, and nothing is a detail of one of those parts.
**Retired:** "consistent level"

### single level of abstraction principle
**Canonical definition:** Single level of abstraction principle: every abstraction should maintain a single level of abstraction within its internals.

### software design
**Canonical definition:** Software design is the activity of creating abstractions and defining the resulting abstraction levels.
**Retired:** "managing complexity is the purpose"

### test
**Canonical definition:** A test is code that executes application logic with known inputs and checks that outputs match expected results.

### tests verify correctness (principle)
**Canonical definition:** Tests verify correctness by verifying the behaviors that requirements describe.

### unit test
**Canonical definition:** A unit test is a test where the code under test does not span from application entry boundary to exit boundary.

### waste
**Canonical definition:** Waste is extra data movement that a known alternative avoids while preserving correctness, and that you can identify from the code without measurement.

### working memory
**Canonical definition:** Building a mental model requires a place to build it, which cognitive scientists call working memory.

### levels of accessibility
**Canonical definition:** What leaves the focus of attention is not gone. It stays reachable for a short time and then slips further away, so items pass through levels of accessibility as attention moves elsewhere.
**Retired:** "memory gradient", "activation decay"

### nesting depth
**Canonical definition:** Nesting depth is a count of open constructs: how many of them enclose the line being read inside one code unit. Understanding breaks down as nesting deepens inside one code unit, because every open construct takes a memory slot and does not give it back until it closes, so all of them must be held at once rather than one at a time.
**Retired:** "proactive interference", "confuse retrieval through similarity", "similar contexts interfere with each other during retrieval", "losing track"

### hidden dependencies
**Canonical definition:** Relationships between parts that appear independent from any single location.

### to encapsulate (action)
**Canonical definition:** To separate a part from others and hide its details from them.

### detection question
**Canonical definition:** One of seven questions that find specific cognitive failures in code.

### incomplete mental model
**Canonical definition:** Mental model missing locations because the same decision lives elsewhere.

### prediction failure
**Canonical definition:** When name's predicted behavior contradicts actual behavior.

### working memory overload
**Canonical definition:** Too many visible items fill capacity before reasoning can begin.

### compression failure
**Canonical definition:** When neither compression path engages: no stored schema matches, and the lines share neither repeated shapes nor a purpose the reader can name, so each element stays a separate item.

### unnamed part failure
**Canonical definition:** A detail sits among the parts, and the part that detail belongs to is never named, so compression drops to the slow path instead of the fast one.
**Retired:** "mode switching"

### open construct overload
**Canonical definition:** Constructs nest deep enough that the reader must hold several open at once, because none can be released until its block closes.
**Retired:** "multiple preconditions nest one inside another", "interference limit of two to three", "which conditions", "how many constructs am i holding open to read this line?", "nesting interference"

### module (Parnas)
**Canonical definition:** Unit that hides a design decision behind an interface.

### module (physical)
**Canonical definition:** Folder inside the source root containing files and subfolders.

### Hexagonal Architecture
**Canonical definition:** Application layout with app/in/out and api/spi structure separating domain from infrastructure.

### api/ (folder)
**Canonical definition:** Application Programming Interface; declares what callers can ask for.

### spi/ (folder)
**Canonical definition:** Service Provider Interface; declares what application needs.

### domain layer
**Canonical definition:** Innermost layer holding application's main business logic.

### Single-Level Fields
**Canonical definition:** Group related fields into nested objects to keep one abstraction level per class.

### Single-Level Methods
**Canonical definition:** Class should hold only methods that fit what its name describes; signatures align with class level.

### logic error
**Canonical definition:** A wrong result the code produces even though it is defined correctly; caught only by running the code (detection), not by prevention.
**Retired:** "behavioral error", "behavioral correctness", "structural error"

### application entry boundary
**Canonical definition:** Where external actors invoke the application.
**Retired:** "boundary-based definition"

### looped I/O
**Canonical definition:** Loop issuing one I/O operation per item where batch would handle all.

### repeated retrieval
**Canonical definition:** Code fetches the same data more than once inside a single operation when fetching once would do.

### excess retrieval
**Canonical definition:** Code retrieves more data than needed across an I/O boundary.

### resource recreation
**Canonical definition:** Code creates expensive resource per operation instead of reusing.

### Pike's Rules
**Canonical definition:** Five rules of performance work emphasizing measurement.

### ordered abstraction levels
**Canonical definition:** The arrangement encapsulation produces across a codebase: abstractions stacked from intent at the top to implementation at the bottom, each level hiding the details below it and operating at its own degree of detail behind its own boundary.

### immutability
**Canonical definition:** State that cannot change after creation, so the state at creation is the state forever. It removes a whole category of error for free where state does not need to change, and lets threads share objects with no locking.

### fail fast
**Canonical definition:** Failing fast means the code stops at the first sign of a bad state, rather than running past it.

### design-first
**Canonical definition:** The sequence the book prescribes for producing verified code: design first, then code, then tests.

### test friction patterns
**Canonical definition:** The four signals that a test is hard to write because the production code needs redesign, not because the test needs better technique: mocks returning mocks, assertions on mock return values, `verify()` calls, and loose matchers masking upstream bugs.

### premature optimization
**Canonical definition:** Knuth's 1974 paper itself called for active attention to performance, and the famous line sits inside a longer passage telling developers to skip small efficiencies most of the time but to seize the critical 3 percent.

### entry boundary
**Canonical definition:** An entry boundary is the outer edge of the system where data from outside comes in.

### business (compound discipline)
**Use:** "business logic" is the canonical compound for the code that implements decisions. Ordinary-English and domain-example compounds stay free ("business unit", "business process", "business hours", "business decision"), and bibliography titles are untouchable ("Business Win", "The Business Impact of Code Quality").
**Retired:** "business code"

### business logic
**Canonical definition:** Business logic is the code that implements business decisions, as opposed to transport, persistence, or other infrastructure code.

### business rule
**Canonical definition:** A business rule is one decision the business mandates, which the code implements.

### capability (word discipline)
**Use:** Not a book concept and not a defined term. In test contexts it names nothing the book needs: the grouping and naming key for test files is `behavior`, and the business-side noun a test is matched against is `requirement`.
**Retired:** "grouping by capability", "behavioral grouping by capability"

### architecture (word discipline)
**Use:** Not a book concept. Architecture is design at the module and system scales, so the book has no separate term for it. "architecture"/"architectural" is legal only when it belongs to someone else: inside a cited position, or as a descriptive modifier on an externally named thing.
**Retired:** "architectural design first", "the structural decisions that architecture requires", "discover architecture through tests"

### comment vs documentation (word discipline)
**Canonical definition:** Two senses, kept apart by word. When the book prescribes recording knowledge for the reader of the code, it always means a comment in the code, never a page kept somewhere else.
**Retired:** "let the comment carry only a pointer to where that knowledge lives", "comments complete the discipline"

### unit (word discipline)
**Use:** Not the book's noun for a code structure. The countable noun is abstraction, and when the size matters the word is a rung on the scale ladder (method, class, module, system).

### abstraction problem
**Canonical definition:** An abstraction problem is a naming difficulty with a structural cause: the abstraction groups unrelated behavior, so no honest name can cover it. The fix is extraction (redistribute the behavior across abstractions that each group related behavior), not renaming.
**Retired:** "vocabulary problem", "boundary problem", "grouping problem"

### common pitfalls
**Canonical definition:** The everyday simplicity problems, each local to a single method or class and each resolved by a small fix rather than a larger structure.
**Retired:** "everyday corrections"

### interface (word discipline)
**Use:** Not the book's noun for the visible part of an abstraction.

### mechanism
**Canonical definition:** A process that produces an effect: either a cognitive process in the reader (recognition, prediction, compression) or the causal path from a cause to its outcome.

### naming problem
**Canonical definition:** A naming problem is a naming difficulty where the abstraction groups related behavior correctly but the name is imprecise; the fix is a more precise name. Contrast: abstraction problem.

### workflow
**Canonical definition:** The workflow is design, then writing production code, then verifying through tests. Its parts are phases; the design phase is the first of the three.
**Retired:** "the workflow has three steps", "the complete workflow has three phases"

### substitute (test double)
**Canonical definition:** A substitute is anything standing in place of a real dependency in a test; the far side of an exit boundary is either real or substituted.
**Retired:** "test collector"

### fast path / slow path
**Canonical definition:** The two paths compression takes. The fast path is schema matching: when recognition matches a stored schema, the brain retrieves the whole structure as one item automatically, without effort.
**Retired:** "researchers call this", "deliberate analysis"

### repeated shapes (regularity)
**Canonical definition:** One of the two bases the slow path groups by: repeated shapes, which are parallel arrangements running across several operations.
**Retired:** "related lines sitting together"

### shared purpose
**Canonical definition:** The second basis the slow path groups by: elements that look nothing alike still form one item when the reader can name one job they do together.

### open construct
**Canonical definition:** Anything you have entered and not yet left is an open construct: an `if`, a `for`, a `try`, or a `map` whose body you are still reading. An open construct takes a memory slot and does not give it back until it closes.

### six failures
**Canonical definition:** Incomplete mental model, prediction failure, working memory overload, unnamed part failure, compression failure, open construct overload.
**Retired:** "am i losing track of which conditions i am inside?"

### prevention
**Canonical definition:** Design decisions that make certain errors impossible before code runs.
**Retired:** "whole groups of error", "whole classes of error"

### detection
**Canonical definition:** Running code to observe whether it produces correct results.

### anti-pattern
**Canonical definition:** The book's name for the four recurring shapes of waste: looped I/O, repeated retrieval, excess retrieval, resource recreation.

### threshold (performance)
**Canonical definition:** Context-defined boundary distinguishing adequate from inadequate.

### coverage
**Use:** "coverage" names the metric (percentage of code exercised), never how much of the application path a test runs. For path extent use "span" or the verb "reach".

## Terms of the book with no published definition yet
- Don't Repeat Yourself (DRY)
- wrong abstraction
- self-documenting code
- Whole Value
- Given-When-Then
- leading principle
- in/ (folder)
- out/ (folder)
- context-aware constants
- kind word
- visual separation
- scoped parameters
- traveling companions
- unused surface
- signature consistency
- the performance question
- deliberate sacrifice
- action name / value name
- depth
- single owner
- test friction
- layered architecture
- combinatorial complexity
- command (CQS)
- query (CQS)
- side effect
- Builder
- requirements
- explicit requirements
- transition (state)
- edge case
- branch
- should<Outcome>When<Condition>
- boundary
- intent
- contract

## Retired wordings of entries outside the slice
**Retired:** "system 1", "system 2"
