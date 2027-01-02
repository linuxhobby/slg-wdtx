#!/usr/bin/env python3
"""One-command installation smoke test for sgzwdtx-skill (AI Agent skill package).

Only uses Python 3.9+ standard library. Run from any working directory:
    python smoke_test.py
Exit 0 and 'SMOKE TEST OK' means the installation is complete and usable.
"""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FAIL = []


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def step(name, fn):
    try:
        ok, detail = fn()
    except Exception as exc:
        ok, detail = False, f"{type(exc).__name__}: {exc}"
    print(f"[{'PASS' if ok else 'FAIL'}] {name} — {detail}")
    if not ok:
        FAIL.append(name)
    return ok


def check_manifest():
    mp = ROOT / "manifest.json"
    if not mp.is_file():
        return False, "manifest.json missing"
    m = json.loads(mp.read_text(encoding="utf-8"))
    entries = m.get("files", [])
    bad = []
    for e in entries:
        p = ROOT / e["path"]
        if not p.is_file():
            bad.append(f"missing {e['path']}")
            continue
        if p.stat().st_size != e["size"]:
            bad.append(f"size {e['path']}")
        if sha256(p) != e["sha256"]:
            bad.append(f"sha256 {e['path']}")
    required = [
        "SKILL.md", "AGENTS.md", "README.md", "INSTALL_AGENT.md",
        "knowledge/data_catalog.md", "knowledge/battle_kernel_v0.5.md",
        "data/account/account_baseline.md", "data/account/current_roster.json",
        "tools/query.py", "tools/verify_output.py", "tools/calc.py",
    ]
    missing = [r for r in required if not (ROOT / r).is_file()]
    if missing:
        bad.append("required missing: " + ", ".join(missing))
    return (not bad), f"version {m.get('version')}, {len(entries)} files checked" + (
        "" if not bad else "; " + "; ".join(bad[:8])
    )


def run_py(*args):
    return subprocess.run(
        [sys.executable, *args], cwd=str(ROOT),
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, encoding="utf-8", errors="replace", timeout=180,
    )


def check_calc():
    r = run_py("tools/calc.py", "selftest")
    ok = r.returncode == 0 and "SELFTEST OK" in r.stdout
    return ok, r.stdout.strip().splitlines()[-1] if r.stdout.strip() else "no output"


def check_query(plan):
    r = run_py("tools/query.py", "check", plan)
    try:
        d = json.loads(r.stdout)
        ok = (not d.get("errors")) and bool(d.get("ok"))
        return ok, f"{plan}: errors {len(d.get('errors', []))} / warnings {len(d.get('warnings', []))}"
    except Exception as exc:
        return False, f"{plan}: invalid JSON ({exc}) rc={r.returncode}"


def check_verify(doc):
    r = run_py("tools/verify_output.py", doc)
    lines = [ln for ln in r.stdout.splitlines() if "ERROR" in ln and "结论" in ln]
    detail = lines[-1].strip() if lines else f"rc={r.returncode}"
    ok = r.returncode == 0 and "ERROR 0" in detail
    return ok, f"{doc}: {detail}"


def main():
    print("== sgzwdtx-skill smoke test ==")
    step("manifest sha256 + required files", check_manifest)
    step("calc.py selftest", check_calc)
    step("query.py check (v2 two-team)", lambda: check_query("data/account/current_plans/plan_15h_44s_3t.json"))
    step("query.py check (single-team candidate)", lambda: check_query("data/account/current_plans/plan_best_single_team.json"))
    step("verify_output.py (archived output)", lambda: check_verify("data/account/current_plans/answer_best_single_team.md"))
    print()
    if FAIL:
        print(f"SMOKE TEST FAILED ({len(FAIL)}): " + ", ".join(FAIL))
        return 1
    print("SMOKE TEST OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
