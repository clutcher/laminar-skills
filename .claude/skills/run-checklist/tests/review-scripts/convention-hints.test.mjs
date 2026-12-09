import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const pluginFolder = path.resolve(here, "../../../../../plugins/laminar");
const hookScript = path.join(pluginFolder, "hooks/conventionHints.mjs");
const conventionsFolder = path.join(pluginFolder, "skills/code-style/conventions");
const markerTemp = createTemporaryFolder("laminar-convention-hints-test-");
const projectFolder = createTemporaryFolder("laminar-convention-hints-project-");

let sessionCounter = 0;
const newSession = () => `session-${process.pid}-${++sessionCounter}`;

const firstLineOf = name => fs.readFileSync(path.join(conventionsFolder, `${name}.md`), "utf8").split("\n")[0];

function runHook(mode, hookInput, environment = {}) {
  const result = spawnSync(process.execPath, [hookScript, mode], {
    input: typeof hookInput === "string" ? hookInput : JSON.stringify(hookInput),
    env: { ...process.env, TMPDIR: markerTemp, LAMINAR_CONVENTION_HINTS: "", ...environment },
    encoding: "utf8",
  });
  return { exitCode: result.status, output: result.stdout };
}

const addedContext = output => (output ? JSON.parse(output).hookSpecificOutput.additionalContext : "");

const writeOf = (session, fileName, content, agentId) => ({
  session_id: session,
  ...(agentId ? { agent_id: agentId } : {}),
  hook_event_name: "PostToolUse",
  tool_name: "Write",
  tool_input: { file_path: path.join(projectFolder, fileName), content },
});

test.after(() => {
  fs.rmSync(markerTemp, { recursive: true, force: true });
  fs.rmSync(projectFolder, { recursive: true, force: true });
});

test("should add the Java conventions when an agent writes its first Java file of the session", () => {
  // given
  const invoiceWrite = writeOf(newSession(), "Invoice.java", "public class Invoice {}");

  // when
  const { exitCode, output } = runHook("language", invoiceWrite);

  // then
  assert.equal(exitCode, 0);
  assert.equal(JSON.parse(output).hookSpecificOutput.hookEventName, "PostToolUse");
  assert.ok(addedContext(output).includes(firstLineOf("java")));
});

test("should tell the writer to load the coding style skill and to prefer the project's own conventions", () => {
  // given
  const invoiceWrite = writeOf(newSession(), "Invoice.java", "public class Invoice {}");

  // when
  const context = addedContext(runHook("language", invoiceWrite).output);

  // then
  assert.ok(context.includes("laminar:code-style"));
  assert.ok(context.includes(".claude/rules/conventions/"));
});

test("should not repeat the Java conventions when the same agent writes a second Java file", () => {
  // given
  const session = newSession();
  runHook("language", writeOf(session, "Invoice.java", "public class Invoice {}"));

  // when
  const { exitCode, output } = runHook("language", writeOf(session, "Payment.java", "public class Payment {}"));

  // then
  assert.equal(exitCode, 0);
  assert.equal(output, "");
});

test("should add the Java conventions again when a subagent writes its first Java file", () => {
  // given
  const session = newSession();
  runHook("language", writeOf(session, "Invoice.java", "public class Invoice {}"));

  // when
  const { output } = runHook("language", writeOf(session, "Payment.java", "public class Payment {}", "agent-billing"));

  // then
  assert.ok(addedContext(output).includes(firstLineOf("java")));
});

test("should add the Java conventions when an agent edits an existing Java file", () => {
  // given
  const edit = {
    session_id: newSession(),
    tool_name: "Edit",
    tool_input: { file_path: path.join(projectFolder, "Refund.java"), old_string: "int cents", new_string: "long cents" },
  };

  // when
  const { output } = runHook("language", edit);

  // then
  assert.ok(addedContext(output).includes(firstLineOf("java")));
});

test("should add the TypeScript conventions when an agent writes a JavaScript module", () => {
  // given
  const moduleWrite = writeOf(newSession(), "shipping-rates.mjs", "export const flatRateCents = 499;");

  // when
  const { output } = runHook("language", moduleWrite);

  // then
  assert.ok(addedContext(output).includes(firstLineOf("typescript")));
});

test("should add the Python conventions when an agent writes a Python file", () => {
  // given
  const pythonWrite = writeOf(newSession(), "loyalty_points.py", "def points_for(order_total):\n    return order_total // 10\n");

  // when
  const { output } = runHook("language", pythonWrite);

  // then
  assert.ok(addedContext(output).includes(firstLineOf("python")));
});

test("should add the documentation conventions when an agent writes a Markdown file", () => {
  // given
  const guideWrite = writeOf(newSession(), "lending-guide.md", "# Lending guide");

  // when
  const context = addedContext(runHook("language", guideWrite).output);

  // then
  assert.ok(context.includes(firstLineOf("docs")));
});

test("should add nothing when an agent writes a Kotlin file", () => {
  // given
  const kotlinWrite = writeOf(newSession(), "Invoice.kt", "data class Invoice(val totalCents: Long)");

  // when
  const languageRun = runHook("language", kotlinWrite);
  const frameworkRun = runHook("framework", kotlinWrite);

  // then
  assert.equal(languageRun.output, "");
  assert.equal(frameworkRun.output, "");
});

test("should add the Spring conventions when the written Java code uses Spring", () => {
  // given
  const controllerWrite = writeOf(newSession(), "OrderController.java", "import org.springframework.web.bind.annotation.RestController;\n@RestController\npublic class OrderController {}");

  // when
  const { output } = runHook("framework", controllerWrite);

  // then
  assert.ok(addedContext(output).includes(firstLineOf("spring")));
  assert.ok(!addedContext(output).includes(firstLineOf("java")));
});

test("should add the Spring conventions when an edit lands in a Java file that already uses Spring", () => {
  // given
  const controllerFile = path.join(projectFolder, "StockController.java");
  fs.writeFileSync(controllerFile, "import org.springframework.stereotype.Controller;\n@Controller\npublic class StockController {}\n");
  const edit = { session_id: newSession(), tool_name: "Edit", tool_input: { file_path: controllerFile, old_string: "Stock", new_string: "Inventory" } };

  // when
  const { output } = runHook("framework", edit);

  // then
  assert.ok(addedContext(output).includes(firstLineOf("spring")));
});

test("should add no Spring conventions when the written Java code does not use Spring", () => {
  // given
  const invoiceWrite = writeOf(newSession(), "Invoice.java", "public class Invoice {}");

  // when
  const { output } = runHook("framework", invoiceWrite);

  // then
  assert.equal(output, "");
});

test("should add nothing when an agent only reads a Java file", () => {
  // given
  const read = { session_id: newSession(), tool_name: "Read", tool_input: { file_path: path.join(projectFolder, "Invoice.java") } };

  // when
  const { exitCode, output } = runHook("language", read);

  // then
  assert.equal(exitCode, 0);
  assert.equal(output, "");
});

test("should add nothing when the user turned the hints off", () => {
  // given
  const optOutValues = ["off", "OFF", "0", "false", "False"];

  // when
  const outputs = optOutValues.map(value => runHook("language", writeOf(newSession(), "Invoice.java", "public class Invoice {}"), { LAMINAR_CONVENTION_HINTS: value }).output);

  // then
  assert.deepEqual(outputs, optOutValues.map(() => ""));
});

test("should add the Java conventions again after the session was compacted", () => {
  // given
  const session = newSession();
  runHook("language", writeOf(session, "Invoice.java", "public class Invoice {}"));
  runHook("forget", { session_id: session, hook_event_name: "SessionStart", source: "compact" });

  // when
  const { output } = runHook("language", writeOf(session, "Payment.java", "public class Payment {}"));

  // then
  assert.ok(addedContext(output).includes(firstLineOf("java")));
});

test("should stay silent and let the write go on when the hook input cannot be read", () => {
  // given
  const brokenInput = "{ not json";

  // when
  const { exitCode, output } = runHook("language", brokenInput);

  // then
  assert.equal(exitCode, 0);
  assert.equal(output, "");
});

const shellCallOf = (session, command) => ({ session_id: session, hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command } });

const codeStyleLoadOf = session => ({ session_id: session, hook_event_name: "PostToolUse", tool_name: "Skill", tool_input: { skill: "laminar:code-style" } });

test("should remind the agent to load the coding style skill before its first shell call of the session", () => {
  // given
  const firstShellCall = shellCallOf(newSession(), "cat > Invoice.mjs");

  // when
  const { output } = runHook("remind", firstShellCall);

  // then
  assert.equal(JSON.parse(output).hookSpecificOutput.hookEventName, "PreToolUse");
  assert.ok(addedContext(output).includes("laminar:code-style"));
});

test("should remind the agent only once per session", () => {
  // given
  const session = newSession();
  runHook("remind", shellCallOf(session, "ls"));

  // when
  const { output } = runHook("remind", writeOf(session, "Invoice.java", "public class Invoice {}"));

  // then
  assert.equal(output, "");
});

test("should not remind the agent once it has loaded the coding style skill", () => {
  // given
  const session = newSession();
  runHook("loaded", codeStyleLoadOf(session));

  // when
  const { output } = runHook("remind", writeOf(session, "Invoice.java", "public class Invoice {}"));

  // then
  assert.equal(output, "");
});

test("should count a typed coding style command as a load of the skill", () => {
  // given
  const session = newSession();
  runHook("loaded", { session_id: session, hook_event_name: "UserPromptExpansion", prompt: "/laminar:code-style" });

  // when
  const { output } = runHook("remind", shellCallOf(session, "ls"));

  // then
  assert.equal(output, "");
});

test("should not remind the agent when the hints are turned off", () => {
  // given
  const firstShellCall = shellCallOf(newSession(), "ls");

  // when
  const { output } = runHook("remind", firstShellCall, { LAMINAR_CONVENTION_HINTS: "off" });

  // then
  assert.equal(output, "");
});

const creationOf = (session, relativePath, agentId, agentType) => ({
  session_id: session,
  ...(agentId ? { agent_id: agentId } : {}),
  ...(agentType ? { agent_type: agentType } : {}),
  hook_event_name: "PreToolUse",
  tool_name: "Write",
  tool_input: { file_path: path.join(projectFolder, relativePath), content: "export class LoanTerm {}" },
});

const designLoadOf = session => ({ session_id: session, hook_event_name: "PostToolUse", tool_name: "Skill", tool_input: { skill: "laminar:design" } });

test("should name the design skill before the first new production file of a session whose input has no agent field", () => {
  // given
  const loanTermCreation = creationOf(newSession(), "lending/LoanTerm.ts");

  // when
  const { exitCode, output } = runHook("remind-design", loanTermCreation);

  // then
  assert.equal(exitCode, 0);
  assert.equal(JSON.parse(output).hookSpecificOutput.hookEventName, "PreToolUse");
  assert.ok(addedContext(output).includes("laminar:design"));
  assert.ok(addedContext(output).includes("mode with a user"));
});

test("should not name the design skill inside a writer of the design skill", () => {
  // given
  const writerCreation = creationOf(newSession(), "lending/LoanRenewal.ts", "agent-renewal-writer", "laminar:design-writer");

  // when
  const { output } = runHook("remind-design", writerCreation);

  // then
  assert.equal(output, "");
});

test("should name the design skill in a main session started as the writer agent", () => {
  // given
  const mainSessionCreation = creationOf(newSession(), "lending/LoanRenewal.ts", undefined, "laminar:design-writer");

  // when
  const { output } = runHook("remind-design", mainSessionCreation);

  // then
  assert.ok(addedContext(output).includes("laminar:design"));
});

test("should name the design skill inside a subagent that is not a writer of the design skill", () => {
  // given
  const subagentCreation = creationOf(newSession(), "lending/LoanRenewal.ts", "agent-renewal-helper", "general-purpose");

  // when
  const { output } = runHook("remind-design", subagentCreation);

  // then
  assert.ok(addedContext(output).includes("laminar:design"));
});

test("should name the design skill only once per session, also for a subagent", () => {
  // given
  const session = newSession();
  runHook("remind-design", creationOf(session, "lending/LoanTerm.ts"));

  // when
  const { output } = runHook("remind-design", creationOf(session, "lending/LoanRate.ts", "agent-lending"));

  // then
  assert.equal(output, "");
});

test("should not name the design skill once the session has loaded it", () => {
  // given
  const session = newSession();
  runHook("loaded", designLoadOf(session));

  // when
  const { output } = runHook("remind-design", creationOf(session, "lending/LoanTerm.ts", "agent-writer"));

  // then
  assert.equal(output, "");
});

test("should count a typed design command as a load of the design skill", () => {
  // given
  const session = newSession();
  runHook("loaded", { session_id: session, hook_event_name: "UserPromptExpansion", prompt: "/laminar:design" });

  // when
  const { output } = runHook("remind-design", creationOf(session, "lending/LoanTerm.ts"));

  // then
  assert.equal(output, "");
});

test("should not name the design skill when the written file already exists", () => {
  // given
  const existingFile = path.join(projectFolder, "LoanLedger.ts");
  fs.writeFileSync(existingFile, "export class LoanLedger {}\n");

  // when
  const { output } = runHook("remind-design", creationOf(newSession(), "LoanLedger.ts"));

  // then
  assert.equal(output, "");
});

test("should not name the design skill for a new test file or a new document", () => {
  // given
  const newFiles = ["lending/LoanTerm.test.ts", "src/test/java/lending/LoanTermTest.java", "tests/test_loan_term.py", "docs/lending.md", "lending/rates.json"];

  // when
  const outputs = newFiles.map(relativePath => runHook("remind-design", creationOf(newSession(), relativePath)).output);

  // then
  assert.deepEqual(outputs, newFiles.map(() => ""));
});

test("should not name the design skill for a write inside the results folder of a design run", () => {
  // given
  const resultsFolder = path.join(projectFolder, "design-results");
  fs.mkdirSync(resultsFolder, { recursive: true });
  fs.writeFileSync(path.join(resultsFolder, "design-model.json"), "{}");

  // when
  const { output } = runHook("remind-design", creationOf(newSession(), "design-results/rounds/1/draft.mjs"));

  // then
  assert.equal(output, "");
});

test("should not name the design skill when the hints are turned off", () => {
  // given
  const loanTermCreation = creationOf(newSession(), "lending/LoanTerm.ts");

  // when
  const { output } = runHook("remind-design", loanTermCreation, { LAMINAR_CONVENTION_HINTS: "off" });

  // then
  assert.equal(output, "");
});
