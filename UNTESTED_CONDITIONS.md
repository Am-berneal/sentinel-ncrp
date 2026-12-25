# ⚠️ Untested Conditions

Named explicitly so a reviewer doesn't have to find them. Not "more testing
would help" in general — each line is a specific condition this project has
not run under, grouped by why it hasn't.

## 🗂️ Index

| Category | Covers |
|---|---|
| [🆕 UI/UX + legal-document + persistence pass](#-added-2026-12-25-uiux--legal-document--persistence-pass) | Live website capture, BSA/Section 79 wording corroboration, cross-process locking |
| [🏗️ Infrastructure / environment](#️-infrastructure--environment) | No cluster/multi-process run, no venue-machine test, no real LLM call, no load testing |
| [📊 Data](#-data) | Only 10 real rows, no non-English complaint text, no adversarial CSV test |
| [🔒 Security / robustness](#-security--robustness) | DoS audit status, blacklist scaling, no fuzzing, no homoglyph test |
| [📦 Version / dependency assumptions](#-version--dependency-assumptions) | Python-version portability, third-party license verification |
| [🚫 Not built yet, so untestable](#-not-built-yet-so-untestable-by-definition) | Evidence-storage layer, website-capture module, autonomous agentic loop |
| [🖥️ Frontend / API build](#️-frontend--api-build-this-session--flagged-not-yet-verified) | Tamil translation review, IFSC demo table scope, in-memory state, cross-browser testing |

---

## 🆕 Added 2026-12-25 (UI/UX + legal-document + persistence pass)

- **`website_evidence.py`'s live-capture path has never run against a real,
  reachable domain.** This sandbox's egress proxy blocks arbitrary-domain
  DNS/HTTP outright (confirmed: `socket.gethostbyname('example.com')` raises
  `gaierror`), so every test and every live screenshot in this session
  exercised only the honest-failure path (`capture_succeeded=False`, a real
  `error` string). The success path (HEAD request parses, TLS cert reads,
  redirect chain follows) is implemented but has only been read-reviewed, not
  run end-to-end.
- **The Section 63/79(3)(b) document wording is corroborated by two
  independent sources** (Taxmann's explainer plus advocatekhoj.com's
  reproduction of the Schedule's own bare-act text) and a 2026 Supreme Court
  case note (Pune Bar Association v. Union of India, on who may sign Part B),
  but still not the gazette PDF of the Adhiniyam/amended Rules read
  first-hand by us. Treat the field names and structure as "corroborated by
  a bare-acts source, not independently read from the gazette" — a sensible
  final check if a judge with the bare act open wants to compare line by
  line, but no longer resting on commentary alone.
- **The hash-chained audit log and confirmed-state store (`persistence.py`)
  now use a real cross-process lock (`fcntl.flock` on a sibling `.lock`
  file), not just the in-process `threading.Lock()` that was there before.**
  Verified two ways: (1) a direct test that a second process's `flock` call
  genuinely blocks until the first releases, and (2) a pytest
  (`test_concurrent_appends_from_separate_processes_are_not_lost`) that
  spawns 5 real OS subprocesses each appending 8 entries to the same file
  concurrently and confirms all 40 land with an intact chain. This is
  POSIX-only (`fcntl`); on Windows it degrades to the old in-process-only
  behavior with a one-time warning, which is still an open gap there.

## 🏗️ Infrastructure / environment

- **No live cluster or multi-process deployment of any kind.** Everything
  has run as single-process `pytest`/`python demo.py` on one sandbox
  container (2 CPU cores, no GPU, this specific session only).
- **No test on the actual venue machine or a teammate's machine.** Python
  version here is 3.13.18. There is no `requirements.txt` or
  `pyproject.toml` pinning dependency versions at all yet — if the venue
  laptop has a different Python (the earlier `whoisdomain` research found
  that dependency alone needs >=3.10) or a different `pytest`, behavior is
  unverified, not just "probably fine."
- **No test of actual venue network conditions** — wifi reliability,
  firewall/proxy behavior, whether a cloud LLM API is reachable at all from
  that network. Can't be tested before arriving; this is why the
  rule-based fallback exists, not evidence the fallback won't be needed.
- **No real cloud LLM provider has ever been called.** The only LLM path
  exercised is a fake injected function in `test_classification.py` built
  to return a valid value, plus one built to raise an exception and one
  built to return an invalid category. Whether a real provider's response
  shape matches what `classify_fraud_type` expects is unverified.
- **No concurrency or load testing.** Never run against more than 10
  records in a single pass. No timing measurement exists for what "daily
  NCRP ingestion volume" would mean for this pipeline's throughput.

## 📊 Data

- **No real, unredacted NCRP production data.** The only "real" data used
  is 10 rows from a public, Apache-2.0 HF dataset that appears to already
  be scrubbed/placeholder-normalized (literal "ACCOUNT NUMBER", "TOTAL
  AMOUNT" strings in place of real digits in at least one row) — not
  confirmed to resemble whatever a live ingestion pipeline would actually
  receive.
- **Only 10 real-data rows total, out of a dataset of ~125,000.** Not a
  statistically powered sample. Any claim about "real-world accuracy"
  beyond these specific 10 rows is unsupported.
- **No non-English, non-Hinglish complaint text tested at all** — no
  Devanagari, Tamil, or other-script complaints, despite NCRP being a
  national Indian portal. The Hinglish gap was found and partially
  addressed; other-script input is untested in either direction (not known
  to work, not known to fail).
- **No test of complaint text at or near the real dataset's own observed
  maximum length (~1.52k characters)** specifically — only synthetic short
  text and adversarially huge text (for the DoS check below). The
  realistic "long but legitimate" middle case is untested.
- **No test of malformed/adversarial CSV input** — empty fields, extra
  commas inside unescaped text, non-UTF-8 encoding, byte-order marks.
  `csv.DictReader` is trusted to handle this correctly; not verified
  against anything but the clean fixture files this project wrote itself.
- **No test against multiple frauds/domains bundled in one complaint**
  beyond what's in the 10 synthetic + 10 real fixture rows — real
  complaints describing an entire fraud chain (multiple sites, multiple
  payment attempts) are not represented.

## 🔒 Security / robustness

- **A real denial-of-service vulnerability was found and fixed during this
  session** (quadratic backtracking in three regexes under adversarial
  input — see `tests/test_dos_safety.py` for the specifics and the fix).
  **Update:** every compiled regex in `extractor.py` (all 11 of them) has
  since been individually audited against six adversarial payload families
  (own-character-class runs, digits, uppercase, dots, `@`-only, mixed) at
  6,000 characters raw/unmitigated. No pattern beyond the three already
  fixed showed slowdown past 10ms; the three fixed ones were re-confirmed
  vulnerable raw and confirmed fast (<1ms) through the actual
  `extract_indicators` pipeline across the same six families. This closes
  most of the earlier "not exhaustive" caveat for `extractor.py`
  specifically — it does **not** cover `blacklist_check.py`'s `difflib`
  usage or `classification.py`'s keyword scans against the same kind of
  adversarial-input audit (their failure mode would be different — scaling
  with blacklist size / text length, not regex backtracking — see below).
- **Blacklist-correlation scaling was measured, not previously known at
  all:** `check_domain` averages ~0.03ms at 100 entries, ~3.8ms at 20,000
  entries (roughly linear, from `difflib.get_close_matches` scanning every
  known-bad/whitelisted domain per call). Not alarming at these sizes, but
  at a production-scale blacklist and a large daily batch, this is real
  cumulative latency that was previously just unestimated.
- **Still not fuzzed:** no property-based/randomized fuzzer (`hypothesis`
  or similar) has been run — the adversarial payloads above were
  hand-constructed to target specific suspected failure shapes, not
  generated to explore the input space broadly.
- **No test of Unicode homoglyph/IDN domain attacks** (Cyrillic
  look-alike characters, punycode) despite the spec explicitly naming
  "similar/look-alike domains" as in scope. The `difflib`-based fuzzy
  matcher operates on the literal string only and does not normalize or
  detect homoglyphs at all.
- **The 0.82 `difflib` similarity threshold's false-positive rate is
  unmeasured.** Verified against exactly one hand-built case
  (`sbi-co.in` vs `sbi.co.in`). Not tested against a larger domain corpus
  to see how often two *unrelated* legitimate domains cross that
  threshold by coincidence.

## 📦 Version / dependency assumptions

- **Fixed:** `requirements.txt` now pins `pytest==9.1.1`, the actual
  version this was built and tested against (Python 3.13.18). Previously
  nothing in the repo recorded this at all.
- **Still unverified:** whether this behaves identically on a different
  Python version. Python's `re` module backtracking behavior (relevant
  specifically to the DoS fix above) is assumed, not confirmed, stable
  across versions — this sandbox is 3.13.18 only; not run against 3.10 or
  3.11, which is the floor a real dependency (`whoisdomain`, researched
  earlier) would require if added.
- **`iocextract`/`ioc-finder`/`dnstwist` licenses were found and cited
  (Apache-2.0 confirmed for `dnstwist` and the HF dataset) but not all
  read in full** — not integrated, so this doesn't block anything today,
  but would need verifying before actually adopting them.

## 🚫 Not built yet, so untestable by definition

- The evidence-storage/local-database layer (spec requirement: "evidence
  stored locally with integrity and access controls") does not exist, so
  nothing about persistence, concurrent write access, or integrity
  checking has been or could have been tested.
- The website/payment-content analysis and screenshot-capture module
  (spec sections d/g) does not exist yet — no test of real website
  fetching, failure-state handling (CAPTCHA, geo-block, domain expired,
  etc.), or evidence capture.
- The actual agentic reasoning loop — something deciding what to
  investigate next rather than classifying one static input — does not
  exist, so there is nothing to test here at all yet.

## 🖥️ Frontend / API build (this session) — flagged, not yet verified

- **Tamil UI strings in `frontend/src/i18n/dictionary.ts` are the
  assistant's own translations, not reviewed by a native/professional
  Tamil speaker or a TN Police officer.** Every EN/TA pair should be
  checked before any real demo in front of Tamil-speaking judges — a
  wrong register or an awkward literal translation here is a visible,
  easily-checked credibility gap, the same category of risk flagged
  earlier in this file for the website/content layer.
- **`jurisdiction.py`'s IFSC-to-state lookup is a 5-entry demo table
  covering only the bank codes present in this project's own fixture
  data** (see that file's module docstring). It is not a general IFSC
  resolver and will silently return "no crossing detected" for any bank
  code outside that table — this is a known, documented gap, not an
  oversight, but it means the Jurisdiction page's output is only
  meaningful against the demo dataset, not arbitrary real complaints.
- **`golden_hour.py`'s likelihood bands (70-80%, 15-20%, etc.) are quoted
  from public news/police statements about the 1930 helpline's aggregate
  track record, not a model trained on this project's own outcome data.**
  It tells an officer which publicly-reported band a complaint currently
  falls in, not that complaint's actual probability of fund recovery —
  that distinction should be stated verbally in any demo, not implied by
  the badge's confidence-looking styling.
- **`api/main.py` holds all state in process memory** (audit log,
  officer confirmations) — nothing persists across a server restart.
  Acceptable for a hackathon demo; not acceptable as-is for the
  evidence-storage requirement noted above.
- **No LLM is wired into `classification.py` from the API layer** —
  `classify_fraud_type` is always called with `llm_call=None`, so every
  classification currently takes the rule-based fallback path. The
  System Health page's "rule-based vs LLM mix" chart uses the original
  design mockup's illustrative demo numbers, not numbers derived from this backend,
  which currently always reports 100% rule-based. This divergence is
  real and should be called out verbally in a demo, not glossed over.
- **Frontend build has not been tested on a clean machine** — only
  verified via `npm run build` + `tsc -b` in this sandbox (Node v22,
  npm 10). Not verified on the hackathon venue's actual machine/Node
  version.
- **Cross-browser/cross-device testing has not been done at all** — the
  frontend has only been typechecked and built, never opened in an
  actual browser in this session; no visual verification that spacing,
  motion, or the bilingual layout actually render as intended.
