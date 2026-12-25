"""
One-off script (not part of the test suite) that runs the actual detection
pipeline against fixtures/real_dataset_sample.csv -- 10 rows taken verbatim
from the real, Apache-2.0 Dev523/Crime-Reports-Dataset on Hugging Face, not
synthetic text written for this project -- and prints a plain-text summary
of real, computed results. Used to generate the numbers quoted in the
README's "Results on Real Complaint Data" section; re-run any time with:

    python run_real_dataset_report.py
"""
import csv
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from extractor import extract_indicators
from risk_scoring import assess_payment_risk
from classification import classify_fraud_type
from self_critique import critique_classification

FIXTURE_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fixtures", "real_dataset_sample.csv")


def main():
    with open(FIXTURE_PATH, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))

    print(f"Rows loaded: {len(rows)} (real dataset sample, not synthetic)\n")

    n_with_signal = 0
    n_with_red_flag = 0
    risk_levels = {}
    fraud_types = {}
    confidences = []
    critique_concern_counts = []

    for i, row in enumerate(rows, start=1):
        text = row["crimeaditionalinfo"]
        indicators = extract_indicators(text)
        risk = assess_payment_risk(text, indicators)
        classification = classify_fraud_type(text, indicators, risk)
        critique = critique_classification(text, indicators, risk, classification)

        has_signal = bool(
            indicators.domains or indicators.upi_ids or indicators.bank_accounts
            or indicators.payment_modes_mentioned or indicators.remote_access_apps_mentioned
            or risk.red_flags
        )
        if has_signal:
            n_with_signal += 1
        if risk.red_flags:
            n_with_red_flag += 1

        risk_levels[risk.risk_level] = risk_levels.get(risk.risk_level, 0) + 1
        fraud_types[classification.fraud_type] = fraud_types.get(classification.fraud_type, 0) + 1
        confidences.append(classification.confidence)
        critique_concern_counts.append(len(critique.concerns))

        print(f"Row {i:>2} | category={row['category'][:28]:<28} | "
              f"signal={'Y' if has_signal else 'n'} | risk={risk.risk_level:<12} "
              f"({risk.risk_percentage:>5.1f}%) | fraud_type={classification.fraud_type:<22} "
              f"conf={classification.confidence:.2f} | critique_concerns={len(critique.concerns)}")

    print("\n--- Summary ---")
    print(f"Rows producing at least one extractable signal: {n_with_signal}/{len(rows)}")
    print(f"Rows triggering a payment-risk red flag:        {n_with_red_flag}/{len(rows)}")
    print(f"Risk-level distribution:   {risk_levels}")
    print(f"Fraud-type distribution:   {fraud_types}")
    print(f"Mean classification confidence: {sum(confidences) / len(confidences):.2f}")
    print(f"Mean self-critique concerns raised per row: {sum(critique_concern_counts) / len(critique_concern_counts):.1f}")


if __name__ == "__main__":
    main()
