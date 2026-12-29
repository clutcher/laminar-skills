import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { runReviewCommand } from "./answered-review-fixture.mjs";
import { askEveryStage, createLeastValue, runCommand } from "./asked-stages-fixture.mjs";
import { removeScratchRepositories, scratchChange } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

test.after(removeScratchRepositories);

const TICKET_DESK = "ferries/src/main/java/com/example/ferries/TicketDesk.java";

const TICKET_DESK_THAT_SAVES_IN_A_LOOP = [
  "package com.example.ferries;", "", "import java.util.List;", "import org.example.boarding.BoardingClient;", "import org.example.names.NameFormat;", "",
  "public class TicketDesk {", "",
  "    private final BoardingClient boardingClient;", "    private final NameFormat nameFormat;", "",
  "    public TicketDesk(BoardingClient boardingClient, NameFormat nameFormat) {", "        this.boardingClient = boardingClient;", "        this.nameFormat = nameFormat;", "    }", "",
  "    public void boardAll(List<String> passengers) {", "        for (String passenger : passengers) {", "            boardingClient.save(nameFormat.trim(passenger));", "        }", "    }",
  "}",
];

const GROUPS_LEFT_OPEN = /^Groups to answer: /m;

const RULE_ON_THE_NAMES_ONLY = Object.freeze({ rules: [{ on: "org.example.names.NameFormat", callee: ["trim"], answer: "not_io" }] });

async function reviewTheLoop(answerTheIoScreen) {
  const { repository } = scratchChange({ "ferries/README.md": ["# Ferries"] }, { [TICKET_DESK]: TICKET_DESK_THAT_SAVES_IN_A_LOOP });
  const run = path.join(createTemporaryFolder("silent-io-screen-"), "run");
  await runCommand(["extract", "--run", run, "--repo", repository, "--range", "main...change"], repository);
  await runCommand(["plan", "--run", run, "--judges", "performance-io-paths"], repository);
  const sent = await askEveryStage(run, repository, call => (call.agentType.endsWith("screen-io") ? answerTheIoScreen(call) : createLeastValue(call.schema)));
  const { lines } = await runReviewCommand(["results", "--run", run], repository);
  return { sent, banner: lines[0], readFile: name => fs.readFileSync(path.join(run, name), "utf8") };
}

const NO_SCREEN_ANSWERED = /P1: the I\/O screen gave no answer, so no rule says whether an end call of this end method is io/;

const readSection = (text, heading) => text.split(`## ${heading}\n`)[1].split("\n## ")[0];

test("should count the checks on the loops as failed when the I/O screen gives no answer", async () => {
  // when
  const { sent, banner, readFile } = await reviewTheLoop(() => null);

  // then
  assert.ok(sent.length > 0 && sent.every(({ agentType }) => agentType.endsWith("screen-io")));
  assert.match(banner, /, 2 check\(s\), 0 finished with a finding, 0 finished with no finding \(0 by a judge, 0 by the screen\), 2 failed · /);
  assert.match(readSection(readFile("review-evidence.md"), "Failed"), NO_SCREEN_ANSWERED);
  assert.match(readFile("review.md"), /Nothing was found, but 2 of 2 check\(s\) have no answer, which is never a pass\./);
});

test("should count the checks on the loops as failed when the second call of the I/O screen gives no answer on what the first rules leave open", async () => {
  // when
  const { banner, readFile } = await reviewTheLoop(({ message }) => (GROUPS_LEFT_OPEN.test(message) ? null : RULE_ON_THE_NAMES_ONLY));

  // then
  assert.match(banner, /0 finished with no finding \(0 by a judge, 0 by the screen\), 2 failed · /);
  assert.match(readSection(readFile("review-evidence.md"), "Failed"), NO_SCREEN_ANSWERED);
});
