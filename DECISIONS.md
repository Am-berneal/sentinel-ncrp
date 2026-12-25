# 📜 Decision Log

Dated entries. Each one records a correction once it's found, not just the
original plan — so the reasoning is auditable, not just the current state.
Newest first.

## 🗂️ Index

| When | Entry | What it covers |
|---|---|---|
| Latest+1 | [Hardened after a hackathon-readiness self-review](#-2026-12-25-latest1--hardened-after-a-hackathon-readiness-self-review-cross-process-locking-part-b-wording-correction-login-page-logo-contrast) | Cross-process locking, Part B wording fix, login-logo contrast bug |
| Latest | [Legal documents rebuilt to match the real formats](#-2026-12-25-latest--legal-documents-rebuilt-to-match-the-real-section-63-bsa--section-793b-formats-not-an-invented-one) | Section 63 BSA / Section 79(3)(b) structure corrected against primary sources |
| Later | [Hackathon identity confirmed, rulebook still not found](#-2026-12-25-later--resolved-hackathon-identity-confirmed-rulebook-still-not-found) | Confirmed this is TN Police Hackathon, not a guessed analog |
| — | [Stop hardening the regex floor, redirect effort](#-2026-12-25--correction-stop-hardening-the-regex-floor-redirect-to-the-uncovered-layer) | Recognized reinventing existing OSS tools; redirected to classification + human verification |
| — | [React/TypeScript frontend + FastAPI backend](#️-reacttypescript-frontend--fastapi-backend-this-session) | Framework choices, new pipeline modules, jurisdiction-flagging scope |
| — | [Backend-driven detail boxes](#-backend-driven-detail-boxes-follow-up-session) | Every new UI box backed by a real endpoint, not mock numbers |
| — | [Bug-hunt pass + legal-document generation](#-bug-hunt-pass--legal-document-generation-follow-up-session) | Dedicated adversarial bug-hunt; `legal_documents.py` built |
| — | [Still open, deliberately not addressed](#️-still-open-deliberately-not-addressed-in-this-pass-see-untested_conditionsmd-for-full-detail) | Honest scope-out list |
| — | [Per-indicator AI feedback loop](#-per-indicator-ai-feedback-loop-2026-12-25-later-pass) | Confirm/reject logging, measured false-positive rate |

---

## ✅ 2026-12-25 (latest+1) — Hardened after a hackathon-readiness self-review: cross-process locking, Part B wording correction, login-page logo contrast

Asked directly "how will this stand in the hackathon" and answered honestly
with four risk areas, then went back and fixed what was fixable in this
environment rather than leaving them as talking points:

1. **Legal-document wording was resting on secondary commentary alone.**
   Re-checked against advocatekhoj.com's reproduction of the Schedule's own
   bare-act text (closer to primary than a law-firm blog) — it corroborates
   the Part A/B structure field-for-field. Also found a 2026 Supreme Court
   judgment (Pune Bar Association v. Union of India) that rejected the
   narrower reading that only a Section 79A-notified Examiner of Electronic
   Evidence may sign Part B — corrected `legal_documents.py`'s Part B
   placeholder, which had been narrower than what is actually settled law.
2. **The hash-chained audit log only had in-process thread-safety, not real
   cross-process safety**, despite `persistence.py`'s docstring claiming
   "local disk" durability as if that were the main risk. Added a real
   `fcntl.flock`-based cross-process lock and a test that spawns 5 actual OS
   subprocesses writing concurrently to prove nothing is lost or corrupted —
   not just asserted, verified by making the lock's absence fail the same
   test first.
3. **The login-page and top-bar logo was nearly invisible** — the shield
   outline and "SENTINEL" wordmark are dark navy, rendered on the page's own
   dark-navy background, so only the gold swoosh showed. This was a real
   contrast bug, not a style nitpick (confirmed via screenshot: wordmark
   essentially unreadable). Generated a white-wordmark variant
   (`sentinel-ncrp-logo-light.webp`, navy pixels in the original recolored to
   white, gold swoosh left untouched, transparency preserved) for use only on
   dark surfaces (login page, top nav bar); the light-background usage
   (About/Transparency page) keeps the original navy logo, which is correct
   there.
4. **Breadth-of-polish and live-LLM/website-capture-never-run-for-real risks
   are not fixable inside this sandbox** (no general internet egress, and
   polishing all 17 pages to the same depth as the flagship ones is a larger
   effort than a single pass) — stated plainly rather than papered over, in
   `UNTESTED_CONDITIONS.md`.

## 📑 2026-12-25 (latest) — Legal documents rebuilt to match the real Section 63 BSA / Section 79(3)(b) formats, not an invented one

**What was found:** `legal_documents.py` (added earlier the same day) drafted a
single flat "certificate" with one signature line and a generic takedown
"notice." Neither matched the actual official structure, which had not been
checked against a real source — it was inferred from the section numbers
alone.

**What research showed (WebSearch + WebFetch, Taxmann's Section 63 BSA
Certificate explainer, corroborated by advocatekhoj.com's reproduction of the
BSA Schedule itself):** the Section 63(4)(c) certificate is a **two-part
Schedule**. Part A is filled and signed by the declarant responsible for the
device/record and includes a lawful-control / regularly-used / working-properly
statement. Part B is filled and signed separately by a cyber-forensics expert
and must **not** repeat that statement — it only confirms the hash. Two people
sign two different documents; a single merged "Certifying Officer" block is
legally incomplete.

Separately, MeitY's own public guidance (Secretary S. Krishnan, via
negd.gov.in) explicitly warns against phrasing a Section 79(3)(b) item like a
Section 69A blocking order — it is a **reasoned intimation**. The 2025
amendment to IT Rule 3(1)(d) (effective 15 Nov 2025, per Nishith Desai
Associates) restricts who may issue one to specified officer ranks, requires a
recorded reason (not just the section cited), and industry commentary cites a
**3-hour compliance window** from actual knowledge (down from the general
36-hour standard).

**What changed:** `legal_documents.py` rewritten so `EvidenceCertificate` holds
`part_a`/`part_b` (each with its own statement, hash, and signature block
placeholder), and `TakedownNotice` gained `issuing_officer_rank_placeholder`,
`stated_reason`, and `compliance_window`. `tests/test_legal_documents.py`
rewritten to assert the two-signature structure and the reasoned-intimation
framing directly, not just "a document got produced."

## 🏆 2026-12-25 (later) — Resolved: hackathon identity confirmed, rulebook still not found

Flagged as open three separate times (`REVIEW_NOTES.md`, `UNTESTED_CONDITIONS.md`)
and never pressed for an answer until directly asked. Answer: this is the
**TN Police Hackathon**, organized by the Tamil Nadu Police Cyber Crime
Wing — a real, recurring, in-person event (2022 and 2024 editions
confirmed via news search, both 2-day format, prize money, hundreds to
thousands of participants). This supersedes the two earlier guessed
analogs (IndiaAI CyberGuard AI Hackathon, HAC'KP 2026/Kerala Police
Cyberdome) — neither of those is this event.

**Still not found:** an official 2026-edition rulebook, submission
portal, or explicit data-access/code-freeze policy. Earlier research on
IndiaAI CyberGuard found a specific, citable rule (edits after final
submission cause disqualification); nothing equivalent has surfaced for
TN Police Hackathon 2026 specifically. This is now a narrower, more
honest gap than "which hackathon is this" — it's "what exactly are this
specific event's submission rules" — and should be chased directly
(official TN Police / Cyber Crime Wing channels) rather than inferred
from how other states' hackathons tend to run theirs.

## 🔀 2026-12-25 — Correction: stop hardening the regex floor, redirect to the uncovered layer

**What was found:** `extractor.py`'s indicator extraction and
`blacklist_check.py`'s fuzzy look-alike matching are narrower, less
battle-tested reimplementations of existing, actively maintained open-source
tools:
- `ioc-finder` / `iocextract` already parse URLs, domains, emails, defanged
  indicators (`hxxps://`, `[.]`) from free text.
- `dnstwist` / `urlcrazy` already do typosquat/look-alike domain detection
  with ~15 permutation techniques (character substitution, homoglyphs,
  subdomain tricks), versus this project's single `difflib` ratio cutoff.

This was surfaced, then — on the first pass — treated as a note for later
rather than acted on. That's the mistake being corrected here: continuing to
add keyword patterns and regex cases to `extractor.py` (as was just done, for
the payment-mode/remote-access weak-signal layer) was starting to be
"shipping something redundant" one feature at a time, each increment
individually reasonable, cumulatively a slower reinvention of tools that
already exist.

**Decision:** The floor stops here, deliberately under-polished rather than
over-invested. It is good enough to demo (30 tests passing, verified against
both synthetic and real-dataset fixtures) and not worth more hours against a
24-36h solo clock. `dnstwist` is not a drop-in swap regardless -- it performs
live DNS resolution by default, which conflicts with the project's own
no-live-calls-during-judging rule, so adopting it needs an offline-only
invocation mode, not just a pip install. That integration is explicitly
deferred, not silently dropped: logged here so it doesn't quietly disappear.

**What effort moves to instead:** the piece that is genuinely uncovered and
was previously at zero progress -- fraud-type classification and the
mandatory human-verification step. Unlike the extraction/correlation layer,
there is no existing tool that does this hackathon's specific job (spec
section k's fraud-type taxonomy + section (l)'s human-verification gate +
section (h)'s AI-explanation requirement). This is where the "agentic AI"
the brief is titled after actually has to live, and until now it did not
exist in this project at all. Building it next.

## ⚛️ React/TypeScript frontend + FastAPI backend (this session)

**Decision: React + TypeScript only, no shipped HTML.** The initial design
mockups were 14 pages of static HTML/Tailwind-CDN files. Those exports were
read for their real copy, markup patterns, and the design-system doc's
tokens, then discarded as a build artifact -- every page was rewritten as
a typed React component. The HTML files are reference material, not part
of the shipped prototype, per explicit instruction.

**Decision: Python stays the pipeline, FastAPI is only a JSON wrapper.**
`api/main.py` imports `extractor.py` / `risk_scoring.py` /
`blacklist_check.py` / `classification.py` directly -- it does not
reimplement any detection logic in TypeScript. Three new Python modules
were added this session, not duplicated frontend-side: `self_critique.py`
(the adversarial second pass promised in PROTOTYPE_UNIQUES.md item 2, not
built until now), `fraud_ring.py` (the cross-batch correlation from item
3, also not built until now), and `jurisdiction.py` (see below). All three
have their own test files and pass alongside the original 47 tests.

**Decision: the new "unique page" is jurisdiction/fund-trail flagging, not
jurisdiction assignment.** Research (see UNTESTED_CONDITIONS.md) found
NCRP already auto-assigns investigating jurisdiction from the
complainant's address -- building that would have been redundant and
would have signaled not having checked. The real, citable gap is
inter-state fund-trail coordination once mule-account layering crosses a
state line (Rajya Sabha reply, multi-state investigation cost reporting).
`jurisdiction.py` flags that instead, using a small demo-only IFSC-prefix
lookup (documented in that file as not a general-purpose resolver).

**Decision: Sahyog-compatible export, scoped to format only.** Research
surfaced real, ongoing litigation around the MHA/I4C Sahyog portal
(lacking statutory backing, no appeal mechanism, X Corp's challenge before
the Karnataka High Court). The export feature on the Legal Document
Preview page is deliberately worded, in both languages, to claim only
field-format compatibility with what nodal officers already submit
themselves -- never submission automation, consistent with the project's
human-in-the-loop stance throughout.

**Decision: `components/` sticker-sheet folder referenced in the design
doc but absent from the export.** Rather than stopping to ask the
user to locate it, Badge/Button/Card/Table were built directly from the
patterns visible in `officer_login/code.html`'s markup and the design
doc's written component list.

## 🔌 Backend-driven detail boxes (follow-up session)

**Decision: new boxes had to be backed by a real endpoint, not styled
mock numbers.** Every new UI box added this session (Golden-Hour window,
Risk-Scoring Configuration, Batch Urgency Snapshot, Fund-Layering
Velocity, Input Safety Guards) reads from a new or extended FastAPI
endpoint (`/api/config`, `/api/config/weights`, `/api/stats/overview`,
`golden_hour` on each complaint), each wrapping a real computation or a
real existing constant (`RED_FLAG_WEIGHTS`, `LOOKALIKE_SIMILARITY_THRESHOLD`,
`MAX_COMPLAINT_TEXT_LENGTH`) — not new invented numbers with no source.

**Decision: `golden_hour.py`'s "1930 Golden Hour" framing is a publicized
operating threshold, not a trained prediction.** Confirmed via multiple
independent news sources (Mumbai Police 1930 cell, Hyderabad/Telangana
cyber cell, West Bengal advisory) citing a 70-80% fund-freeze success
rate within the first hour of a fraud, dropping to 15-20% beyond it, and
some cells describing the effective window as closer to 15-30 minutes
once mule-layering starts. This is reported as a likelihood band from
public reporting, explicitly not a per-case guarantee — flagged in
UNTESTED_CONDITIONS.md.

**Decision: Admin Settings' weight sliders mutate the actual
`risk_scoring.RED_FLAG_WEIGHTS` dict object (not a copy).** Verified by
hand (`curl`) that changing a weight via `/api/config/weights` measurably
changes a real complaint's risk score on the next request — this was a
deliberate choice to make the spec's "configurable by the Cyber Crime
Wing" requirement a real, live control rather than a read-only display
that looks configurable but isn't.

## 🐛 Bug-hunt pass + legal-document generation (follow-up session)

Decided to treat "find bugs" and "find spec gaps" as a dedicated pass
distinct from feature work, re-reading every pipeline module against
adversarial/edge-case inputs rather than only the inputs used while
originally building it. Four real bugs fixed (two scoring-dilution bugs
in `risk_scoring.py`, one over-escalation bug in `jurisdiction.py`, one
hard-coded-zero display bug in `api/main.py`) — see `REVIEW_NOTES.md` for
the full writeup of each, since the "why" for each is long enough that
duplicating it here would drift out of sync.

Decided to build `legal_documents.py` as the fix for the single most
significant spec gap found: nothing previously drafted the Section 63 BSA
certificate or Section 79(3)(b) takedown notice from a complaint's own
data at all. Built as pure string templating against each complaint's own
extracted indicators, not an LLM call — the legal citation text must stay
fixed and auditable, and an LLM call here would reintroduce exactly the
"was this actually checked or just assumed" risk this project has spent
the most effort guarding against elsewhere (see PROTOTYPE_UNIQUES.md item
1 on why the correct citation mattered this much in the first place).
Decided the takedown-notice drafter must honestly refuse (not fabricate a
recipient) when a complaint has no domain at all, since a notice has
nothing to direct a takedown against in that case.

## ⚠️ Still open, deliberately not addressed in this pass (see UNTESTED_CONDITIONS.md for full detail)

- The evidence-storage/local-database layer (spec: "stored locally with
  integrity and access controls") — still in-memory only.
- The website/payment-content analysis + screenshot-capture module (spec
  sections d/g) — `WebsiteEvidenceCapture.tsx` is still UI-only; no
  backend fetches or screenshots a suspect site.
- An actual autonomous agentic loop (something deciding what to
  investigate next, not just classifying one static input) — this
  project's "agentic" behavior is the self-critique pass and fraud-ring
  correlation, both genuinely useful but neither is an autonomous
  planner. Flagged, not disguised, as the honest limit of what a
  24-36 hour build can responsibly ship.
- Real cloud LLM integration and periodic domain monitoring remain
  correctly out of scope per the original build-priority decision.

## 📏 Per-indicator AI feedback loop (2026-12-25, later pass)

**Decision: log every individual confirm/reject click, not just the final
sign-off.** `CaseAnalysisSignOff.tsx` already let an officer confirm or
reject each AI-suggested indicator one by one, but only the final
"sign off" action ever reached the backend -- each individual disposition
was local React state only, discarded the moment the page was left. Added
`POST /api/complaints/{id}/indicators/verify`, called on every confirm/
reject click, logging `"AI Indicator Confirmed"` or `"AI Indicator
Rejected (False Positive)"` to the same hash-chained audit log. A rejected
indicator is a real, measured AI false positive, not a cosmetic UI state.

**Decision: surface the rejection rate as a real computed number, with an
honest "not enough data yet" state, not a demo illustration.**
`_compute_ai_feedback_stats()` in `api/main.py` counts confirmations and
rejections from the audit log and returns `false_positive_rate_pct` --
explicitly `None`, not `0.0`, when there have been zero dispositions
logged yet, since "no data" and "zero false positives" are different
claims and conflating them would be the more dangerous (over-confident)
error. Surfaced on System Health as the "AI Accuracy Feedback Loop" card.
Rationale: a Cyber Crime Wing evaluating whether to trust this system's
indicator suggestions needs an honest, falsifiable number for that, not
an "AI-Suggested · Unverified" badge alone -- the badge says a human must
check; this metric tells you, over time, how often the human actually
disagreed.
