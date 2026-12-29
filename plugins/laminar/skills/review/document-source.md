# A document as the source of the review

Read this file only where `<skill>/SKILL.md` sends you here: for a folder of documents or an abstractions file, and for 1 document or a text in the request where the user asks for the judges. Every other review of 1 document or of a text runs by `<skill>/by-failure.md`. It takes the place of step 1 of `<skill>/SKILL.md`. The cost check and steps 2 and 3 stand there, and you follow them unchanged.

Skip every step on git, a range or a base.

## Choose the command

1 run takes 1 source. Choose it from the words of the user:

| The user | The option of the extract command |
|---|---|
| names 1 Markdown file, such as a design or a decision record, and asks for the judges | `--by-judges --document "<file>"` |
| names a folder of documents, such as the docs folder of a project | `--documents "<folder>"`, with `--exclude "<path,...>"` where the user leaves some out |
| pastes a text of any form, or asks about a name and what stands behind it, and asks for the judges | `--by-judges --text -`, with `--title "<name>"` where the request holds a name |
| names a JSON file in the form of `abstraction-model.md` | `--abstractions "<file>"` |

The option `--by-judges` is needed for 1 document and for a text, because the command asks the small questions of the review by failure there without it.

Where the text is only code, ask the user for the file or the branch that holds it, and review that by `<skill>/SKILL.md`. Where the document is no Markdown file, say that the review reads only Markdown, and ask for the text.

`<run>` is a new empty folder of your own, outside the git working tree of the document. Where the document lies in no git working tree, `<run>` lies outside the folder of the document.

## A document, a folder or an abstractions file

Run both commands in 1 Bash call, with the option of the table in the first one:

```bash
node "<skill>/scripts/runReview.mjs" extract --by-judges --run "<run>" --document "<file>"
node "<skill>/scripts/runReview.mjs" plan --run "<run>"
```

## A text in the request

The text is what the user pasted, word for word. Pass it on standard input, by a heredoc with a quoted delimiter that is no line of the text, so the shell changes nothing in it.

Take the name from the request where it holds one. In *is Stock Keeper a good name for a part that reserves the stock of an order and mails the customer?* the name is `Stock Keeper`, and the text is what the part does:

```bash
node "<skill>/scripts/runReview.mjs" extract --by-judges --run "<run>" --text - --title "Stock Keeper" <<'REQUEST_TEXT'
A part that reserves the stock of an order and mails the customer.
REQUEST_TEXT
node "<skill>/scripts/runReview.mjs" plan --run "<run>"
```

Where the request holds no name, leave `--title` out, and never make a name up. The script then takes the name from the first heading, from a label at the start such as `Stock Keeper: reserves the stock of an order`, or from a short first line that stands alone. Where it finds none, it prints that the text has no name. The review then judges only the cases and the states that the text allows, and not what a name promises or which part has no name. Tell the user this in 1 line, and go on.

## Before step 2

The extract command prints 1 line for each document with its count of sections, and 1 line for each file that it left out, with the reason. Where the `costPlan` line ends in `no`, go on to step 2 and ask nothing.

Where it ends in `yes`, first show the user the documents with their sections and the `dollars about` of the line, and then ask by `<skill>/cost-check.md`. To keep only some documents or folders, run plan again with `--paths`, and write each path as the extract command printed it. To leave some out, run both commands again in the same run folder with `--exclude`; only here does extract run a second time.

## What the report says

Show `review.md` as step 3 says. Each finding on a section names the section, its document and its line, the failure and the fixed direction. `## Limits` names what the review did not judge and each file that it did not read, up to 10 of them; `review-evidence.md` names them all.

A finding on a name, or on a part that has no name, is a finding like every other one. Never call it optional or a matter of style, and where the user asks for the fixes, fix it with the others.

## What this review does not ask of a document

- Whether several places hold the same decision.
- Whether a described flow sends 1 request for each item of a list.
- Whether a description shows a caller details that belong inside.

The review by failure asks all 3 of 1 document. Where the request is about 1 of them, do what `<skill>/by-failure.md` says in place of this file.
