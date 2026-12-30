# The abstractions file

Every source of the review gives 2 files, `abstractions.json` and `enrichments.json` beside it. Every later step reads only these files and the source files they cite. The abstractions file holds the abstractions, the decisions, what a change did to them and the relations between them. The enrichments file holds what a script or a person prepared for a question, such as the sentences that check a rule, by the section on it below. A person or a tool may write both files by hand, and the review then starts at the command `extract --abstractions <file>`. For code, the command `plan` builds both files from what `extract` read.

The abstractions stand in 2 trees. The design tree names the abstractions of the design that the source describes, such as a service, a table or a field. The document tree holds the title, the headings and the rules that the source states with no abstraction of the design that holds them. In a document, the 2 trees are linked: an abstraction of the design tree that nothing else encloses is an inner abstraction of the heading that it stands under, by the section on a document below.

## The file

- `version`: the number 5. A step stops on another value.
- `sourceRoot`: the folder that every `source` path is relative to. In a file written by hand, a relative `sourceRoot` counts from the folder that the command runs in. The review writes the git root of the document where the document lies in a git working tree, else the folder of the document, and the run folder for text from the request.
- `sources`: 1 entry per source file, with its `path` and its `lineCount`.
- `abstractions`: the abstractions, in the order of the line of their name. A heading comes first where 2 names stand on 1 line. A file written by hand may use another order.
- `decisions`: the business rules and the design rules that the source states, by the section on a decision below, in the order of the line of their first statement. A file written by hand may use another order.
- `changes`: 1 record for each abstraction that a change touches, by the section on a change below.
- `relations`: the relations, each a link between 2 abstractions of the file, or from an abstraction to a decision or back.

A file that you write must hold all 7 keys above, and a list with no entry is empty. The command `plan` leaves the key `changes` out where the run has no change, which is a run on named files or on documents.

The step `abstractions` refuses a file that holds a key the form does not name, and it names the key, because a misspelled key would give no data to any check and say nothing. It also refuses an id that stands on 2 records of `abstractions` and `decisions`, 2 changes of 1 abstraction, a value outside its closed list, an empty part, and a change or a relation that names no abstraction of the file. For the link to an enclosing abstraction, it refuses 2 more forms:

- an `enclosingAbstractionId` that is no abstraction of the file;
- a cycle, where an abstraction encloses itself through its own inner abstractions.

## The abstraction

- `id`: the identity of the abstraction. A script builds it from the tree, a colon, and the names from the root of that tree to the abstraction joined by `/`, such as `design:/order-service/order/discountvalue`. The rule of the id is below. A script compares an id as a whole or by its start, and reads no meaning from its first word.
- `scale`: optional, the rung of the abstraction on the ladder of scales, 1 value of a closed list: `variable`, `method`, `class`, `module` or `system`. An abstraction with no rung leaves it out, such as a heading, a table, a step of a method or a name of a document. A script sets the scale, and an agent never does. A run folder of the code review gives a folder the scale `module`, a class or a file of functions `class`, a method `method` and a named value `variable`. A document gives a type that a block of code or of GraphQL declares the scale `class`, a method of a block of code and a field of GraphQL with arguments `method`, and every other field of GraphQL `variable`. A step of a check that names no scale is asked about every abstraction.
- `name`: the name word for word from the source, with a space for each line break mark in a label of a diagram. It is empty only on the untitled root of text from the request.
- `namePlace`: the place of the name.
- `enclosingAbstractionId`: the id of the enclosing abstraction, the abstraction that holds this one. The document root has none, and an abstraction of the design tree can have none.
- The inner abstractions are the abstractions that name this one in `enclosingAbstractionId`. The file holds no list of them. Their order is the order of `abstractions`, and no script sorts that list.
- `shownName`: the name that a message shows, only where it is not the one that the scripts build. The command `plan` writes it for code.
- `sourceWord`: the word the source uses for the abstraction, such as endpoint, table or room, as a stated text.
- `visiblePart`: the visible part of the abstraction besides its name, which is what the abstraction promises, exposes or is for, such as a signature, a purpose or a description line, as a stated text.
- `internals`: the internals of the abstraction, which is what the abstraction holds or does, such as the lines of a section, a body or a list of steps, as a stated text.
- The marks of meaning say what a script knows of the abstraction. A mark that does not hold is left out, and so is a part with no mark. The scripts that read a source know its form, such as a heading, a table row or a class, and turn it into these marks. A check reads only the marks and never the form. In a file written by hand, `false` says that no script sets this mark, and the step `abstractions` stores no `false`. The step sets `namesTheSubject` and `"availability": "must be opened"` on the abstraction of each heading line of a source. It is the abstraction with no `scale` whose name is the `heading` of its `namePlace` and whose `namePlace` starts on that line. Where 2 or more are so, it is the one that the abstraction of the heading above encloses. On a title line, which has no heading above, it is the one that encloses the abstraction of a heading below it. Where that does not choose exactly 1, the step marks none. The step also marks the untitled root, whose name and `heading` are empty. A mark that a person wrote stays as it is. The step cannot tell the name of a thing that stands alone on a heading line, such as a skill `ship-orders` under `# ship-orders`, from the name of the section. So where the name promises what the thing does, write `"naming": { "namesTheSubject": false }` on it, and the review then asks the name as a promise. The marks stand in 3 parts and 4 fields.
- `naming`: what is known of the name.
  - `namesTheSubject`: `true` where the name says what the text under it is about, and promises nothing of it. The scripts set it on each heading of a document.
  - `isGivenByAStandard`: `true` where a standard gives the name, and not the writer. The scripts set it on the parts of an endpoint that HTTP or OpenAPI names, such as `200`, `default` or `requestBody`. `PF/misleadingName` does not ask about it. The other checks still do, because the writer names what stands inside it.
  - `leftOutOuterTypeName`: the outer type that a use of the name leaves out, a text. The command `plan` writes it for code.
- `body`: what is known of what stands inside the abstraction, where `internals` is its text.
  - `availability`: `must be opened` where a reader must open the abstraction to see what stands behind its name, and `not given` where the source gives no body. The scripts set `must be opened` on each heading of a document, on each type that a code block of a document declares, and on each folder, file, type and method of a run folder of the code review. The text of a row, an item or a field stands beside its name, so it gets no `availability`.
  - `hasTheListOfATemplate`: `true` where a template lists the inner abstractions, and not the writer. The scripts set it on the title of a document or of a text that they read, and on an endpoint, except where the fields of an example body stand directly in it.
  - `stepCount` and `phaseMarkCount`: whole numbers. The command `plan` writes them for code.
- `applicationRole`: the role of the abstraction in an application, with `testRole`, which is `test`, `helper`, `hook` or `other test code`, and `boundaryRank`, which is `system boundary`, `module boundary`, `domain model`, `api implementation`, `in code` or `out code`. A role with no `boundaryRank` says that the rank is not known. The command `plan` writes it for code.
- `mention`: left out where the source sets the name apart as a part of its enclosing abstraction. An abstraction without the field counts as set apart, so the checks ask about every name of a file written by hand and of a run folder of the code review. It holds 1 of 2 values.
  - `in passing`: the source names the abstraction only in passing, and gives the name no form of its own, by the section on a document below.
  - `not as a part`: the source sets the name apart, but not as a part of its enclosing abstraction. This holds for a service that a sentence names under a heading and a table describes in another section, and for a word in code marks inside a sentence or inside a cell that does not name its row. `UP/detailsAmongParts` does not see the abstraction among the inner abstractions, because it is no entry of the list that a reader sees. The checks still ask about the abstraction itself. In a run folder of the code review, a local value, a private method, a constructor, a type declared inside another type and a static or compile-time constant of a type get this value.
- `reviewScope`: what the run does with the abstraction, which is a choice of the run and no property of the thing. `context only`: the source gives the abstraction only to show what stands around the reviewed abstractions. No check asks about it, and the messages about other abstractions still show it. A run folder of the code review sets it on each abstraction that the change does not touch, and on each step of a method. `whole`: the command `plan` writes it for code.
- `isAFileOfFunctions` and `lacksATestRunner`: `true` or left out. The command `plan` writes them for code.
- `furtherStatements`: what the source says of the abstraction besides its visible part of the abstraction and its internals of the abstraction, a list of stated texts.
- `declaredTypes`: the texts that state only the type or the key of a field of a schema, a table of a database or an entity diagram, a list of stated texts. `PF/misleadingName` does not see them.
- `limits`: the limits that the source states, such as a range for a quantity, a list of stated texts. A limit from a cell of a table has a `columnName` in its `cell`, the header of its column. A cell with no letter and no digit, such as `-`, gives no limit.
- `places`: every place that states the abstraction, the place of the name included.

`id`, `name`, `namePlace` and `places` must stand on every abstraction. The other keys stand only where the source gives a value, and a list with no entry is left out.

## The decision

A decision is a business rule or a design rule. It stands in the list `decisions`, also where it stands in no abstraction.

- `id`: the identity of the decision, by the rule of the id below. It stands only on a decision with no title.
- `titleAbstractionId`: the id of the abstraction that the decision belongs to as its own rule, so that the name of that abstraction is the title of the decision, such as a heading over its `Rule:` line. A decision holds either `id` or `titleAbstractionId`, never both. With a title, the id of the title names the decision in each call, result and citation, and the checks take the abstraction and its own decision as 1 thing. An abstraction is the title of 1 decision at most.
- `enclosingAbstractionId`: the abstraction in which the decision stands. It stands only beside `id`, because a decision with a title stands in its title.
- `statements`: 1 or more stated texts, each place under this 1 abstraction that states the rule. The first one speaks for the decision: every message, order and citation reads it. The same sentence under 2 abstractions is 2 decisions.
- `label`: for a decision that a cell of a limit column states, the name of its row and its header, as `Row | Header`. The message of a check shows it before the decision, and the check of the quoted words reads only the text of the decision.
- `reviewScope`: `context only`, with the meaning it has on an abstraction. It stands only beside `id`, because a title has a `reviewScope` of its own.

A decision with an `id` and no title is a plain decision. It has no name of its own, so its first statement stands for its name, also in a narrowing of a project. It can be an end of a relation. It takes no change and holds nothing inside it. A rule that needs more than its sentence, such as a change, a limit, a visible part of the abstraction or a thing inside it, is written as an abstraction whose name is the sentence, and a decision that has it as its title.

No record holds who works out a decision, because a script reads it from the file. It is the 1 stated owner, which a relation `owns` to the decision gives. Else, where the first statement stands in code, the abstraction around the line, which is the title where the decision has one; else nobody, and a question asks. A source is code unless its path ends like a document: `md`, `markdown`, `mdx`, `txt`, `adoc` or `rst`.

## The change

A change says what a change of the source did to 1 abstraction. It stands in the list `changes`, so an abstraction reads the same with and without a change.

- `abstractionId`: the id of the abstraction. 1 abstraction has 1 change at most.
- `kind`: `created`, `modified`, `boundary modified`, `internals modified`, `moved`, `renamed`, `unchanged` or `removed`. A script writes `boundary modified` or `internals modified` only where the source tells which side changed. The review of a change of code reads such a source, and the review of a document does not, so it writes `modified` there.
- `statements`: the lines that state the change, 1 or more stated texts. The first one proves the `kind`. A change with a `kind` and no line is refused, and so is a line with no `kind`. Where the first line that the scripts read does not stand in its lines, the whole change is left out, and `coverage.json` and `found.md` list each of its lines with the reason.
- `isStatedOnlyInPart`: `true` only on a `modified` abstraction whose current internals of the abstraction the source does not list, and only beside `statements`. `false` in a file written by hand says that no script sets it.
- `isReferencedByTheChange`, `kindByItsLines`, `limitedTo`, `addsAHiddenDependency` and `addsAnInteractionAssertion`: the command `plan` writes the first 3 for a change of code. No script of this review writes the last 2 yet. `limitedTo` is a list of `comments`, `created subfolders`, `what the folder exposes` and `placed test files`. The changed lines of a file stand in the enrichment `changedLinesOfTheFiles`, and not in a change. A record with `isReferencedByTheChange`: `true` may hold no `kind` and no `statements`, because changed code uses the abstraction and it did not change itself.

A place holds a `source` path, the nearest `heading` above, and `fromLine` and `toLine`, 1-based and inclusive. Only `source` must stand, in the abstractions file and in an enrichment, except that the `namePlace` of an abstraction in a document also holds `fromLine`; the `namePlace` of a folder or of a whole file of code may leave it out. No `heading` means the same as an empty one, no `toLine` means the 1 line `fromLine`, and no `fromLine` means the whole source. A `toLine` with no `fromLine` and a key that a place does not have are refused. A stated text holds a `text` and its `place`, and in the abstractions file that place holds its lines. A stated text from a table cell also holds `cell`, with `columnName`, the header of its column, where the column has one. A stated text from a table row that names no thing may also hold `textWithTheHeaders` in its `cell`, the whole row with the header of each cell. Any stated text may hold `saysNothingOfTheName`, by the section on a document below. It is a mark of meaning, `true` or `false`, and a text with it is no statement about the name. The same holds for `saysWhenTheStateEnds`, which the words of an arrow that leaves a state get. The `internals` that a method gets from a block of code holds `isABodyOfCode`, `true` or `false`. The check of the quoted words reads only the `text`. Every name and every stated text must stand word for word in its cited lines, ignoring case, white space and markdown marks. For a document, the step `abstractions` drops a stated text that does not stand there and an abstraction whose name does not stand there, and the coverage report lists each with its reason. The same check covers each text with a place in an enrichment. A file written by hand with such a text is refused as a whole.

No question is asked about an abstraction whose change has the kind `removed`, and it never stands among the fields of another abstraction, because a removed abstraction no longer meets a reader.

## The enrichments file

`enrichments.json` holds 1 key, `enrichments`, a list. The command `abstractions --abstractions <file>` reads the `enrichments.json` that stands in the folder of the given file, or of its target where the given file is a symbolic link, and prints which file it read or that none stands there. It writes its own into the run folder, so the 2 files of a run can be given to a new run. A later command stops where the run folder holds no `enrichments.json`. A run folder of the code review gives an empty list.

An enrichment holds its `name`, its `target` and its `items`. The `target` holds `ids`, the ids of the abstractions that the enrichment is about, and an enrichment about the whole run has no `target`. 1 name stands 1 time for 1 target.

An item holds a `role`, which says what it is for the one around it, and only the fields and the further `items` that the table below gives that role. A field is `name`, `kind`, `id`, which is the id of an item, `recordId`, which is the id of an abstraction, `text`, `value` or `place`, a place of the source as above. A list of items with no entry is left out.

An enrichment that is not there was not looked for. An enrichment with an empty list of items says that somebody looked and found nothing.

| Name | Target | Items | What it holds |
|---|---|---|---|
| `textsThatCheckARule` | none | `text` | the sentences that only check a rule, such as a test or an example with numbers |
| `possiblyTheSame` | none | `pair` | the pairs of abstractions whose names may mean 1 thing. The review never joins such a pair |
| `textOnTheHeading` | 1 abstraction, a heading | `text` | the text of its section about the heading itself. It leaves out the rows and the items that name a thing, the text of the blocks, and each sentence that is a statement or a rule of a thing under the heading, where that thing has its own row, item or block or stands in bold or as code in the sentence. A cell of a row that names no thing stands in it with its column name |
| `piecesOfTheInternals` | 1 abstraction | `piece` | what stands directly under the abstraction, split into the pieces that a reader sees, in the order of the source |

A role stands 1 time at most in its place, except `text`, `pair`, `piece` and `cell`, which stand any number of times, and `member`, which stands 2 times in its pair.

| Role | Fields | Further items |
|---|---|---|
| `text` | `text`, `place` | each optional: `column` with `name`, the header of the table column that the text comes from; `textWithTheHeaders` with `text`, the whole row with the header of each cell, for a row that names no thing; `saysNothingOfTheName` with no field, by the section on a document below |
| `pair` | none | 2 items `member`, each with `recordId`, and 1 item `reason` with `value`, the difference of the 2 names, or why 2 abstractions with 1 name are kept apart |
| `piece` | `text`, `place`, and optionally `name` | for a row of a table, 1 item `cell` for each cell that is not empty, with `text` and optionally `name`, the header of its column |

9 more enrichments hold what a judge of the code review reads about a change. The command `plan` writes them for code, except 2: no script writes `loopsThatReachTheEndMethod` yet, and the review by the judges makes `ioRules` from the answers of its I/O screen and writes it into no file of the run. A field in brackets may be left out, and a role with `?` may be missing. Every other role stands 1 time at most, except those with `*`, which stand any number of times.

| Name | Target | Items |
|---|---|---|
| `slice` | 1 class | `section*` (`name`) with `line*?` (`text`, [`place`]) and `joinsAnotherApplication?`. A line with no `place` is a text that a script made |
| `outsideDeclaration` | 1 class | `line*` (`place`, `text`). No item says that somebody looked and found none |
| `testFriction` | 1 class | `friction*` (`kind`, `place`, `text`) |
| `chainGroup` | the methods of the group that have a record | `method*` and `stop*?` (`name`, `place`), each with `start?`, `callersOutside` (`value`), `calledAt*?` (`name`, `place`) and `line*?` (`place`, `text`) |
| `loopsThatReachTheEndMethod` | the changed methods on the path of a loop, and the end method, each id 1 time | `endMethod` (`id`, `name`, `place`); `endCall*` (`id`, `place`, `text`) with `call` (`name`), `calledOn*?` (`name`) and `calledMethod?` (`name`); `reachingCall*` (`name`, `place`, `text`) with `call` (`name`) and `loop*` (`kind`, `place`, `text`), and in a loop `direction` (`value`), `changedMethod` (`name`), `changedCall?` (`place`) with `call` (`name`), and `hop*` (`name`, `place`, `text`) with `call` (`name`) |
| `ioRules` | none | `rule*` (`name`, `value`) with `calledMethod*` (`name`) |
| `changedLinesOfTheFiles` | none | `file*` (`place`) with `changed*?` (`place`), `removedAfter*?` (`place`) and `added?` |
| `coreOperation`, `inOutOperation` | the abstractions of the operation | `operation` (`name`, `place`) with `section*?` (`name`), and `line*?` (`place`, `text`) in it |

The step `abstractions` writes `piecesOfTheInternals` for each abstraction with the mark `namesTheSubject` of the part `naming` that stands on a heading line of a markdown source and has no such enrichment yet, also where the source is an abstractions file written by hand: a paragraph, a list, a block and a section below are 1 piece each. Each row of a table under its header is a piece of its own with its first cell as its name, and so is each line of a block that shows a tree of folders, because a wrong row or a wrong file does not show in the start of the whole. The name of such a line is its path from the root of the tree, such as `orders/index.ts`, because 2 folders can hold files with 1 name. A line with an address, such as `https://shop.example/`, makes no tree of a block. A paragraph that ends with a colon and the list or the block it leads to are 1 piece with the paragraph as its name, and each item of a list is a piece of its own where every item starts with a label in bold. A file may give the enrichment for any abstraction, such as for a class with its members. An abstraction without it, such as a class of a run folder of the code review, takes its inner abstractions that have a text.

The step refuses a file that holds a name with no row in the first table, a role that the tables do not give that place, a field or a role that is missing or that the tables do not name, a role that stands more or fewer times than it may, a target or a `member` that names no abstraction of the file, and a target that the first table does not give the name.

```json
{ "enrichments": [
  { "name": "textsThatCheckARule", "items": [
    { "role": "text", "place": { "source": "orders-architecture.md", "heading": "Order", "fromLine": 44, "toLine": 44 }, "text": "A coupon of 5 percent takes 2 euros off an order of 40 euros" } ] },
  { "name": "possiblyTheSame", "items": [] } ] }
```

## How a document gives the abstractions

This section holds only for a document and for text from the request. Scripts and small questions read them, by `reference.md`, and a script then builds the file by the rules below.

A script makes 1 abstraction of each heading, in the document tree. Each other name that the document describes becomes 1 abstraction of the design tree. Names that differ only in case, spaces, hyphens, underscores, markdown marks, quotes or a leading article are 1 name, and all statements about 1 name go to 1 abstraction, wherever they stand.

A skill and an agent file name in their front matter what they promise. Where the front matter holds a `name` and a `description`, each with a value, the script makes the outermost abstraction of the document from them. Its name is the value of `name` at that line. Its visible part of the abstraction is the value of `description`, or the lines of that value as they stand where the value does not stand word for word in them. It has no scale and no `namesTheSubject`, so its name is asked as a promise. A first heading of level 1 is its title and no abstraction of its own. A title that says something else than the name is a further statement of the outermost abstraction. The text below the title keeps it as its heading, and the text between the front matter and the title has no heading. The text before the first section is the internals of the outermost abstraction, and `textOnTheHeading` gives it each sentence of that text. The path of a decision leaves its name out, as a name that says where a decision stands. In a file written by hand, the step `ask` reads an abstraction so where it is the only outermost abstraction of its document, has no `scale` and no `namesTheSubject`, and the `heading` of its `namePlace` is empty.

These rules decide the cases where a name comes back:

- Where the name is the whole name of exactly 1 heading, the abstraction is that heading, and no second one stands for it. Where no heading has the whole name, a heading is compared without its leading section number, so `Checkout` is the heading `2.1 Checkout`.
- Where the document puts 2 abstractions with 1 name inside 2 different enclosing abstractions, they stay 2.
- A name can be declared in 4 forms: a type of a schema, such as GraphQL; a table of a database, from SQL or from an entity diagram; a type of a database, such as an enum of SQL; and a type of a contract, such as OpenAPI. Where 1 name is declared in 2 of these forms, they stay 2, each with its own fields, and the 2 are a possible pair.
- An endpoint is named by its method and its path, such as `GET /orders/{id}`, and the 2 may stand in 2 places of its cited lines. 2 endpoints are 1 where the method and the path are equal. The names of the path parameters, a host variable such as `{{host}}` and a slash at the end do not count. Where 1 path is the end of the other, the 2 are a possible pair.
- The values of a closed set are inner abstractions of the set, and they stay in its `limits` too. A value, and a part of a contract, joins another place with its name only inside its own owner, or by a sentence that names the owner. Else the 2 stay apart, and the 2 are a possible pair.
- Where 1 name stands in the tables or lists of 2 headings, the 2 stay apart where each of them is a field, or where no relation of the document names the thing. A row is a field where the header of its name column is `Field`, `Column`, `Attribute` or `Property`. Else they are 1 abstraction, such as a service that 2 tables describe.
- A field of a schema is a member of a type of a schema or of a table of a database. Where a list item or a table row with its name stands under another heading than the field, the 2 stay apart, and the 2 are a possible pair.
- A sentence with the name of a field of a schema joins the field only where the sentence names the type of that field. Where 1 sentence about the name does not, all sentences about the name stay apart from the field, and the 2 are a possible pair.
- Where only 1 of the 2 places comes from a diagram or a code block, that place counts, and `found.md` shows the other one as `also said to stand in`.

A name that the document uses and never describes is no abstraction. `found.md` lists it. A person or a thing that only does something in a sentence, such as a customer who gets a message, is only mentioned, because the sentence does not describe the person or the thing itself. A thing that stands only in sentences and is only mentioned gets no statement, unless a sentence says that it is new, changes, is removed or stays. It then stays in the file only as an end of a relation, or as the inner abstraction or the enclosing abstraction of another one. A name that stands only inside the name cell of a table row, and in no other sentence or cell, is no second abstraction beside the row.

A name is set apart where the document gives it a form of its own: a heading, the name of a list item or of a table row, a name in a table cell, a name in a diagram, a schema or a code block, or a name in bold or in code marks. 1 such place is enough, also where sentences name the thing too. A script reads this from the form and never from the words. Every other name stands only in sentences, and its abstraction gets the `mention` `in passing`. It stays in the file, in `found.md` and in the relations, so it still counts as the one that works out a rule or changes data. The checks `PF/misleadingName` and `UP/detailsAmongParts` ask nothing about it, `IM/changeInSeveralPlaces` asks about it only where the source may say which other abstraction keeps it, and it is no inner abstraction that `UP/detailsAmongParts` sees. A name in bold or in code marks that is no heading and names no row, item or box of a block gets the `mention` `not as a part`: the checks ask about it, but `UP/detailsAmongParts` does not see it in the list of another abstraction. A rule never gets either of these marks, because `IM/decisionInSeveralPlaces` asks about a decision wherever it stands.

A sentence that holds the name of an abstraction in bold is a statement of that abstraction, also where the sentence states a rule. The words that a table or a list puts after the name of a row or an item are a statement of that row or item, unless the rule that they state stands in it. A name cell in the form `Name: words about it`, with at least 3 words after the separator, gives the row the words before the separator as its name. Where the words before the separator only number the row, such as `Plan B` or `2`, they are no name: the whole cell is the name, or the cell up to a second separator. The name of a list item keeps its number in the same way. A name cell that holds only 2 or more code spans, joined by commas or `and`, names 1 abstraction for each of them.

A cell of a table that holds only a value, a state, a name or a reference says nothing that the name of its row or its heading could promise, so its text gets the mark `saysNothingOfTheName`. It stays in the file, and its rule stays a decision. A script reads this from the form of the cell and from the other cells of its column, never from the words of the cell or from the name of the column. The mark stands on a cell of 1 line that has 1 of these forms:

- 1 word, such as a state, a yes or a no;
- 2 words that another row repeats in the same column;
- only a link;
- 1 or more pieces, joined by commas or `and`, where each piece is a number with at most 1 more word, 1 word with a digit in it, code in code marks with no space, or the whole name of a heading, a row, an item or a thing of a block.

The words of an arrow that leaves a state of a diagram say when the state ends and not what its name promises, so they get the mark `saysWhenTheStateEnds`. They are no statement about the name, but they still stand in `textsInside`, where a cell with `saysNothingOfTheName` does not.

Every other cell stays a statement, also where a reader sees that it is a state, such as `old lens in, new lamp out`, because its form does not tell it from a sentence.

A sentence that ends with a question mark states nothing, so no question of the second or the third text stage reads it. It stays part of the internals of the abstraction of its heading, and `found.md` lists it. A sentence that only ends with a quoted question is a statement, and a sentence that is a quoted question as a whole is a question. The words after an item name that is a question are read as all other words are.

The enclosing abstraction of an abstraction of the design tree is the first of these that the document gives:

1. the one that a diagram, a schema or a code block puts around it, such as the table of a column;
2. the one that a table, a nested list item or a sentence with a word such as holds puts around it;
3. its owner, where the document states exactly 1;
4. the nearest heading at or above the first table row, list item or sentence that describes it;
5. none, such as for a box that only a diagram names.

A table row or a list item stays under the heading of its table or list, whatever a sentence says of who holds or owns it. So for a row or an item, point 2 counts only a table and a nested list item, and point 3 does not count. `found.md` shows the abstraction that a sentence says holds it as `also said to stand in`.

A named item under an item with no name stays under the heading too. Where the heading has other entries, such an item gets the `mention` `not as a part`, because the document groups it with its neighbors and not with those entries.

The names of a list are labels where a list under another heading holds the same set of 2 or more names, such as `Purpose` and `Timeout` under each service. Then each item is read as a sentence under its heading and gives no abstraction. The names stay names where the document names each of them outside these lists too, such as the services that 2 sections list.

Where these links would form a cycle, the script drops the weaker link, and `found.md` says so.

A sentence that states a rule becomes a decision, and the whole sentence stands for its name. Where the rule has a change, a limit, a visible part of the abstraction or a thing inside it, the script writes it as an abstraction with the sentence as its name, and a decision that has it as its title. The form of the document alone says where the rule stands. Where a sentence or a limit cell stands after the name of a row or an item, the rule stands under that row or item, and this does not say that the row or item works it out. Else, and where the row or the item names 2 or more abstractions, the rule stands in the document tree under the heading of its section, also where the sentence names the abstraction that works out the rule. So no script and no agent invents an owner, and `whoDecidesIt` of `IM/decisionInSeveralPlaces` reads who works out the rule from the words of the sentence.

A line that starts with `Rule:` is read by a script. The first such paragraph or first-level list item under a heading, before its first subheading, gives a decision with that heading as its title, and no decision of its own stands for that rule. Where it has nested items, it is only a part of the rule, so the text questions read it instead. They read every other `Rule:` line too.

## The relation

- `kind`: 1 value of a closed list: `calls`, `returns`, `reads`, `writes`, `depends` or `owns`. `returns` is an answer that a sequence diagram shows as sent back. An answer is no call and no work of its sender, so only the texts inside its 2 ends show it. `depends` says that one needs the other and not how. `owns` says that the text names one as the only one that changes the other, or that the other is a job or a service that belongs to it.
- `fromId` and `toId`: the ids of the 2 abstractions that it links. `fromId` is the one that acts, and for `owns` it is the owner. Each is the id of an abstraction or of a plain decision; a decision with a title is named by the id of its title.
- `statement`: the span that states it, as a stated text.
- `surroundingBlocks`: optional, the branches and the loops that stand around the link in a diagram or in code, from the outermost one in, each with its `word`, such as `loop` or `else`, and its `text` where the source gives one.

A link between 2 abstractions, such as a service that writes the data of a field, is always a relation of this list and never a field of either abstraction. In a document, a write on a field of stored data, such as a column of a table, also gives a `writes` relation to its table, because who changes a column changes the table. This holds where a schema, a diagram, a table or a list states the field, and not where only a sentence does. A write by the stated owner of the field gives no such relation, because the owner of a field changes its own data. 2 relations with the same kind, the same ends and the same text are 1.

## An example

A field of an order whose name predicts a percentage while its line states 2 forms, the checkout service that the document says writes it, and a rule that stands in no abstraction:

```json
{ "version": 5, "sourceRoot": ".", "sources": [ { "path": "orders-architecture.md", "lineCount": 240 } ],
  "abstractions": [
    { "id": "design:/order-service", "name": "Order service", "namePlace": { "source": "orders-architecture.md", "heading": "Order service", "fromLine": 30, "toLine": 30 },
      "places": [ { "source": "orders-architecture.md", "heading": "Order service", "fromLine": 30, "toLine": 30 } ] },
    { "id": "design:/order-service/order", "name": "Order", "namePlace": { "source": "orders-architecture.md", "heading": "Order", "fromLine": 36, "toLine": 36 },
      "enclosingAbstractionId": "design:/order-service",
      "places": [ { "source": "orders-architecture.md", "heading": "Order", "fromLine": 36, "toLine": 36 } ] },
    { "id": "design:/checkout-service", "name": "Checkout service", "namePlace": { "source": "orders-architecture.md", "heading": "Checkout service", "fromLine": 74, "toLine": 74 },
      "places": [ { "source": "orders-architecture.md", "heading": "Checkout service", "fromLine": 74, "toLine": 74 } ] },
    { "id": "design:/order-service/order/discountvalue", "name": "discountValue",
      "namePlace": { "source": "orders-architecture.md", "heading": "Order", "fromLine": 41, "toLine": 41 },
      "enclosingAbstractionId": "design:/order-service/order",
      "sourceWord": { "text": "field", "place": { "source": "orders-architecture.md", "heading": "Order", "fromLine": 38, "toLine": 38 } },
      "visiblePart": { "text": "the percentage off the order total, or a fixed amount in cents when the coupon type is FIXED", "place": { "source": "orders-architecture.md", "heading": "Order", "fromLine": 41, "toLine": 41 } },
      "places": [ { "source": "orders-architecture.md", "heading": "Order", "fromLine": 41, "toLine": 41 } ] } ],
  "decisions": [
    { "id": "document:/an-order-takes-at-most-1-coupon",
      "statements": [ { "text": "An order takes at most 1 coupon", "place": { "source": "orders-architecture.md", "heading": "Checkout service", "fromLine": 79, "toLine": 79 } } ] } ],
  "changes": [],
  "relations": [
    { "kind": "writes", "fromId": "design:/checkout-service", "toId": "design:/order-service/order/discountvalue",
      "statement": { "text": "The checkout service sets discountValue when a coupon is applied", "place": { "source": "orders-architecture.md", "heading": "Checkout service", "fromLine": 77, "toLine": 77 } } } ] }
```

The file also holds the abstractions around the field and the writer, because every `enclosingAbstractionId` must be an abstraction of the file, and every end of a relation an abstraction or a plain decision of it.

## The abstraction id

The script builds each segment of an id from the name in this order. It strips the markdown marks except the underscore, and keeps the text of a link. Then it removes a leading number of a list or a heading and lowercases the name. Such a number ends with a dot or a bracket, as in `3. Orders` and `3) Orders`, or it has 2 or more parts and no small letter follows it, as in `3.2 Orders`. Every other number belongs to the name, so `30 days` gives `30-days` and `2.5 hours` gives `2-5-hours`. It keeps the letters and digits of any language, and it turns each other run of characters into 1 `-`, so `gift_card_balances` gives `gift-card-balances`. Last, it trims `-` at both ends and cuts the segment at 80 characters at a `-`. A name that leaves nothing takes the segment `generic-abstraction`. Where 2 inner abstractions of 1 enclosing abstraction have 1 name, the second takes the suffix `~2`, the third `~3`, in the order of the source, and the inner abstractions of that abstraction keep its segment. So `3.2 Orders table` gives `orders-table`.

The document root is `document:/`, and the design tree has no root abstraction. A heading that encloses an abstraction of the design tree adds no segment to its id: a table `orders` under the heading `Data` has the id `design:/orders`. All abstractions of the design tree with no enclosing abstraction in that tree count together for the suffix of a namesake, whatever their headings. The id stays the same when 1 document is read twice. It also stays the same after an edit that renames neither the abstraction nor an enclosing abstraction, moves nothing to another enclosing abstraction and adds no namesake before it.

## The fields that a question sees

In this section, an abstraction is also a plain decision, and the `decision` of an abstraction is the first statement of the decision that it is or whose title it is.

An agent never reads the abstractions file. Each step of a check names in its key `sees` the fields that its question needs, and a script prints only these into the message, which holds nothing else but the earlier answers that the step sees. A field with no value is left out of the message.

| Field | What it holds |
|---|---|
| `sourceWord` | the source word of the abstraction |
| `namesTheSubject` | `yes` where the abstraction has the mark `namesTheSubject` of `naming`; no value for every other abstraction. The message shows it as `Is a heading` |
| `mustBeOpened` | true where the `availability` of the `body` of the abstraction is `must be opened`, else false. No question sees it: the condition of a step reads it |
| `name` | its name |
| `enclosing.name` | the name of its enclosing abstraction, where that is not removed |
| `statements` | the lines of its visible part of the abstraction, of its internals of the abstraction and of its further statements, the `decision` of each inner abstraction that has its decision as its name, and then its `limits`, 1 per numbered line. No text of `declaredTypes` is shown. A limit that such a decision repeats is shown 1 time, and a text with `saysNothingOfTheName` or `saysWhenTheStateEnds` is not shown. For an abstraction with the enrichment `textOnTheHeading`, a text or a decision from the section of another heading is left out, and the texts of that enrichment stand in place of the internals of the abstraction. A text with a `columnName` is shown as `Column: text`. The name of an inner abstraction is no statement. For an abstraction that is stated only in part, only the lines of the first statement of its change. A line that holds a number of a list, such as `1:`, stands in quotes in the message |
| `innerAbstractions` | each inner abstraction that is not removed, that has no `mention`, and whose name is not its `decision`, 1 per numbered line, with its name, its source word and its visible part of the abstraction |
| `innerAbstractions.name` | the same numbered lines, with only the names |
| `sourceName` | the name of the outermost abstraction around it, such as the title of a document |
| `namesBeside` | the names that stand beside each other: each abstraction under the same enclosing abstraction, itself included, that is not removed, has a name and has 1 or more entries of the field `innerParts`, 1 per numbered line |
| `innerParts` | each piece of its enrichment `piecesOfTheInternals`, or where it has no such enrichment each inner abstraction with 1 or more `statements`, 1 per numbered line, with its name and its first 28 words. A row of a table shows each cell with its header, such as `Not shown here: stock`, because a header can turn the meaning of a cell, and neither the first cell nor the headers count as words |
| `innerPart` | 1 of these entries alone, with its name and its first 110 words, a row of a table as above, only in a step about `each inner part` |
| `decision` | its `decision` |
| `sentenceAfterTheDecision` | the next sentence of the paragraph of its `decision` in a document, where that sentence is no `decision` itself. The message shows it as `Sentence after Decision` |
| `headingPath` | the headings above the line of its `decision`, from the outermost one down, without the title of the document; where no heading of the file has the name in the place, that name alone |
| `path` | the names of its enclosing abstractions that are no headings and no skill, from the root down, and its own name, where the name does not repeat the `decision` |
| `otherDecisions` | each other abstraction of both trees with a `decision` that is not removed, 1 per numbered line, with its `path` and its `decision`; its `headingPath` stands on a line of its own before the first decision under it |
| `writers` | each distinct abstraction that holds a `writes` relation to this one, 1 per numbered line, where a writer that encloses another writer at any depth has no line of its own, and its texts and places go to the innermost writer inside it where there is exactly 1, with its name, as `statedAs` every distinct stated `text` of these relations in the order of the source, and as `asks` the name of the target and the stated `text` of each `calls` or `depends` relation of this writer to this abstraction itself, to another writer, to each abstraction that encloses this one at any depth, to an abstraction that writes this one, or to an owner of this one, without a `depends` relation to an abstraction that this writer writes or that encloses what it writes; a writer with no such relation has no `asks` |
| `writersUnderTheirHeadings` | the same writers and numbers, each `statedAs` text after the headings above it, and as `saidOfIt` what the source says of the writer besides these writes: its statements, its declared types, its limits, the statements of its change and the texts that name it. The message shows it as `Writers` |
| `textsOnTheData` | only for a name in passing with 2 or more writers and no owner: each text that names it, 1 per numbered line. The message shows it as `Texts` |
| `possibleKeepers` | for the same names: each abstraction that is set apart, writes the data nowhere and stands in 1 of these texts, and each name in code marks there that no abstraction has, 1 per numbered line. The message shows it as `Abstractions` |
| `owners` | each abstraction that holds an `owns` relation to this one, 1 per numbered line, with its name and the stated `text` as `statedAs`; an owner that encloses another owner has no line |
| `checkingTexts` | each text of the enrichment `textsThatCheckARule`, 1 per numbered line, a table cell with the name of its row and the header of its column; its heading path stands on a line of its own before the first text under it |
| `textsInside` | each text that stands inside it, in the order of the source, 1 per numbered line: the text of its section or its body, the messages of a diagram that it sends or gets, the answers included. For a method that a block of code gives a body, that body stands for its `internals`, and a body that holds only an ellipsis gives no text |
| `users` | each abstraction that calls it or needs it, 1 per numbered line, with the text that states it |
| `calls` | each `calls` relation that it starts, 1 per numbered line, with the called abstraction, the words, what stands `inside` as `surroundingBlocks` gives it, what the source says of the called abstraction, and of each parameter of the request that the words of the call name. An inner abstraction is a parameter where a limit or a declared type of it says that it stands in the path, the query, a header or a cookie, or where the words of the call write it as one, such as `?codes=` or `{code}`. A field of the response is none, because its limits and declared types say nothing on what 1 request takes |
| `textsOnTheSides` | what the source says of this abstraction and of each one that the shown `calls` name, 1 per numbered line: each text at a place of the abstraction that is its own or holds its name, without a text that `calls` already shows. The message shows it as `Texts on Name and Calls`, and leaves it out where there is none |
| `decider` | the name of the one that works out its `decision`, by the section on a decision, or the name that an earlier answer gives. The message shows it as `Who` |
| `pathOfTheDecider` | the `path` of the abstraction that its `decider` field names, only where the source gives the decider and 1 path fits the name. The message shows it as `Path of Who` |
| `textsOfTheDecider` | what the source says of the decider, without the decision, 1 per numbered line |
| `chosenNumbers` | the numbers of the lines that the question is about, as earlier answers chose them |
| `answers.<step>.<field>` | 1 field of the answer of an earlier step of the same check |

The `kind` of a change and the enrichment `possiblyTheSame` stand in the files, and no question of a check sees them in this release. The relation `reads` tells the scripts only which abstraction does work, so no question sees it. A question sees the relation `returns` only in `textsInside`. The cell of a table column that holds a limit always gives a `decision` too. The function `decide` of `IM/decisionInSeveralPlaces` and of `IM/changeInSeveralPlaces` reads the names of the pairs of `possiblyTheSame`. A question sees the relations `calls` and `depends` only as the `asks` of a writer, in `calls` and in `users`.

A step with `shownStatements` prints only some of the `statements`, each with the number that it has among all of them. A number in an answer is the number of a printed line, and the script turns it back into an abstraction id and a place.

Each check gives in its key `needs` the least count of the fields that an abstraction must have, such as 1 `name` and 2 `innerAbstractions`. A check with `wholeOnly` also leaves out each abstraction that is stated only in part, and a check with `leavesOutAPassingMention` each abstraction with the `mention` `in passing`. A check with `leavesOutAListOfATemplate` leaves out each abstraction with `hasTheListOfATemplate`, and a check with `leavesOutANameOfAStandard` each abstraction with `isGivenByAStandard`. A check with `leavesOutAnId` leaves out each abstraction whose name is only an id by its form, such as `R-12`. A check with `outermostNamesOnly` keeps only each abstraction that stands directly under the source. The source is the root of the document, which is an abstraction with nothing around it that has `namesTheSubject`. In a file with no such root, the source is each abstraction with nothing around it. A file written by hand has this mark only where a person writes it, so a check that leaves out a list of a template asks about its root. The plan asks a check about an abstraction only where these hold, the abstraction is not removed and no narrowing of the project leaves it out. So an abstraction that gives a check no data never reaches it, and `plan.json` lists the pair in `unsent` with its reason.
