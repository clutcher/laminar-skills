# TypeScript

Contents: 1. Types on every function · 2. Names, test names and test folders · 3. Fixed versions of dependencies

These are rules of this skill for TypeScript and JavaScript, narrower than the book. Read this file whenever you write TypeScript or JavaScript. Where a project convention under `.claude/rules/conventions/` says otherwise on a TypeScript matter, follow the project: that override holds for the rules of the skill only, never for the design directions of the main set.

## 1. Types on every function

Use strict type checking, and write the parameter types and the return type of every function. Never use any. Give a record of known keys that the code reads by key a named type, not an untyped map of strings; a record built only to write an object that exists in another spelling takes none (modules, section 7). A signature with no types gives the reader nothing to predict from (methods, section 12).

- Limits: a value whose type truly cannot be known, such as raw outside data before its check at the entry, is unknown, and the entry checks it (correctness, section 8). In plain JavaScript, types written in comments are never asked for, so the design counts no type checker as running. A record of known keys still gets a class as its named type, and the forms of a type for each case stand in correctness, section 2.

## 2. Names, test names and test folders

Write names in camel case, in whole words, as the main set says (naming). Name a file for the type it declares, or for the work its functions do. Never give a file a general name, such as models, schemas, types or utils, that holds unrelated things: a reader reads the file name as the name of a class, so it must predict everything the file holds (naming, section 8). Name a test in the form should, outcome, when, condition (tests, section 9). Put a test file in the mirrored test folder and not beside the file it tests, also where the test runner, such as Jest or Vitest, finds it in both places (tests, section 12). 1 fixed place for every test lets a reader predict where the test of a file is.

- Book (*How to Verify Correctness*, *How to Structure Tests*): "The pattern `should<Outcome>When<Condition>` captures them in a consistent format that becomes predictable across the codebase."

## 3. Fixed versions of dependencies

Pin each dependency to 1 exact version, with no range such as a caret or a tilde. A range lets 2 installs of the same code differ.
