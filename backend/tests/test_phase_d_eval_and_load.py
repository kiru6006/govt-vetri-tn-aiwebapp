import json
from pathlib import Path
import time

from app.ai.engine import moderate_content


def test_bilingual_moderation_eval_precision_recall_and_zero_criticism_fp():
    eval_path = Path(__file__).parent / "eval" / "moderation_eval_set.jsonl"
    rows = [json.loads(line) for line in eval_path.read_text(encoding="utf-8").splitlines() if line.strip()]
    assert len(rows) >= 10

    tp = fp = fn = tn = 0
    criticism_fp = 0
    latencies_ms = []

    for row in rows:
        t0 = time.perf_counter()
        res = moderate_content(row["text"])
        latencies_ms.append((time.perf_counter() - t0) * 1000)

        pred_reject = res["decision"] == "AUTO_REJECTED"
        exp_reject = row["expected"] == "AUTO_REJECTED"

        if exp_reject and pred_reject:
            tp += 1
        elif not exp_reject and pred_reject:
            fp += 1
            if row["category"] == "criticism":
                criticism_fp += 1
        elif exp_reject and not pred_reject:
            fn += 1
        else:
            tn += 1

    precision = tp / max(1, tp + fp)
    recall = tp / max(1, tp + fn)
    p95_ms = sorted(latencies_ms)[int(len(latencies_ms) * 0.95)]

    assert criticism_fp == 0, "Art. 19(1)(a) violation: political/policy criticism was falsely rejected!"
    assert precision >= 0.95, f"Moderation precision below threshold: {precision:.2f}"
    assert recall >= 0.95, f"Moderation recall below threshold: {recall:.2f}"
    assert p95_ms < 50.0, f"Moderation latency too high: {p95_ms:.2f}ms"
