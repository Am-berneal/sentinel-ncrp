# 🗃️ Fixture Provenance

Every file in this folder is either hand-written synthetic data (clearly marked as such everywhere it's used) or taken verbatim from a real, licensed, public source — never a blend of the two passed off as one thing. See the main [README's Results on Real Complaint Data](../README.md#results-on-real-complaint-data) section for what the real-dataset sample actually produces when run through the pipeline.

| File | Type | Rows | Purpose |
|---|---|---|---|
| 🧪 [`sample_complaints.csv`](sample_complaints.csv) | Synthetic | 10 | Clean, hand-written English, shaped to exercise each extractor/scoring code path. Good for regression-testing the code's own logic — **not** evidence the system works on real complaint text. |
| 🚫 [`blacklist_seed.csv`](blacklist_seed.csv) | Synthetic | 6 | Local intelligence table (known-bad and trusted domains) written by hand for the look-alike/typosquat demo. |
| 📡 [`real_dataset_sample.csv`](real_dataset_sample.csv) | Real | 10 | Taken verbatim from [Dev523/Crime-Reports-Dataset](https://huggingface.co/datasets/Dev523/Crime-Reports-Dataset) on Hugging Face (Apache-2.0, ~125k rows total, appears derived from the real I4C/NCRP dataset released during the CyberGuard AI Hackathon). |

## 📡 Why `real_dataset_sample.csv` exists

Pulled specifically to stress-test the extractor against real complaint grammar: run-on sentences, no punctuation, bank names spelled as prose instead of structured fields, no formal UPI-handle format in several cases. This surfaced real gaps — see [`tests/test_realistic_data.py`](../tests/test_realistic_data.py) for what currently fails, documented as a known limitation rather than silently passing a weakened assertion. Reproduce the full finding with one command:

```bash
python run_real_dataset_report.py
```

## ⚠️ Known constraint

This sandbox has no outbound network path to Hugging Face's file storage, so only these 10 rows — already vendored into this repo — could be pulled in here, not the full ~125k-row dataset. Treat any number computed from this sample as a documented finding on 10 rows, not a statistically representative benchmark; re-running the same script against the full `train.csv`/`test.csv` from the dataset's own repo, somewhere with normal internet access, is the natural next step.
