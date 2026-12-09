import json, sys, os, glob, datetime, collections
wf, out, title = sys.argv[1], sys.argv[2], sys.argv[3]
journal = [json.loads(l) for l in open(os.path.join(wf, "journal.jsonl")) if l.strip()]
label = {}
for e in journal:
    if e.get("type") == "started": label[e["agentId"]] = (e.get("phase"), e.get("label"))
rows = []
for f in sorted(glob.glob(os.path.join(wf, "agent-*.jsonl"))):
    aid = os.path.basename(f)[6:-6]
    meta = json.load(open(f[:-6] + ".meta.json")) if os.path.exists(f[:-6] + ".meta.json") else {}
    first = last = None; turns = 0; cc = cr = outp = 0; model = ""; first_cr = first_cc = None; toolc = 0; ctx = 0; ctx_base = 0; seen_requests = {}
    for line in open(f):
        try: o = json.loads(line)
        except: continue
        ts = o.get("timestamp")
        if ts:
            t = datetime.datetime.fromisoformat(ts.replace("Z", "+00:00"))
            first = first or t; last = t
        if o.get("type") == "assistant":
            m = o["message"]; u = m.get("usage"); rid = o.get("requestId")
            if u and rid not in seen_requests:
                seen_requests[rid] = u.get("output_tokens", 0)
                turns += 1; cc += u.get("cache_creation_input_tokens", 0); cr += u.get("cache_read_input_tokens", 0)
                model = m.get("model", model)
                if first_cr is None: first_cr, first_cc = u.get("cache_read_input_tokens", 0), u.get("cache_creation_input_tokens", 0)
                ctx_base = u.get('input_tokens',0)+u.get('cache_creation_input_tokens',0)+u.get('cache_read_input_tokens',0)
            elif u and rid in seen_requests:
                seen_requests[rid] = max(seen_requests[rid], u.get("output_tokens", 0))
            if u: outp = sum(seen_requests.values()); ctx = ctx_base + seen_requests[rid]
            for c in m.get("content", []) if isinstance(m.get("content"), list) else []:
                if isinstance(c, dict) and c.get("type") == "tool_use": toolc += 1
    phase, lab = label.get(aid, (meta.get("workflowPhase"), meta.get("description")))
    rows.append(dict(aid=aid, phase=phase, label=lab, start=first, end=last, wall=(last - first).total_seconds() if first and last else 0, turns=turns, tools=toolc, cc=cc, cr=cr, out=outp, model=model, first_cr=first_cr or 0, first_cc=first_cc or 0, atype=meta.get("agentType"), ctx=ctx))
rows.sort(key=lambda r: (r["start"] or datetime.datetime.max.replace(tzinfo=datetime.timezone.utc)))
# The phases come from the run in the order they started, so a workflow that renames or adds a phase needs no change here.
order = list(dict.fromkeys(r["phase"] for r in rows if r["phase"]))
byp = collections.OrderedDict((p, [r for r in rows if r["phase"] == p]) for p in order)
total = sum(r["cc"] + r["cr"] + r["out"] for r in rows); harness = sum(r['ctx'] for r in rows)
t0 = min(r["start"] for r in rows if r["start"]); t1 = max(r["end"] for r in rows if r["end"])
L = [f"# {title}", "", f"Workflow {os.path.basename(wf)}. {len(rows)} agents, {total:,} tokens by the sum of cache-create, cache-read and output, {harness:,} tokens by the harness's count, which is each agent's context at its last turn, {int((t1 - t0).total_seconds() // 60)} min {int((t1 - t0).total_seconds() % 60)} s from the first agent's start to the last agent's end.", ""]
L.append("| phase | agents | phase wall s | wall max s | turns | harness tok | cache-create tok | cache-read tok | output tok | first-turn cache-read avg | first-turn cache-create avg |")
L.append("|---|---|---|---|---|---|---|---|---|---|---|")
for p, rs in byp.items():
    if not rs: continue
    pw = (max(r["end"] for r in rs) - min(r["start"] for r in rs)).total_seconds()
    L.append(f"| {p} | {len(rs)} | {int(pw)} | {int(max(r['wall'] for r in rs))} | {sum(r['turns'] for r in rs)} | {sum(r['ctx'] for r in rs)} | {sum(r['cc'] for r in rs)} | {sum(r['cr'] for r in rs)} | {sum(r['out'] for r in rs)} | {int(sum(r['first_cr'] for r in rs) / len(rs))} | {int(sum(r['first_cc'] for r in rs) / len(rs))} |")
L += ["", "| start | phase | agent | wall s | turns | tool calls | cache-create | cache-read | output | first-turn cache-read | model | agent type |", "|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
for r in rows:
    L.append(f"| {r['start'].strftime('%H:%M:%S') if r['start'] else ''} | {r['phase']} | {r['label']} | {int(r['wall'])} | {r['turns']} | {r['tools']} | {r['cc']} | {r['cr']} | {r['out']} | {r['first_cr']} | {r['model']} | {r['atype']} |")
bym = collections.defaultdict(lambda: [0, 0, 0, 0])
for r in rows:
    b = bym[(r["phase"], r["model"])]; b[0] += 1; b[1] += r["cc"]; b[2] += r["cr"]; b[3] += r["out"]
L += ["", "| phase | model | agents | cache-create | cache-read | output |", "|---|---|---|---|---|---|"]
for (p, m), b in sorted(bym.items(), key=lambda kv: (order.index(kv[0][0]) if kv[0][0] in order else 99, kv[0][1])):
    L.append(f"| {p} | {m} | {b[0]} | {b[1]} | {b[2]} | {b[3]} |")
open(out, "w").write("\n".join(L) + "\n")
print(f"{len(rows)} agents, harness {harness:,}, sum {total:,} tokens, {int((t1 - t0).total_seconds())} s")
