# The inputs of the answer check

Contents: 1. What it checks · 2. When it runs · 3. What it gets · 4. The agent · 5. What the designer does with the verdicts · 6. What it does not see

## 1. What it checks

The answer check is 1 agent that did not write the design. It judges 2 kinds of item, and the prepare command finds them, so the designer chooses none:

- An answer closes a question that a script, a judge or the model raised, and no other reader tests it. The answers are each object of `decisions.scriptCases` and each question whose `answer` holds `by` set to `default`. They are also each object of `decisions.findings` with no `decidedBy` and the reason class `shown by the code`, `project convention`, `exempt by the book` or `fix apart`, and each such object with `outside the change` on an item of the input run folder, which no script proves.
- A statement of the design can also turn a check off with no line in `scriptCases`, so it is an answer too. These are each `override` of `conventions.overrides`, `conventions.testNameForms`, `conventions.zoneOrder`, each `depth` with `takenBy` set to `forecast` or `user` that names an interface, each `notFixed` of `existingDefects` and each `keptBy` of `stops`. They are also each question left `open`, each object of `renamedKeys` with its `reason`, each object of `tests.removed`, and each `secondCall` of an exit.
- A behavior is old code beside the planned code that takes its place. It is a changed body with the queries and constants it uses, a changed value, a method, a value or a file that leaves with no compared replacement, or an unchanged caller of a method whose return type changes. A function assigned to a name is read as a method. Where the old or the new code is not known, such as a changed method with no `body` or a modified file with no class in the model, the item says so and is judged too.

## 2. When it runs

It runs last, because each earlier step can still change the code it compares. The finish command refuses `ready` at its stop `answer check` until each item holds a verdict in its favor or the decision of a person. It asks for the answer check only after the design check, the render and the migration script pass and every shape run is judged. So the first call of the finish command that prints `answer-not-checked` says that the time has come.

Each item has an id made from its own text. A verdict stays with the item in this plan and in later plans, until the answer, the planned code of the answer, the old code or the new code changes. The verdict on an answer also ends when the words it quotes no longer stand in the file it names, also in `design-model.json` or `design.md`, because its proof is then gone; the line `answer-not-checked` names each such item. So a true answer stays closed, and a next answer check gets only the items that are new, changed or repaired.

An item judged wrong is repaired where the planned code it was judged on changed since: the method itself or the one named in its place, its private parts, the methods it calls with their implementations, and the constants that these use. The next answer check then judges it again, also where its own text stays the same, such as a body whose loss stood in a query it calls. A change of layout or of a comment repairs nothing, and an item whose planned code did not change stays open, so asking again never clears it.

1 plan takes at most 3 answer checks, and 1 more for each item of the plan on which a person ordered a change of the model. After the last one, the prepare command starts no other, and each open item is a question that a person decides (section 5). The plan then ends `question`, never `ready` and never in a loop.

## 3. What it gets

Run the prepare command, which writes the whole input, so you add no word of your own to it: `node scripts/prepareAnswerCheck.mjs --model "<results>/design-model.json" --results "<results>" --repo "<repository>"`, with `--review "<run folder>/review.md"` where the input is a run folder, and `--request "<file>"` where the input is or holds a described change. The file of `--request` holds the words of the input as they stand; where the input is no file, write them into `<results>/request.md`, word for word. The command needs at least 1 of the 2, because only a finding or the request says which behavior the change may drop.

It writes `<results>/answer-checks/<n>/input.md`, with the question, the answer, the code files and the rule files of each answer, and, beside an answer to a lost text of a body, the lines of the tests that the model keeps and that expect that text, so an answer that the case cannot be reached is judged against them, and the old and the new code of each behavior, and `items.json`, the list that the finish command compares with the return. It prints the 2 paths `input` and `return`. Where it prints `"run":null`, no item is open.

## 4. The agent

The fixed rules stand in the agent file, `agents/design/design-answer-check.md` of the plugin, which is `../../agents/design/design-answer-check.md` from the folder of this skill: how it tests an answer, what counts as a lost behavior and the form of each verdict. In Claude Code, start it as the agent type `laminar:design-answer-check` (the Agent tool, with `subagent_type`), whose file pins its model, its effort and its tools. Its message is 1 line, `Input: <the path of input.md>`. Give it no summary of the design and no reason for an answer, because the check is worth only what it finds alone.

The agent writes its verdicts into `return.json` beside the input. Never write, complete or repair that file yourself. In a host with no agent of the plugin, start 1 subagent with the body of the agent file, below its frontmatter, as the start of its prompt, then that line. Never follow the body yourself, because you wrote the answers. Where you run in a subagent that cannot start another agent, give the path of the input to the session that called you, end there with no plan line, and run the finish command once `return.json` stands. Where no session can start an agent, the plan does not end `ready`.

## 5. What the designer does with the verdicts

Run the finish command again after the agent returns. It reads the return, counts only a verdict whose quoted words stand in the file that it names, and prints 1 line per open item:

- `answer-shown-false`: the answer is wrong, and the line holds the place, the words and the reason. The case is open again. Read the place first. Then change the model so that the question falls away, or, where another reason closes it, write that reason in place of the old one. A changed answer is a new item, and the next answer check judges it.
- `behavior-lost`: the planned code drops what the old code did, and the line holds the old lines, the new lines and an example. Write the old behavior back into the model, also where the loss stands in a method that this one calls. The next answer check then judges the item again, so ask no person about an item that you repaired while the plan has an answer check left.
- `order-not-in-the-model`: a person ordered a change on this item, and the model still holds the same code, also where the answer has new words. Change the model as the chosen option says.
- `answer-not-checked`: an item has no verdict that counts. Run the next answer check.

Where a change of the model touches the tree, the shape check of step 5 of the procedure comes first again, and then the answer check.

Where you hold a proof wrong, never write the answer again in other words, and never argue with the agent. Write the item as a question of the model: `id` is the id of the item, `fact` holds the proof and what speaks against it, the options are the 2 readings with their code, and `autonomous` is `stop`. Name the option that accepts the design as it stands `keep the model`, word for word; every other option is an order to change the model. Do the same with each open item after the last answer check. An answer by `user` or `delegate` with the option `keep the model` closes the item for good. With another option, the item stays open until the model changes, and 1 more answer check then judges the changed code. An answer by `default` closes nothing, because it is your own answer again.

Report the number of answer checks, the items they found wrong and what you changed for each one.

## 6. What it does not see

The prepare command reads old bodies in Java, Kotlin, TypeScript, JavaScript, C#, Scala and Groovy. In Python, Ruby, Go, PHP, Swift, Rust, Dart, Vue and Svelte, the item names the old file, and the agent reads the old body there; an unchanged caller is not listed. A file in any other language is not compared. A method with no body on either side, such as one of an interface, is no item. A changed file that holds no code, such as a configuration file, is not compared. Some words of the design get no verdict here. A `closedBy` is judged by the next shape run or by the review of the written code, and `outside the change` on an item of a shape run is proved by the design check. The marks of a class, such as `represents`, `zone` and `unchanged`, are tested by the design check. Old code named by `replacedBy` or `takesCodeFrom` is compared as a behavior of the method that takes its place. So a removed method is an item of its own only where no changed method is named for it. `question to the author` goes to a person. No script can tell whether an answer by `user` or a `decidedBy` outside the decided list came from a person, so never write one that no person gave. A verdict on a body stays where only a body that it calls changes, because that other body is an item of its own.
