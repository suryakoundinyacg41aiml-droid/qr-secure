"""Heuristic-only evaluation: no network, no TLS, no feeds."""
import csv
import json
import statistics
import sys
import time
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from engine.analyzer import analyze  # noqa: E402

DATA = ROOT.parent / "testdata" / "dataset.csv"
OUT_DIR = ROOT.parent / "docs" / "results"


def pct(x: float) -> str:
    return f"{x * 100:.1f}%"


def main() -> None:
    rows = list(csv.DictReader(DATA.open(encoding="utf-8")))
    tp = fp = tn = fn = skipped = 0
    times: list[float] = []
    by_cat: dict[str, list[int]] = defaultdict(lambda: [0, 0])  # [correct, total]
    sig_pos: dict[str, int] = defaultdict(int)
    sig_neg: dict[str, int] = defaultdict(int)
    missed: list[str] = []
    alarms: list[str] = []

    for row in rows:
        expected = row["expected_flagged"] == "1"
        start = time.perf_counter()
        try:
            report = analyze(row["url"], require_intel_for_low_risk=False)
        except ValueError:
            skipped += 1
            continue
        times.append((time.perf_counter() - start) * 1000)

        predicted = report.classification != "low_risk"
        by_cat[row["category"]][1] += 1
        by_cat[row["category"]][0] += int(predicted == expected)

        for c in report.checks:
            if c.status in ("warn", "fail") and c.id not in ("tls", "threat_intel"):
                (sig_pos if expected else sig_neg)[c.id] += 1

        if expected and predicted:
            tp += 1
        elif expected and not predicted:
            fn += 1
            missed.append(row["url"])
        elif not expected and predicted:
            fp += 1
            alarms.append(row["url"])
        else:
            tn += 1

    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    fpr = fp / (fp + tn) if fp + tn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    accuracy = (tp + tn) / max(1, tp + tn + fp + fn)
    ts = sorted(times)
    latency = {
        "mean_ms": round(statistics.mean(times), 2),
        "p50_ms": round(statistics.median(times), 2),
        "p95_ms": round(ts[int(0.95 * (len(ts) - 1))], 2),
        "max_ms": round(max(times), 2),
    }

    lines = [
        "# Heuristic-only evaluation (no threat feeds, no TLS, no network)", "",
        f"Samples evaluated: {tp + fp + tn + fn} (skipped as invalid: {skipped})", "",
        "| Metric | Value |", "|---|---|",
        f"| Precision | {pct(precision)} |", f"| Recall | {pct(recall)} |",
        f"| False-positive rate | {pct(fpr)} |", f"| F1 | {pct(f1)} |", f"| Accuracy | {pct(accuracy)} |", "",
        "| Confusion | Predicted flagged | Predicted low risk |", "|---|---|---|",
        f"| Actually should flag | TP = {tp} | FN = {fn} |",
        f"| Actually legitimate | FP = {fp} | TN = {tn} |", "",
        "## Per category (correct / total)", "", "| Category | Correct | Total | Rate |", "|---|---|---|---|",
    ]
    for cat, (ok, total) in sorted(by_cat.items()):
        lines.append(f"| {cat} | {ok} | {total} | {pct(ok / total)} |")
    lines += ["", "## Analysis time (per link, engine only)", "",
              f"mean {latency['mean_ms']} ms · p50 {latency['p50_ms']} ms · "
              f"p95 {latency['p95_ms']} ms · max {latency['max_ms']} ms", "",
              "## Signals raised", "", "| Signal | On should-flag links | On legitimate links |", "|---|---|---|"]
    for sid in sorted(set(sig_pos) | set(sig_neg)):
        lines.append(f"| {sid} | {sig_pos.get(sid, 0)} | {sig_neg.get(sid, 0)} |")
    lines += ["", "## False alarms (first 15)", *[f"- {u}" for u in alarms[:15]],
              "", "## Missed (first 15)", *[f"- {u}" for u in missed[:15]]]

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "metrics.md").write_text("\n".join(lines), encoding="utf-8")
    (OUT_DIR / "metrics.json").write_text(json.dumps({
        "tp": tp, "fp": fp, "tn": tn, "fn": fn, "precision": precision, "recall": recall,
        "fpr": fpr, "f1": f1, "accuracy": accuracy, "latency": latency}, indent=2), encoding="utf-8")
    print("\n".join(lines))


if __name__ == "__main__":
    main()