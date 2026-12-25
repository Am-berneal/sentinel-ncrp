# Fixture provenance

- `sample_complaints.csv` -- synthetic, written by hand for this project. Clean
  English, shaped to exercise each extractor/scoring code path. Useful for
  regression testing the code's own logic, but **not evidence the system
  works on real complaint text** -- see below.
- `blacklist_seed.csv` -- synthetic local intelligence table, written by hand.
- `real_dataset_sample.csv` -- 10 rows taken verbatim from the
  [Dev523/Crime-Reports-Dataset](https://huggingface.co/datasets/Dev523/Crime-Reports-Dataset)
  on Hugging Face (Apache-2.0 license, ~125k rows, appears to be derived from
  the real I4C/NCRP dataset released during the CyberGuard AI Hackathon).
  Pulled specifically to stress-test the extractor against real complaint
  grammar: run-on sentences, no punctuation, bank names spelled as prose
  instead of structured fields, no formal UPI-handle format in several cases.
  This surfaced real gaps -- see `tests/test_realistic_data.py` for what
  currently fails and is left as a documented, known limitation rather than
  silently passing a weakened assertion.
