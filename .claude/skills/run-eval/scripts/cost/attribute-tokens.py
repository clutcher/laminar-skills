import collections
import glob
import json
import os
import re
import statistics
import sys

CHARACTERS_PER_TOKEN = 3.7
AN_ABSOLUTE_PATH = re.compile(r"/[^\s\"'`)\]]+")
A_TEST_PATH = re.compile(r"(^|/)(test|tests|spec|specs|__tests__)/|[Tt]est[^/]*$|[._-]spec\.[^/]+$")

BODY = "body"
FIRST_MESSAGE = "first message"
NAMED_FILE = "named file"
LIST_FILE = "list file"
SOURCE_FILE = "source file"
TEST_FILE = "test file"
OTHER_RESULT = "other tool result"
OWN_OUTPUT = "own output re-entered"
OUTPUT = "output"
SOURCES = [BODY, FIRST_MESSAGE, NAMED_FILE, LIST_FILE, SOURCE_FILE, TEST_FILE, OTHER_RESULT, OWN_OUTPUT, OUTPUT]


def json_length_of(value):
    return len(json.dumps(value, ensure_ascii=False, separators=(",", ":")))


def tokens_of_text(characters):
    return round(characters / CHARACTERS_PER_TOKEN)


def prefix_of(usage):
    return usage.get("cache_read_input_tokens", 0) + usage.get("cache_creation_input_tokens", 0) + usage.get("input_tokens", 0)


def new_input_of(usage):
    return usage.get("cache_creation_input_tokens", 0) + usage.get("input_tokens", 0)


def is_completing(usage):
    return "iterations" in usage or "output_tokens_details" in usage


def is_folder(given):
    return given.endswith("/") or os.path.isdir(given) or "." not in os.path.basename(given)


def read_entries(transcript):
    entries = []
    for line in open(transcript):
        try:
            entries.append(json.loads(line))
        except ValueError:
            continue
    return entries


def content_blocks_of(entry):
    content = (entry.get("message") or {}).get("content")
    return content if isinstance(content, list) else []


def prompt_text_of(entry):
    content = (entry.get("message") or {}).get("content")
    if isinstance(content, str):
        return content
    blocks = content_blocks_of(entry)
    if any(block.get("type") == "tool_result" for block in blocks):
        return ""
    return "\n".join(block.get("text", "") for block in blocks if block.get("type") == "text")


def tool_result_length_of(entry):
    content = (entry.get("message") or {}).get("content")
    if isinstance(content, str):
        return len(content)
    return sum(json_length_of(block.get("content") or "") for block in content_blocks_of(entry) if block.get("type") == "tool_result")


def places_named_in(prompt):
    named = [found.rstrip(".,;:") for found in AN_ABSOLUTE_PATH.findall(prompt)]
    files = {given for given in named if not is_folder(given)}
    folders = {given.rstrip("/") for given in named if is_folder(given)} | {os.path.dirname(given) for given in files}
    return files, folders


def kind_of_read(given, named_files, run_folders):
    if given in named_files:
        return NAMED_FILE
    if any(given.startswith(folder + "/") for folder in run_folders):
        return LIST_FILE
    return TEST_FILE if A_TEST_PATH.search(given) else SOURCE_FILE


def recover_output(calls):
    for at, call in enumerate(calls):
        call["recovered"] = False
        if call["complete"]:
            continue
        following = calls[at + 1] if at + 1 < len(calls) else None
        by_identity = prefix_of(following["usage"]) - prefix_of(call["usage"]) - tokens_of_text(call["result_characters"]) if following else 0
        call["output"] = max(by_identity, tokens_of_text(call["tool_use_characters"]), call["output"])
        call["recovered"] = True


def read_agent(transcript):
    meta = json.load(open(transcript[:-len(".jsonl")] + ".meta.json"))
    entries = read_entries(transcript)
    calls = collections.OrderedDict()
    kind_of_tool_use = {}
    prompt = ""
    started = ""
    last_request = None
    for entry in entries:
        started = started or entry.get("timestamp", "")
        if entry.get("type") == "user":
            prompt += "\n" + prompt_text_of(entry)
            if last_request:
                call = calls[last_request]
                call["result_characters"] += tool_result_length_of(entry)
                for block in content_blocks_of(entry):
                    if block.get("type") == "tool_result":
                        call["results"].append((kind_of_tool_use.get(block.get("tool_use_id"), OTHER_RESULT), json_length_of(block.get("content") or "")))
            continue
        if entry.get("type") != "assistant":
            continue
        usage = (entry.get("message") or {}).get("usage")
        if not usage:
            continue
        request = entry.get("requestId")
        tool_uses = [block for block in content_blocks_of(entry) if block.get("type") == "tool_use"]
        tool_use_characters = sum(json_length_of(block.get("input") or {}) for block in tool_uses)
        if request not in calls:
            calls[request] = dict(usage=dict(usage), output=usage.get("output_tokens", 0), complete=is_completing(usage), tool_use_characters=tool_use_characters, result_characters=0, results=[])
        call = calls[request]
        call["output"] = max(call["output"], usage.get("output_tokens", 0))
        call["complete"] = call["complete"] or is_completing(usage)
        call["tool_use_characters"] = max(call["tool_use_characters"], tool_use_characters)
        for block in tool_uses:
            given = str((block.get("input") or {}).get("file_path", ""))
            kind_of_tool_use[block.get("id")] = ("read", given) if block.get("name") == "Read" and given else OTHER_RESULT
        last_request = request
    named_files, run_folders = places_named_in(prompt)
    for call in calls.values():
        call["results"] = [(kind_of_read(kind[1], named_files, run_folders) if isinstance(kind, tuple) else kind, characters) for kind, characters in call["results"]]
    calls = list(calls.values())
    recover_output(calls)
    return dict(agent_type=meta.get("agentType", "unknown"), started=started, calls=calls, first_message_characters=len(prompt.strip()))


def common_dash_prefix(names):
    if len(names) < 2:
        return ""
    shared = os.path.commonprefix(names)
    return shared[: shared.rfind("-") + 1]


def assign_roles(agents):
    local_names = [agent["agent_type"].split(":")[-1] for agent in agents]
    prefix = common_dash_prefix(sorted(set(local_names)))
    for agent, name in zip(agents, local_names):
        agent["role"] = name[len(prefix):] or name


def body_size_per_role(agents):
    read_at_start = collections.defaultdict(int)
    for agent in agents:
        read_at_start[agent["role"]] = max(read_at_start[agent["role"]], agent["calls"][0]["usage"].get("cache_read_input_tokens", 0))
    return read_at_start


def split_first_call(agent, body_size, harness_overhead):
    first = agent["calls"][0]["usage"]
    new_input = new_input_of(first)
    if body_size:
        body = max(0, min(new_input, body_size - first.get("cache_read_input_tokens", 0)))
    else:
        body = max(0, new_input - harness_overhead - tokens_of_text(agent["first_message_characters"]))
    return body, new_input - body


def harness_overhead_of(agents, body_sizes):
    measured = []
    for agent in agents:
        if body_sizes[agent["role"]]:
            _, first_message = split_first_call(agent, body_sizes[agent["role"]], 0)
            measured.append(first_message - tokens_of_text(agent["first_message_characters"]))
    return round(statistics.median(measured)) if measured else 0


def split_by_character_share(tokens, results):
    shares = collections.Counter()
    characters = sum(length for _, length in results)
    if not results or not characters:
        shares[OTHER_RESULT] += tokens
        return shares
    for kind, length in results:
        shares[kind] += tokens * length / characters
    return shares


def attribute(agent, body_size, harness_overhead):
    sources = collections.Counter()
    body, first_message = split_first_call(agent, body_size, harness_overhead)
    sources[BODY] += body
    sources[FIRST_MESSAGE] += first_message
    for previous, call in zip(agent["calls"], agent["calls"][1:]):
        new_input = new_input_of(call["usage"])
        own_output = min(previous["output"], new_input)
        sources[OWN_OUTPUT] += own_output
        sources.update(split_by_character_share(new_input - own_output, previous["results"]))
    sources[OUTPUT] += sum(call["output"] for call in agent["calls"])
    return sources


def agents_of(folders):
    transcripts = [transcript for folder in folders for transcript in sorted(glob.glob(os.path.join(folder, "agent-*.jsonl")))]
    agents = [read_agent(transcript) for transcript in transcripts]
    return [agent for agent in agents if agent["calls"]]


def table_row(cells):
    return "| " + " | ".join(cells) + " |"


def estimate_note(harness_overhead):
    shared = f"* no agent of this role read its body from cache, so its body and first message are split by an estimate: the first message is its characters at {CHARACTERS_PER_TOKEN} per token"
    if harness_overhead:
        return f"{shared} plus {harness_overhead:,} tokens of harness context, the median measured on the roles without a star."
    return f"{shared}, and no role measured the harness context, so that context is counted in the body."


def print_table(agents, body_sizes, harness_overhead):
    per_role = collections.OrderedDict()
    for agent in sorted(agents, key=lambda held: held["started"]):
        totals = per_role.setdefault(agent["role"], collections.Counter())
        totals.update(attribute(agent, body_sizes[agent["role"]], harness_overhead))
        totals["agents"] += 1
        totals["calls"] += len(agent["calls"])
        totals["unmeasured"] += sum(1 for call in agent["calls"] if call["recovered"])
        totals["recovered"] += sum(call["output"] for call in agent["calls"] if call["recovered"])
        totals["cache read"] += sum(call["usage"].get("cache_read_input_tokens", 0) for call in agent["calls"])
    heads = ["role", "agents", "calls"] + SOURCES + ["new total", "of which recovered output", "unmeasured turns", "cache read"]
    print(table_row(heads))
    print(table_row(["---"] * len(heads)))
    run_totals = collections.Counter()
    for role, totals in list(per_role.items()) + [("total", None)]:
        totals = totals if totals is not None else run_totals
        new_total = round(sum(totals[source] for source in SOURCES))
        marked = role + ("*" if role != "total" and not body_sizes[role] else "")
        cells = [marked, str(totals["agents"]), str(totals["calls"])] + [f"{round(totals[source]):,}" for source in SOURCES]
        print(table_row(cells + [f"{new_total:,}", f"{totals['recovered']:,}", str(totals["unmeasured"]), f"{totals['cache read']:,}"]))
        if role != "total":
            run_totals.update(totals)
    if not all(body_sizes[role] for role in per_role):
        print(f"\n{estimate_note(harness_overhead)}")


def print_calls(agents, roles):
    for agent in agents:
        if agent["role"] not in roles:
            continue
        print(f"\n== {agent['role']}, {len(agent['calls'])} calls")
        for at, call in enumerate(agent["calls"], 1):
            kinds = ", ".join(f"{kind} {characters:,} chars" for kind, characters in call["results"]) or "none"
            marker = " recovered" if call["recovered"] else ""
            print(f"  {at:2d} new input {new_input_of(call['usage']):6,} output {call['output']:6,}{marker} | results after it: {kinds}")


def main(arguments):
    folders = [given for given in arguments if os.path.isdir(given)]
    roles = [given for given in arguments if not os.path.isdir(given)]
    if not folders:
        sys.exit("usage: attribute-tokens.py <workflow transcript folder> [<workflow transcript folder> ...] [role ...]")
    agents = agents_of(folders)
    assign_roles(agents)
    body_sizes = body_size_per_role(agents)
    harness_overhead = harness_overhead_of(agents, body_sizes)
    print_table(agents, body_sizes, harness_overhead)
    print_calls(agents, roles)


main(sys.argv[1:])
