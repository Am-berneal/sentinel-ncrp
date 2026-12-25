# 🔍 Review Notes

Written for whoever reviews this submission — mentor, judge, or future me
at hour 30 who's forgotten why something is the way it is. Organized to be
interrogated, not to reassure. Last updated: Day 1, after the
extraction/risk-scoring/blacklist/classification floor landed (44 tests
passing against synthetic + real-dataset fixtures).

## 🗂️ Index

| Section | What it's for |
|---|---|
| [✅ What's actually solid](#-whats-actually-solid) | The parts of this build with real, run evidence behind them |
| [⚖️ Decisions worth reviewing](#️-decisions-worth-reviewing) | 8 defensible trade-offs, each named instead of hidden as default behavior |
| [❓ Not verified yet](#-not-verified-yet) | "Haven't looked" vs. "looked and don't know," kept distinct on purpose |
| [📸 Bug found via a live screenshot](#-bug-found-via-a-live-screenshot-not-a-unit-test) | Two real UI bugs no unit test caught |
| [🧠 Frontend/API self-critique](#-frontendapi-self-critique-this-session) | The build argued against itself, the same way `self_critique.py` does |
| [🐛 Dedicated bug-hunt pass](#-dedicated-bug-hunt-pass--spec-gap-audit-follow-up-session) | 4 real bugs + 1 spec gap found and fixed in a dedicated adversarial pass |

---

## ✅ What's actually solid

- 44 tests pass, run against both self-written fixtures and 10 real rows
  from a public, Apache-2.0 NCRP-derived dataset — not just the former.
- Every bug found while building this was found by running the code
  against data, not by inspection, and is logged with the failing case
  that caught it (see `DECISIONS.md` and the comments in `classification.py`,
  `blacklist_check.py`).
- The LLM-failure fallback path is exercised by an actual test that
  simulates the failure (`test_llm_failure_falls_back_to_rule_based_without_crashing`),
  not just described as a plan.

## ⚖️ Decisions worth reviewing

These are calls I made, each defensible, each could reasonably have gone
another way. Flagging them as decisions rather than letting them look like
default behavior.

**At a glance:**

| # | Decision | Main cost accepted |
|---|---|---|
| 1 | No live external API calls (blacklist, WHOIS, LLM) in the demo path | Zero live-threat-intel coverage; blacklist can only ever say "New" for fresh infrastructure |
| 2 | Hand-rolled regex extraction instead of `iocextract`/`ioc-finder` | Narrower floor than an off-the-shelf tool |
| 3 | Hand-rolled `difflib` fuzzy-match instead of `dnstwist` | Same trade-off, plus `dnstwist`'s live DNS resolution would itself violate decision #1 |
| 4 | Rule-based classifier, LLM hook not wired to a real provider | The most "agentic" part of the brief is still hypothetical in the current codebase |
| 5 | First-match-wins category resolution, manually tuned keywords | Already produced the same bug twice; a third is plausible |
| 6 | Risk weights & confidence values are hand-chosen constants | Not derived from any labeled dataset or published I4C rubric |
| 7 | Platform-host denylist is a manually curated list | Host-string-based, not scheme/path-aware; misses un-added platforms |
| 8 | 10 synthetic + 10 real rows are the entire evidence base | Convenience samples, not statistically powered |

**In full:**

1. **No live calls to any external API (blacklist, WHOIS, LLM) in the demo
   path.** Chosen for demo-safety at a venue with unknown wifi. Cost: zero
   live-threat-intel coverage, and the blacklist module can only ever say
   "New" for genuinely fresh scam infrastructure — which, per the project's
   own research, is most of what NCRP sees close to real-time.
2. **Hand-rolled regex extraction instead of `iocextract`/`ioc-finder`.**
   Logged in `DECISIONS.md` as a conscious trade-off, not an oversight —
   but it's still true that the floor is narrower than an off-the-shelf
   tool would be, and "we built it ourselves" is not inherently a point in
   this submission's favor if a judge knows those tools exist.
3. **Hand-rolled `difflib` fuzzy-match instead of `dnstwist`.** Same
   trade-off, plus a real wrinkle: `dnstwist` does live DNS resolution by
   default, which would itself violate decision #1 if adopted without
   modification. Not a free swap even if time allows it later.
4. **Rule-based classifier with a pluggable LLM hook, LLM not actually
   wired to a real provider yet.** Reasonable sequencing for a solo
   24-36h build (floor before a paid/keyed dependency), but it means the
   most interesting part of "Agentic AI for Cyber Patrolling" — actual LLM
   reasoning — is still entirely hypothetical in the current codebase.
5. **First-match-wins category resolution, manually tuned keyword lists.**
   This already produced the same bug twice (generic KYC/payment-mechanism
   keywords winning over the actually-discriminative signal — see
   `classification.py` comments). A scored/voting approach, or just more
   categories of test data, would likely surface a third instance. Treated
   as a known fragility, not a closed issue.
6. **Risk-scoring weights and rule-based classification confidence values
   are hand-chosen constants**, not derived from any labeled dataset or
   published I4C rubric. The confidence cap (0.65) is itself just a number
   that felt appropriately humble, not a calibrated figure.
7. **Platform-host denylist (`fb.com`, `t.me`, etc.) is a manually curated
   list,** not a principled rule. It will miss platforms not yet added, and
   — more importantly — it will also strip out a scam hosted as a
   *subdomain or path* of a listed platform if one is ever found, since
   the check is currently host-string-based, not scheme/path-aware.
8. **Synthetic fixtures (10 rows) and a real-data sample (10 rows) are the
   entire evidence base** for all of the above. Both are convenience
   samples, not statistically powered, chosen for what they could surface
   quickly rather than for coverage.

## ❓ Not verified yet

Things stated or assumed earlier in this project that have not actually
been checked, separated from things that are simply unknown. Distinguishing
"haven't looked" from "looked and don't know" on purpose.

- **Whether the HF dataset's missing punctuation ("Vimeocom" instead of
  "Vimeo.com") is systematic** or an artifact of one row. One data point.
  Needs checking against a larger pull before the domain-regex design is
  trusted or changed on the strength of it.
- **Whether the HF dataset's text has already been PII-scrubbed/normalized**
  (the "ACCOUNT NUMBER", "TOTAL AMOUNT" literal placeholders in row 3
  suggest it has) **in a way that differs from what a live NCRP ingestion
  pipeline would actually hand this system.** If real inbound complaints
  carry raw digits where this sample carries placeholder words, the
  bank-account/IFSC regexes may perform differently than this fixture set
  suggests, in either direction.
- **Resolved (partially):** this is the **TN Police Hackathon**, organized
  by the Tamil Nadu Police Cyber Crime Wing — confirmed real and recurring
  (2022, 2024 editions found via news search). The two earlier guessed
  analogs (IndiaAI CyberGuard AI Hackathon, HAC'KP 2026) are not this
  event; that was flagged as open across three files for a while before
  actually being asked outright — see `DECISIONS.md`. **Still open:** no
  official 2026-edition rulebook, submission portal, or explicit
  data-access/code-freeze policy was found. Submission format, judging
  criteria, and real-data access assumptions remain unconfirmed — now a
  narrower gap (specific 2026 rules) rather than a wide one (which event
  entirely).
- **Whether `iocextract`/`ioc-finder` are licensed compatibly** with
  however this project is ultimately distributed. `dnstwist` and the HF
  dataset were checked (Apache-2.0 both); the IOC-extraction libraries
  were found and cited but their license terms were not actually read.
- **Whether a real cloud LLM call would return a `fraud_type` string that
  actually matches the `FRAUD_TYPES` taxonomy.** The only LLM path tested
  is a fake injected function built specifically to return a valid value
  (plus one deliberately invalid one). No real provider has been called.
- **Whether venue wifi will support any cloud LLM calls at all.** Can't be
  verified before arriving; this is why the fallback path exists, but the
  fallback's existence has not reduced this to a non-risk, just a
  contained one.
- **The 0.82 `difflib` similarity threshold's false-positive rate at
  scale.** Verified against exactly one hand-crafted case (`sbi-co.in` vs
  `sbi.co.in`). Untested against, for instance, how many of the ~125k real
  dataset domains (if domains were extracted from all of them) would cross
  that threshold against each other by coincidence.
- **Whether using a third-party dataset in the submission at all is
  permitted** by rules that were never confirmed (see above). Flagged
  here explicitly so it isn't forgotten once the rulebook question, if
  ever answered, turns out to matter.

## 📸 Bug found via a live screenshot, not a unit test

Took real Playwright screenshots of the running frontend against the real
FastAPI backend (for the README) and caught two live bugs neither `tsc`
nor the existing 47 tests had surfaced, because both only show up when
real pipeline output meets the real UI:

- **Confidence double-scaled to 5000%+ badges.** `api/main.py` was
  pre-multiplying `classification.confidence` by 100 before sending it,
  while the frontend (matching its own mock data) also multiplies by 100
  to render a percent. Fixed by keeping the API's `confidence` field a
  0-1 fraction, consistent with `classification.py`'s own `as_dict()` and
  every mock complaint.
- **A UPI id's PSP tail misread as an Instagram handle.** `scammer123@okaxis`
  produced a stray `okaxis` indicator chip because `_INSTAGRAM_RE` matched
  `@okaxis` starting mid-token, and the existing "not in upi_matches"
  guard compared that bare `@handle` against the *full* UPI string, so it
  never actually matched and never excluded it. Fixed with a negative
  lookbehind requiring the `@` not be preceded by an identifier character;
  regression tests added (`test_upi_tail_not_misread_as_handle`,
  `test_standalone_instagram_handle_still_detected`).

Neither bug was theoretical — both were visible, wrong, officer-facing
output. Flagging this as a point in favor of testing against a running
instance with real screenshots periodically, not relying on unit tests
and `tsc` alone to mean "it works."

## 🧠 Frontend/API self-critique (this session)

Argued against the build the same way `self_critique.py` argues against a
classification, rather than only listing what was completed:

- **Does the frontend actually prove the backend works, or just that mock
  data renders nicely?** Checked: `.env.local` points the frontend at
  `localhost:8000`, the FastAPI server was started for real, and
  `/api/complaints`, `/api/search`, `/api/audit-log`, and the `/confirm`
  POST were all hit with `curl` and returned real pipeline output (see
  `UNTESTED_CONDITIONS.md` for what still isn't covered by that check —
  no actual browser was opened against the running dev server).
- **Is the "new unique page" genuinely new, or a rename of something
  already in the original 15-page design-prompt list?** None of those 15
  pages covered inter-state fund-trail coordination; jurisdiction
  *assignment* was never proposed, so this is additive, not a relabeling.
- **Does the self-critique module practice what it preaches — could it be
  all-positive filler?** Checked: `test_self_critique.py` asserts a
  deliberately thin complaint *does* produce concerns and a deliberately
  well-corroborated one does *not* trigger the low-signal concern,
  so the two code paths are both exercised, not just the happy path.
- **Was "animations everywhere" actually satisfied, or just on 2-3 pages?**
  Spot-checked against the file list: every one of the 17 route
  components imports and uses `framer-motion` directly (Card/Badge/Button
  already wrap it, plus page-specific motion on top in Table rows,
  FraudRingGraph's SVG nodes/edges, LegalDocumentPreview's tab underline,
  JurisdictionFundTrail's staggered cards). Not independently verified
  visually in a browser — see `UNTESTED_CONDITIONS.md`.

## 🐛 Dedicated bug-hunt pass + spec-gap audit (follow-up session)

Asked explicitly to find bugs and find gaps against the spec, as a
separate pass from feature-building. Went file-by-file through every
Python module and the pages that consume their output, rather than
re-reading code I'd just written (which tends to confirm what you expect
to see). Four real bugs found, all now fixed with regression tests; one
substantive spec gap found and closed.

**Bugs found and fixed:**

1. **`risk_scoring.py` — `anonymous_fund_transfer`'s `applicable` condition
   was broader than its `triggered` condition.** It counted this flag's
   weight (13 pts) toward the risk-percentage denominator whenever a UPI
   id *or* a bank account was present, but the flag can only ever actually
   trigger when a bank account specifically is present. Net effect: any
   complaint with a UPI id but no bank account had its risk percentage
   silently diluted by a flag that could never fire for it. Fixed by
   narrowing `applicable` to match the real triggerable condition.
2. **`risk_scoring.py` — same bug class in `payment_domain_mismatch`.**
   `applicable` accepted domain + (upi_id OR bank_account), but `triggered`
   requires domain + upi_id specifically. A complaint with a domain and a
   bank account but no UPI id had this flag's weight (9 pts) wrongly
   counted toward the denominator. Fixed the same way.
3. **`jurisdiction.py` — the NOTIFY vs. INITIATE action selection counted
   the complainant's own home state as one of the "states involved."**
   `len(states_seen) > 1` escalated to the heavier
   `initiate_interstate_coordination` action whenever two IFSC codes were
   mentioned, even if one of them resolved back to the complainant's own
   state and only one state was genuinely "other." Fixed to count only
   `states_seen` entries that differ from `complainant_state`.
4. **`api/main.py` — every red flag's `weight` field was hard-coded to
   `0`** in the per-complaint API response (`{"flag": f, "weight": 0,
   "present": True}`), left over from before the live-config feature was
   wired in. `ComplaintDetail.tsx` sizes its animated risk-flag bars from
   this field (`points: f.weight`), so every red-flag bar on every
   complaint fetched from the live backend rendered at zero width — the
   one complaint that looked right in earlier screenshots was the
   hardcoded flagship demo case, which bypasses this field via its own
   scenario constants and so never exposed the bug. This also meant the
   Admin Settings weight sliders' effect was invisible on individual
   complaints even though the aggregate score was computed correctly.
   Fixed to read the live weight from `_runtime_weights`.

None of these four were caught by the 64 tests passing at the time,
because no test asserted the *specific* expected percentage/action/weight
value for the input combinations that exposed each bug — every existing
test checked "flag X is/isn't present" without checking what else was
silently counted alongside it. Four new regression tests were added that
assert exact expected values, not just presence/absence, specifically to
close that class of gap.

**Spec gap found and closed:** no Python code anywhere actually drafted
the Section 63 BSA evidence certificate or the Section 79(3)(b) takedown
notice from a complaint's own data — `LegalDocumentPreview.tsx` rendered
one fixed, hand-written demo narrative (`PRIMARY_CASE`/`LEGAL_DOC` from
`scenario.ts`) regardless of which complaint id was in the URL. For the
single flagship demo case this looked fine; for every other complaint it
silently showed someone else's UPI id, domain, and officer name as if
they were that complaint's own evidence — a serious correctness problem
for a document a human is meant to sign. Closed by building
`legal_documents.py` (pure templating, not an LLM call, so the legal
citation text stays fixed and auditable) plus a new
`/api/complaints/{id}/legal-documents` endpoint, and rewiring
`LegalDocumentPreview.tsx` to fetch and render the real per-complaint
draft. It honestly reports `can_draft_notice=False` with a stated reason
when a complaint has no domain to direct a takedown notice against,
rather than fabricating a recipient. The old fixed narrative is kept only
as the offline/degraded-mode fallback, consistent with every other
`safeFetch` call in this project.

**What this pass did not find a bug in, worth noting precisely because it
was checked rather than assumed:** `extractor.py`'s token-scanning DoS
guards, `blacklist_check.py`'s look-alike ordering, `fraud_ring.py`'s
union-find, `golden_hour.py`'s banding, and `self_critique.py`'s concern
logic were all re-read line-by-line against adversarial/edge-case inputs
and no further defect was found in any of them this pass.
