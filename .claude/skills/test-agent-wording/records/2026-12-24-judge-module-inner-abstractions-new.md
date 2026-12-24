# Wording test: new module judge, the inner abstractions of 1 folder beside each other

- File: plugins/laminar/agents/review/simplicity/judge-module-inner-abstractions.md
- Old body hash: none (a new agent)
- New body hash: 978b5ea218d302f11fd1604d781468d1b6a56e7279be63d74d1aeaaa9afc4058
- Old behaviour hash: none (a new agent)
- New behaviour hash: 392b70d8f7c712a9e74139f79d8d5e1e7478b1928b2d106ef5e25b1ae690ae1b
- Kind: A/B, targets only; the suite of the release is the control
- Change: a second judge of a folder asks 1 question, which choice its inner abstractions make, what they do or what code they contain, and whether each is a part of its own by that choice, also where 1 of them takes several others as 1 thing. Its evidence also names the inner abstraction that takes the details as 1 thing.
- Why: D504. Inner abstractions that belong to the same part of a folder are details of that part.
- Harness: F4a. The arms are project agent types, each the agent file with only its name line changed (sonnet at low), in a start folder outside every git working tree, with headless Sonnet operators started with --strict-mcp-config. Every arm gets the same judge input, prepared by the plugin from the eval case, and the schema of the workflow. Calls of earlier rounds count where the body and the input are the same. No identity question was asked. The measured arm is the draft that was measured before the body was written.
- Arm body hashes (sha256, frontmatter stripped): folder2-measured a9659b3dd9f49be23741c303ce086c8750306acf2690abab00ccf8d9b4377d6b; folder2-first-attempt bcae38674f90843695a88238ccea7fe5931bc1312dc74729149c21bfb93b5f5e; folder2-evidence 978b5ea218d302f11fd1604d781468d1b6a56e7279be63d74d1aeaaa9afc4058
- Arms and counts: calls that name every expected detail, then calls whose evidence names the inner abstraction that takes them, of 12, first attempt / new. chooser-arrives-among-the-bindings-of-a-bindery 12, 0 / 12, 12; 5 label formats with a chooser that arrives 12, 0 / 12, 12; harbour-signals-beside-their-switchboard 12, 0 / 12, 12; ways-to-remind-beside-their-chooser 12, 0 / 12, 12; in all 48, 0 / 48, 48 of 48.
- First attempt: the evidence named only the details, so the merge marked a finding as existing code where the change added only the chooser; chooser-arrives-among-the-bindings-of-a-bindery failed the release suite and 1 of 3 repeats.
- Drops: 1. 2 more folders ran after the suite, calls with the finding of 12, first attempt / new: crew-and-hull-checks-loose-beside-a-course-check 8 / 10; remote-insurance-check-beside-the-rental-creation-service 6 / 2, a known gap. Not run again on the new text: two-image-controllers-beside-the-product-controller and shipping-method-and-window-beside-the-order-and-its-line, 12 of 12 each on the draft and on the first attempt, and the 2 borderline folders.
- Controls and counts: 4 clean folders (order-and-its-line-in-a-model-folder, ways-to-remind-with-their-interface-in-a-subfolder-beside-their-chooser, services-of-an-order-in-a-service-folder, order-beside-its-facade-service-and-repository), first attempt at 12 calls / new at 6: 1 of 48 / 0 of 24.
- Reading: the new sentence costs no finding on the 4 folders with a chooser and no clean folder, and the evidence names the added chooser in every call, so the merge marks the finding as in the change. The text stays although it loses calls on remote-insurance-check-beside-the-rental-creation-service, because 48 of 48 findings that the report hid as existing code now stand in the change.
- Run folder: tmp/w260/repair/ (op/folder2-evidence.*.json, scripts/read_repair.py), and tmp/w260/ for the draft and the first attempt
- Output cost: $1.34 for the arm of the new body, of $24.72 for the whole repair, and $1.13 for the 2 more folders, by the operator results.
- Date: 2026-12-24
