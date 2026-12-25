# Project identity

**Name:** Project SENTINEL-NCRP — *"Sentinel"* for the triage/watch
posture, *NCRP* named directly after the portal this reads from, so a
judge knows what it does from the name alone without a tagline.

**Logo:** finalized, saved at `branding/sentinel-ncrp-logo.webp` — a
navy shield with a gold scan-ring arc, wordmark in navy with "-NCRP" in
gold (a white-wordmark variant, `frontend/src/assets/sentinel-ncrp-logo-light.webp`,
is used wherever the mark sits on a dark background, e.g. the login
page and top nav bar). No real emblem, crest, or insignia elements. Use
these exact files (not a re-generation) for every deck, demo screen,
and printed material so the mark stays consistent.

**Built for:** TN Police Hackathon 2026 (Tamil Nadu Police Cyber Crime
Wing), in response to the "Agentic AI for Cyber Patrolling & Digital
Intelligence" problem statement. State this on the title slide, the
login screen footer, and the repo README — a submission that doesn't
visibly name the hackathon it was built for reads as generic/reused.

**One-line description:** A locally-deployable agentic AI co-pilot that
reads raw NCRP cyber-complaint text, extracts indicators, scores payment
and domain risk, cross-links fraud rings across a whole day's batch, and
hands an officer a legally-citable Section 63 BSA evidence package and a
draft takedown notice — never an auto-filed decision, always a reviewable
one.

**What it is not:** not a classifier bolted onto a dashboard, not a
chatbot wrapper over an LLM, and not a tool that claims to automate the
officer's judgment call away. Every output is a draft for a human to
confirm, reject, or escalate, which is both the spec's mandatory
requirement and the actual honest limit of what regex + rules + an
optional LLM can responsibly decide on its own against real victims'
cases.

---

# What makes this prototype actually different

Not a features list. Each item below names the specific gap it fills and
the evidence that the gap is real — either something found during this
project's own research, or something confirmed in this session rather
than assumed. Ranked by build priority against the remaining clock, not
by how impressive it sounds.

---

## Tier 1 — build these (highest differentiation per hour of effort)

### 1. A legally correct evidence certificate, not a generic hash log

Every competing prototype in this space will say "we hash the screenshot
for integrity." That's necessary but not sufficient — a hash with no
certificate is not admissible in an Indian court. Checked just now, not
assumed: electronic evidence in India is governed by Section 63 of the Bharatiya Sakshya Adhiniyam, 2023 (BSA), which replaced Section 65B of the Indian Evidence Act, 1872, effective 1 July 2024. Section 63(4) of the BSA requires a certificate to accompany an electronic record each time it is offered for admission. (Cross-checked across multiple Indian legal-analysis sources, December 2026 -- see chat for citations.)

**Build:** alongside every evidence artifact (screenshot, extracted
indicator set, risk score breakdown), auto-generate a Section 63(4)
BSA-format certificate (device identification, hash, timestamp, person
responsible, the standard certifying language) as a signable PDF/DOCX
stub. Not legal advice, not actually signed by this system — but a
judge-facing demo that says "generates the actual certificate format
Tamil Nadu courts require, current law, not the repealed section most
teams would cite from outdated references" is an immediate, checkable,
hard-to-fake credibility signal. Almost no hackathon team will have
checked this is Section 63 now, not 65B — a wrong citation here would
have been actively embarrassing in front of police/legal evaluators.

### 2. The self-critique loop, as an actual agent — not a demo trick

This entire build process ran on one discipline: find the bug by running
it, argue against your own conclusion, check the evidence before trusting
it. That discipline is directly implementable as a second agent pass, and
it is the most defensible answer to "where's the agentic AI" that this
project can give.

**Build:** after `classify_fraud_type` produces a result, run a second
LLM/rule-based pass whose only job is adversarial: "what would make this
classification wrong — wrong category, missing a disambiguating fact,
over-confident given the evidence present?" Surface its objections
alongside the primary classification, not instead of it, before the
record reaches the human reviewer. This directly operationalizes the
spec's own human-verification requirement — it doesn't replace the
human, it hands them a sharper question instead of a bare label. No
competing prototype pitches "the AI doubts itself before a human has to,"
and this project has concrete proof-of-concept for the discipline already
(every bug found in this build happened this exact way).

### 3. Cross-complaint fraud-ring correlation, not just per-complaint scoring

Spec section (m) already asks for infra clustering; almost every
competing prototype will build it as "check if domain A and domain B
share an IP" and stop there. The actually valuable version, and the one
that matches what TAU is described as doing at national scale
(TAU, the I4C blacklisting/blocking vertical researched earlier, is described as proactively identifying and facilitating the blocking of SIM cards, IMEI devices, bank accounts, UPI IDs, websites/URLs, and malicious mobile apps), is correlating *across the whole daily batch*, not within one complaint.

**Build:** a lightweight graph over the day's complaints — nodes are
complaints, edges are shared UPI IDs / phone numbers / domains / bank
accounts — and surface connected components above size 1 as "likely same
fraud ring, N complaints, shared indicators: X." Demoable cheaply: 3-4
synthetic complaints sharing one UPI ID across different "districts,"
shown as one campaign instead of three isolated low-priority tickets.
This is the single highest-leverage demo moment available — it turns
individually unremarkable complaints into a visibly higher-value
intelligence product, live, in front of judges.

### 4. Triage by escalation priority, not just a risk percentage

Spec requires human verification on everything, which most teams will
build as "a list with a risk score column, sorted descending." For an
actual Cyber Crime Wing drowning in daily complaint volume, a sorted list
is not triage — it's just a longer list.

**Build:** three explicit states, not a continuum: `escalate_now`
(high-confidence fraud ring member, or a known-blacklisted domain with
payment red flags), `queue_for_review` (signal present, not urgent),
`insufficient_signal` (explicitly not "benign" — see the existing rule in
`classification.py` — just not enough to act on yet). This is a cheap
restructuring of data already computed, but it's the difference between
"here's a dashboard" and "here's what your team should look at in the
next hour," which is what a Cyber Crime Wing officer actually judging
this would recognize as useful rather than decorative.

### 5. Officer login + role-based sign-off, wired into the evidence certificate

Most hackathon demos skip login entirely ("just open the dashboard").
Real NCRP/I4C tooling is never anonymous — every action against a
citizen's complaint is attributable to a specific officer, which matters
both operationally and legally (the Section 63(4) BSA certificate in
item 1 literally has a "person responsible" field). Treating login as
a decoration misses that the login *is* the audit trail's anchor.

**Build:** a simple local login screen (no real backend auth needed for
a demo — a hardcoded officer roster is honest and sufficient) with two
roles: **Investigating Officer** (can view/triage/escalate) and
**Reviewing Officer / Nodal Officer** (can approve a draft notice or
certificate — the actual human-in-the-loop sign-off the spec mandates).
Whichever officer confirms a flag or signs a draft gets their name and
ID stamped into that record's certificate and the day's decision log.
This turns "human-in-the-loop" from a slide bullet into something the
judges can see happen: pick an officer, review a complaint, click
approve, watch their name land in the generated certificate.

### 6. A self-monitoring panel, not just a self-critique pass on one complaint

Item 2 critiques a single classification. This is the batch-level
version: a small panel showing, across the day's processed complaints,
the rule-based vs. LLM-classified ratio, the confidence-score
distribution, and a flag if that mix suddenly shifts (e.g., a spike in
low-confidence rule-based fallbacks, which would mean the LLM path just
failed silently for a batch and nobody noticed). This is cheap — it's
aggregation over fields (`Classification_Method`, `AI_Confidence`)
`demo.py` already produces — but it directly answers "how do you know
the system is still working correctly, not just running," which is
exactly the kind of operational-trust question a government evaluator
is likely to ask and almost no hackathon team builds for, because it
isn't a flashy feature, it's a boring one that happens to be the right
one.

---

## Tier 2 — pitch as designed-not-built (say so plainly, don't fake it)

### 7. Tamil/Tanglish-aware extraction -- and a bilingual UI, not just Hinglish

Every public dataset and paper found during research (the arXiv
classification paper, the HF dataset itself) is framed around Hindi/
Hinglish complaint text, because the national NCRP volume skews that
way. But this is specifically the **TN Police** hackathon — complaints
filed in Tamil Nadu will plausibly include Tamil-script text and
Tanglish (Tamil written in Latin characters, e.g. "en bank account la
irundhu paisa poachu"), which the national dataset barely represents and
which no competing team is likely to have even noticed as a distinct
gap, since the obvious public research all points to Hindi. This is
honestly **not yet verified against real Tamil complaint text** (no
Tamil-language rows were found in the sampled HF data), so it is pitched
as a named, evidence-aware gap, not a built feature — but naming it
specifically, in front of a Tamil Nadu police audience, as a gap *other*
teams copying the generic Hinglish narrative will miss, is itself a
credibility signal worth more than a vague "multilingual support"
bullet point.

**Build if time remains (extraction):** extend the existing
`payment_modes_mentioned` / `remote_access_apps_mentioned` weak-signal
keyword layer with a small, hand-curated Tamil-script and Tanglish
keyword list for the same payment modes and remote-access apps (cheap,
consistent with how the Hindi/Hinglish gap was already patched) — framed
explicitly as a partial mitigation, not a solution, exactly like the
existing weak-signal layer.

**Build regardless (UI):** even without solving Tamil-text extraction,
the officer-facing UI itself should ship with an English/Tamil toggle
(static label strings only — "Escalate Now" / "உடனடியாக பரிந்துரை செய்",
menu items, button text, field labels). This is a completely different,
much cheaper problem than extraction (it's a translated string table,
not an NLP model), it costs almost nothing against the clock, and for a
TN Police audience specifically, an interface that defaults to English
with no regional-language option reads as an afterthought regardless of
how good the backend is. Keep the underlying data (complaint text,
extracted indicators) untranslated and in its original language — only
the chrome around it is bilingual.

### 8. Hinglish/code-mixed semantic extraction

The single most concretely-evidenced real gap found this session: a real arXiv paper on I4C/NCRP complaint classification found that automated classification "has always struggled due to unavailability of public dataset of cyber crime complaints," and a second paper found that Hinglish is explicitly not captured by existing cybercrime-victim-support platforms. This project's own test suite proves the regex floor gets zero signal on real Hinglish/code-mixed text without the keyword-mention layer, and even that layer is a patch, not a solution.

**Pitch honestly as a roadmap item**, not a built feature: a lightweight
multilingual embedding/similarity layer (not full NLU) that catches
"FRAUD UPI PAYTM BANK" style prose without needing a literal `@handle`.
Naming this gap explicitly and showing the regression test that proves
it's still open (`test_known_gap_informal_platform_mentions_without_structured_identifiers`)
is itself a differentiator — most teams will quietly claim their
extractor "handles natural language" without ever testing it against
real messy text the way this one already has.

### 9. Live network-kill resilience demo

This project's fallback path (LLM failure → rule-based classification,
tested against a simulated failure, not just described) is already built
and tested. The differentiator isn't more code — it's a presentation
decision: deliberately disconnect the laptop's network mid-demo and show
the pipeline keep running, degraded but correct, with the record
explicitly marked as rule-based-fallback rather than silently pretending
nothing happened. Almost no team will risk this live, because almost no
team has actually tested that their fallback works under a real failure
rather than assuming it would.

---

## Tier 3 — the showcase asset that already exists and costs nothing more to use

### 10. `DECISIONS.md`, `REVIEW_NOTES.md`, `UNTESTED_CONDITIONS.md` themselves

Most hackathon submissions oversell: a README full of asserted features,
no record of what was wrong along the way. This project has the opposite
artifact already sitting in the repo — a dated log of every bug found (with
the adversarial input that triggered it), every reimplementation trade-off
made consciously instead of by accident, and an exhaustive, categorized
list of what hasn't been verified yet. For a government procurement
context specifically — where the actual next step after winning is **someone
deciding whether to trust this enough to extend it toward production** —
demonstrated honesty about limitations is not a weakness to hide before
judging, it's the exact signal that distinguishes "built for the demo" from
"built to be handed off." Show these files directly in the pitch, don't
paraphrase them into marketing language.

---

## Resolved and fixed this session — real bugs, not hypothetical risks

This is the evidence that backs up item 8's claim of engineering
maturity. Every item below is a bug that was actually triggered by
running code or real data against it, not a theoretical worry, and every
fix was re-verified afterward rather than assumed to work.

1. **A denial-of-service vulnerability in the indicator extractor.**
   Three regexes (`_BARE_DOMAIN_RE`, `_EMAIL_RE`, `_UPI_RE`) had
   quadratic backtracking: a 500,000-character adversarial input (a
   pathological run of repeated characters with no valid domain/email/
   UPI structure) did not finish in two minutes. Since this tool
   processes citizen-submitted complaint text, that is a real attack
   surface, not an edge case. Fixed with two independent layers — an
   8,000-character global truncation (sized off the real dataset's own
   observed max field length, ~1.52k chars) and per-token length-bounded
   scanning before the vulnerable regexes run — and verified by re-timing
   the exact failing payloads afterward (all now resolve in under 1ms).
   A dedicated regression test file (`tests/test_dos_safety.py`) locks
   this in.
2. **A phone-number/bank-account regex collision.** `+91`-prefixed phone
   numbers were being double-counted as bank account numbers because a
   word-boundary lookbehind sat on the wrong side of an optional prefix.
   Fixed and covered by a regression test.
3. **Platform domains reported as the fraud domain.** `facebook.com`,
   `t.me`, `wa.me` and similar were being extracted as if they were the
   scammer's own infrastructure. Fixed with an explicit platform-host
   denylist.
4. **A whitelist blind spot in typosquat detection.** The original logic
   excluded whitelisted/trusted domains (sbi.co.in, paypal.com) from
   fuzzy-matching entirely — which is backwards, since a lookalike of a
   *trusted* domain (`sbi-co.in`) is the classic phishing pattern, more
   dangerous than a lookalike of an already-blacklisted one. Fixed by
   checking trusted-domain lookalikes first, with higher severity.
5. **Remote-access-app-only complaints never got scored.** An early
   "no payment mentioned" short-circuit in the risk-scoring gate meant a
   complaint describing only a remote-access-app scam (no payment
   keyword) skipped the remote-access red flag entirely. Fixed by adding
   an independent remote-access-mention check.
6. **The same classification bug class recurring twice.** Generic
   identity-document and payment-mechanism keywords ("aadhaar", "pan
   card", then separately "bank account", "ifsc", "debit card") were
   each, in turn, causing a real loan-fraud complaint to be misfiled
   under "Fake government" and then "Fake banking/financial" — because a
   keyword that merely co-occurs with many fraud types isn't actually
   discriminative. Both were fixed by replacing generic terms with
   actually-distinctive phrases, and a comment was left in the code
   flagging this as a bug class likely to recur a third time, so a
   reviewer knows to watch for it rather than treating each fix as final.
7. **Zero extraction recall on real complaint text.** The extractor was
   built and tested entirely against hand-written synthetic complaints
   until 10 real rows were pulled from a public, Apache-2.0-licensed
   NCRP-shaped dataset. On that real, messy, run-on, Hinglish-inflected
   text, structured extraction (`@handle`, clean domain syntax) found
   almost nothing. Fixed partially with a weak-signal keyword layer; one
   case is deliberately left failing and documented as a known gap
   rather than quietly removed from the test suite.
8. **Reimplementation avoided, not just claimed.** Live research
   confirmed mature libraries already solve IOC extraction
   (`ioc-finder`/`iocextract`) and typosquat detection (`dnstwist`/
   `urlcrazy`) as a *general-purpose* problem. Rather than continuing to
   harden the regex floor to compete with tools that already do this
   well, the decision to stop and redirect effort toward the
   classification + human-verification layer — the part nothing else
   solves — is logged with the evidence in `DECISIONS.md`, dated, not
   asserted after the fact.

---

## Ideas reviewed from Google Cloud's "101 gen AI use cases" catalog

The user supplied Google Cloud's published blueprint catalog (101
industry gen-AI architecture patterns) and asked what applies. Treated
the same way as every other source this session: read for real
patterns, not copied wholesale, and rejected where the pattern doesn't
fit this project's actual spec (analyzing complaints already filed in
NCRP — not a citizen-facing intake tool, not a surveillance platform).

**Adapted into items already above:**
- Blueprint #101 ("AI observability platform for LLM evaluation" — model
  drift/hallucination detection) is exactly item 6's self-monitoring
  panel, independently arrived at, then confirmed by this catalog as a
  recognized pattern rather than an invented one.
- Blueprint #90 ("detect and combat misinformation at scale" — filter
  noise, surface a prioritized list of high-impact claims for human
  fact-checkers) is structurally the same shape as item 4's triage
  system: AI narrows volume, a human still decides. Reinforces that the
  triage design is a recognized pattern, not a guess.
- Blueprint #69 ("classify real-time alerts by risk level for human
  review") is the same triage shape again, from the travel-safety
  domain — a third independent confirmation that "AI narrows down,
  human confirms" is the right shape for this category of problem, not
  just this project's own assumption.

**Explicitly rejected, and why (so it's a decision, not a gap someone
has to notice):**
- Blueprint #52/#84 (AI contact-center / SMS chatbot for intake) — this
  would be a *citizen-facing complaint-filing* channel. The hackathon
  spec is about analyzing complaints *already filed* through NCRP;
  building a new intake channel is solving a different problem than the
  one asked, however impressive it would look in a demo.
- Blueprint #97 (CCTV video intelligence agent, "alert if anyone enters
  after 10 PM") — surveillance-pattern monitoring is explicitly out of
  scope per the existing "What NOT to build" list below (spec section
  p's periodic monitoring), and for a law-enforcement-facing tool,
  adding a passive-surveillance feature nobody asked for is a scope-
  creep risk, not a differentiator.
- Blueprint #60 (full SecOps-style ingestion of all org security
  telemetry) — this project correlates NCRP complaint indicators, not
  enterprise security logs; the resemblance is surface-level (both
  involve "correlate signals, assist an analyst"), and building toward
  it would dilute the 24-36 hour budget on infrastructure nobody is
  judging this hackathon on.

---

## What NOT to build, stated plainly

Infra clustering beyond the fraud-ring graph above, periodic domain
monitoring (spec section p), and a real cloud LLM integration are all
correctly out of scope for the remaining time per the existing build
plan. Nothing above should displace the classification + human-
verification centerpiece, which stays the single module that must not be
cut.
