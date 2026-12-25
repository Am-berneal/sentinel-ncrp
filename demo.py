#!/usr/bin/env python3
"""
End-to-end demo: reads synthetic NCRP-style complaints, runs indicator
extraction, blacklist correlation, and payment risk scoring over each,
and prints a consolidated per-website record table matching the shape
of spec Section C ("Expected Outputs").

No network calls, no LLM calls -- entirely local/offline, deterministic,
re-runnable at any time (including mid-demo with no internet at the venue).
This is deliberately the "floor" of the system: the part that must work
even if the cloud LLM classification layer is unavailable on the day.
"""

import csv
import os
import sys

from extractor import extract_indicators
from risk_scoring import assess_payment_risk
from blacklist_check import load_blacklist, check_domain
from classification import classify_fraud_type

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
COMPLAINTS_PATH = os.path.join(BASE_DIR, "fixtures", "sample_complaints.csv")
BLACKLIST_PATH = os.path.join(BASE_DIR, "fixtures", "blacklist_seed.csv")


def load_complaints(path: str):
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def process_complaint(row: dict, blacklist: dict) -> list:
    """Process one complaint row; a complaint can surface more than one
    domain, so this returns one output record per domain (per spec
    Section C, which is keyed by website/URL, not by complaint)."""
    text = row["Crime_Additional_Information"]
    indicators = extract_indicators(text)
    risk = assess_payment_risk(text, indicators)
    # No llm_call passed here: the real cloud-LLM wiring is a separate,
    # explicit integration step (API key, provider choice, pre-caching for
    # the demo-safety rule), not something to fake quietly in this script.
    # This runs the exact same fallback path that would fire if that LLM
    # call failed at the venue, so the "floor" shown here is a realistic
    # worst case, not a best case.
    classification = classify_fraud_type(text, indicators, risk)

    records = []
    domains_to_report = indicators.domains or [None]
    for domain in domains_to_report:
        blacklist_result = (
            check_domain(domain, blacklist) if domain else
            {"status": "N/A", "source": None, "reason": "No domain in complaint"}
        )
        records.append({
            "Complaint_ID": row["Complaint_ID"],
            "Domain": domain or "N/A",
            "Blacklist_Status": blacklist_result["status"],
            "Blacklist_Source": blacklist_result["source"] or "-",
            "UPI_IDs": ", ".join(indicators.upi_ids) or "-",
            "Bank_Accounts": ", ".join(indicators.bank_accounts) or "-",
            "Payment_Red_Flags": len(risk.red_flags),
            "Risk_Percentage": f"{risk.risk_percentage:.1f}%",
            "Risk_Level": risk.risk_level,
            "Fraud_Type": classification.fraud_type,
            "AI_Confidence": f"{classification.confidence:.2f}",
            "Classification_Method": classification.method,
            "AI_Explanation": "; ".join(risk.explanations),
            "Human_Verification": "PENDING",  # mandatory per spec section (l)
        })
    return records


def main():
    if not os.path.exists(COMPLAINTS_PATH) or not os.path.exists(BLACKLIST_PATH):
        print("Fixture files not found -- run from the project root.", file=sys.stderr)
        sys.exit(1)

    complaints = load_complaints(COMPLAINTS_PATH)
    blacklist = load_blacklist(BLACKLIST_PATH)

    all_records = []
    for row in complaints:
        all_records.extend(process_complaint(row, blacklist))

    columns = [
        "Complaint_ID", "Domain", "Blacklist_Status", "Blacklist_Source",
        "UPI_IDs", "Bank_Accounts", "Payment_Red_Flags", "Risk_Percentage",
        "Risk_Level", "Fraud_Type", "AI_Confidence", "Classification_Method",
        "AI_Explanation", "Human_Verification",
    ]
    widths = {c: max(len(c), *(len(str(r[c])) for r in all_records)) for c in columns}

    header = " | ".join(c.ljust(widths[c]) for c in columns)
    print(header)
    print("-" * len(header))
    for r in all_records:
        print(" | ".join(str(r[c]).ljust(widths[c]) for c in columns))

    print(f"\n{len(complaints)} complaints -> {len(all_records)} website records "
          f"generated. All outputs flagged Human_Verification=PENDING per spec "
          f"section (l) -- no record is treated as a final determination.")

    out_path = os.path.join(BASE_DIR, "demo_output.csv")
    with open(out_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=columns)
        writer.writeheader()
        writer.writerows(all_records)
    print(f"Also wrote: {out_path}")


if __name__ == "__main__":
    main()
