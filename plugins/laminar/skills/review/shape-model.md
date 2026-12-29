# The shape model

Contents: 1. What it is · 2. The form · 3. The kinds · 4. What the scripts do with it · 5. How to write one from any input

## 1. What it is

The shape model is the small JSON form of a planned shape: its folders, the inner abstractions of each folder, and its classes with their fields and method signatures. The shape check reads only this form. The plan command reads it with `--shape <file>`, checks it, and writes the code under review that the judges read in a review of code, so every judge gets the sections it already knows.

## 2. The form

```json
{
  "version": 1,
  "folders": [
    { "path": "src/lending", "kind": "created",
      "innerAbstractions": [
        { "name": "Loan.kt", "kind": "created" },
        { "name": "LoanPolicy.kt", "kind": "moved", "oldPath": "src/catalog/LoanPolicy.kt" },
        { "name": "LoanDesk.kt", "kind": "modified" },
        { "name": "Member.kt", "kind": "unchanged" }
      ] }
  ],
  "classes": [
    { "file": "src/lending/Loan.kt", "kindWord": "class", "name": "Loan",
      "extends": [], "implements": [],
      "fields": [ { "name": "copy", "type": "CopyId" }, { "name": "due", "type": "Date" } ],
      "methods": [
        { "visibility": "public", "name": "extend", "parameters": [ { "name": "days", "type": "Days" } ], "returns": "Loan",
          "uses": ["due"] }
      ] }
  ]
}
```

- `version`: always `1`. The plan command stops on another value.
- `folders`: each folder has `path`, relative to the repository root, `kind`, and `innerAbstractions`. A folder is an abstraction, so each file or folder that it holds is an inner abstraction of it. Each inner abstraction has `name`, which is 1 file or folder name with no `/`, `kind`, and `oldPath` where its kind is `moved`. List only the inner abstractions that the shape adds, moves, changes or removes; the plan command reads the other inner abstractions of the folder from the repository. A folder that holds the key `children`, which a model of an earlier release wrote, stops the plan command with a message that names the key; rename the key to `innerAbstractions`.
- `classes`: each class has `file`, the path of its file, an optional `kindWord`, the word the language uses, such as class, record, interface, enum or data class, which is `class` where it is left out, `name`, the optional lists `extends` and `implements`, `fields` with `name`, an optional `type`, an optional `value` and an optional `oldName`, and `methods`. A file of functions with no class, a shell script included, is 1 class with the `kindWord` `file`: the class judge reads the file name as the class name and its functions as its public methods. A nested type, such as a record declared inside a class, is 1 class of the same `file` as its outer class, with the `name` `Outer.Inner`.
- `value` on a field holds the text that a constant is set to, such as the text of a query, as the input gives it. `oldName` on a field holds its name in the repository where the shape renames it.
- Each method has `name`, `parameters` with `name` and an optional `type`, an optional `returns`, an optional `visibility`, which is `public` where it is left out, an optional `uses`, the fields and private methods it uses, an optional `body`, and an optional `unchanged`. `unchanged` is `true` or `false`, and it is `true` on a method of a `modified` file that the change leaves as it is.
- `body` holds the text of the method as the input gives it, also where the text is partial. Where its first line holds the name of the method followed by `(`, the body stands in place of the signature; else the signature comes first and the body below it.
- A method that coordinates 2 or more parts may carry its `body` as the calls in order. The class judge reads the body inside the lines of the class, so it reads the name against what the method will do, and the body also opens the method judge for that method.
- The model needs 1 or more folders or classes. Every other key is ignored, so a role or a note may stand on a folder, an inner abstraction of a folder or a class for the plan, and no judge reads it.

## 3. The kinds

| Kind | For an inner abstraction of a folder | For a folder |
|---|---|---|
| `created` | a new file or folder | a new folder |
| `moved` | a file that moves here from `oldPath`; a new name at the new place counts as a rename | read as `created` at its new path; give its files as `moved` inner abstractions |
| `modified` | a file that stays and changes | a folder that stays; its kind of change comes from its inner abstractions |
| `removed` | a file the shape removes; it leaves the folder | a folder the shape removes; it is not judged |
| `unchanged` | a file that stays as it is, listed only for the reader of the plan | a folder listed only for the reader |

A class takes the kind of its file. A class in a file that no folder lists is `modified` where the file is in the repository, and `created` where it is not.

## 4. What the scripts do with it

- A folder becomes a module, with the count of its inner abstractions, its file list and the other inner abstractions of its enclosing abstraction, read from the repository and the shape together. Where the language has a module form, the module also shows its module root, the tree of its inner abstractions with the head that each of them exposes, and its place in the module shape, as in a review of code. The head of a file that the shape renders comes from the shape model: its kind word, its name and its supertypes, and for a record or a data class its fields, without a field named in upper snake case, because such a field is a constant. A folder that the model lists is judged at its own scale, also where only the internals of the abstraction of its files change. The folder that a created folder joins, the folder that held a removed folder, and a folder that a file left, become modules too, as in a review of code. The `oldPath` of a moved inner abstraction is enough to name the folder that the file left, and the model does not need to list the old file as `removed`.
- A class of a created, moved or modified file becomes a class with its signature lines, numbered as a plain text of the shape model: the class head, 1 line per field, and 1 line per method, `<name>(<parameter>: <type>, ...): <returns>`. A class of an unchanged file stays out.
- A class of a moved file whose only change is its path gets no class judge call, as in a review of code: there a move that changes only the package or the path line is trivial, and the class judge reads the name of a class against its members, which a move does not change. Where a moved class also changes its members, give its file as a `created` inner abstraction at the new path and the old file as a `removed` inner abstraction of its folder, so the class judge reads it as a created class.
- A class of a moved file with a new file name is renamed, and it gets only the Prediction Failure check of the class judge, as a renamed class in a review of code.
- A renamed test file gets no class judge call, as in a review of code. Its folder gets the finding that the script writes for a test file whose new name starts with no file it can test, and a folder that follows a known test layout gets no module judge call.
- A method becomes a method of its own only where it holds a `body`.
- The plan command settles by script the name of a method with no `body`, as it settles the name of a method with a body, except on a method marked `unchanged`, because the change does not write that name.
- A class and a method also show the existing types that their lines name: for each type that the shape does not declare in a created, moved or modified file, the plan command looks for a file of the same name in the same language family of the repository, and shows the head of the type, its fields and the heads of its methods that are not private, each line with its path.
- A class and a method also show, after the existing types, each type that their lines name, other than their own type, and that the shape declares in a created, moved or modified file: the plan command reads the head of the type, its fields and the heads of its methods that are not private from the shape model, at most 12 lines a type, and the 2 lists share 1 cap of 6 types, where the types take the cap in the order of their first use in the lines. A nested type of the shape, such as `Outer.Inner`, is also found by the name after the last dot, as its users name it, unless the shape declares a type of that full name.
- The judges come from what the model holds, and from nothing else. Folders allow the module judge and the module judge of the inner abstractions, classes allow the class judge, the class judge of the inner abstractions, the variable judge, the performance judge and the prevention judge, and a body allows the method judge, the variable judge, the decision judge and the performance judge. `--judges` and `--scales` can narrow this list and never widen it; a judge outside the list stops the plan command.
- The variable judge reads the fields of each class of a created or modified file, with 1 call for all the fields of 1 class, and each variable that a `body` declares, with 1 call for each variable. As in a review of code, a field whose name only restates its type, such as `loanPolicy: LoanPolicy`, gets no call, and a class of a test file or of a moved file gets no variable judge call. The call on the fields of a class also shows the head line of the class and the head of each type that the class extends or implements. It also shows the value of each constant among them. A constant is a field in upper snake case of a class that is no enum. Its value comes from the `value` of the shape model, else from the file of the repository that declares it under its name or its `oldName`. A constant with no value in either place gets no variable judge call, because a finding on its name would rest on code that nobody has seen. A constant that the file names, but whose value the plan command could not read, such as one that a static block sets, gets no call either. The plan command names each such constant on a `plan:` line. The scope line of the report names the first kind after `constants with no value left out` and the second after `constants whose value was not read left out`. The cost plan line of a shape run names, after `variable judge:`, the judge calls and the dollars that the variable judge adds.
- A method of a test file gets no judge, also where it holds a `body`, because a shape run has no test method judge. The plan command names each such method with their count on a `plan:` line, and the scope line of the report names them after `test bodies left out`.
- The method judge and the variable judge, on a method that holds a `body` and on its variables, also read the value of each constant that the body, or the body of a method of its own class that it calls, names. They also read the name of each such constant that has no value in the shape model and the repository and, apart from them, the name of each one whose value could not be read.
- The performance judge reads each class and each method that holds a body for waste inside it. It reads the heads of the types that the lines name on a class, and not on a method, as in a review of code.
- The prevention judge reads each class of a production file that the change creates, moves or modifies, with its signature lines and the heads of the types that its lines name, and each method that holds a `body`, with its lines and the heads of the types that they name. On a method, it also reads the `body` of each method of its own class that the method calls. It reads no folder, because a folder shows only the heads of its inner abstractions, which the classes already show. No other correctness judge runs.
- The decision judge reads a method that holds a `body` where the search finds another place of its decision in the classes of the shape. It also reads the value of each constant in upper snake case that the method or the methods of its places name, from the file of the repository that declares the constant. It also reads the `body` of each method of its own class that the method calls. A constant that the shape creates shows its `value` of the shape model, and no value where the model holds none, and a called method with no `body` shows no lines.
- No relation between abstractions is judged, because a shape has no calls, no callers, no tests and no imports.
- Every finding of a shape run is in the change.
- The plan command reads the repository and writes nothing into it. It writes the run folder at `--run`, which must be outside the repository, or, with no `--run`, in a new temporary folder that it names on its `run folder:` line.

## 5. How to write one from any input

The input of a shape check can take any form: a plan file, such as one written in the plan mode of Claude Code, an ASCII tree, sketches of classes, a patch, prose, or the target shape of a fix plan. Convert it into 1 shape model yourself before the plan command runs:

1. Write each folder the input names or implies, with its path from the repository root.
2. Read the repository, read only, to find which folders and files exist already, and give each inner abstraction of a folder its kind by that.
3. Write each class the input names with its fields and method signatures, in the words of the input. Use the names of the input as they stand, and leave out a type the input does not give.
4. Copy a method body only where the input holds example code for that method.
5. Write the model as a JSON file in a folder outside the repository, and pass that file to `--shape`.
