# Branding & UI/UX generation prompts — Project SENTINEL-NCRP

Built for: **TN Police Hackathon 2026** (Tamil Nadu Police Cyber Crime
Wing — "Agentic AI for Cyber Patrolling & Digital Intelligence").

These are ready-to-paste prompts, not a description of what prompts
should contain. Use the logo prompt with an image-generation tool
(Gemini app's image generation / Imagen, sometimes called "Nano
Banana"); use the Stitch prompts at stitch.withgoogle.com (Google's
text-to-UI design tool). Each Stitch prompt is self-contained — Stitch
does not see your other screens unless you paste them into the same
project, so the master prompt should be run first to set the design
system, then each page prompt second, referencing it.

A note before using any of this: these prompts ask for an *original*
design system (colors, mark, layout) — nothing here asks for or should
produce any real government emblem, state seal, or official TN Police
insignia. Do not paste the actual Tamil Nadu Police logo or the
national emblem into a generator and ask for a "remix" — use a plain
text disclaimer line in the footer instead ("Built for TN Police
Hackathon 2026" / "Prototype — not an official TN Police product") so
the generated UI never has to fake an official mark.

**On the color palette below:** checked against the actual Tamil Nadu
Police emblem (navy-blue shield, gold/yellow ornamental border and
crest detailing, a crimson-red accent band) rather than assumed from
memory. This is a close, honest approximation read off the real
emblem's color *direction* — not an exact hex extraction from the
source file, since that would need the actual vector/brand asset, which
wasn't available here. If you have TN Police's official brand
guidelines or a vector file with exact hex values, swap them in; until
then, the palette below is "evokes the right institutional colors,"
not "pixel-matches the government's file."

---

## 1. Logo prompt (Gemini / Imagen image generation)

**Status: done.** The prompt below was run and the result was approved
— navy shield, gold scan-ring arc, "SENTINEL" in navy / "-NCRP" in gold,
no real insignia elements. Saved at `branding/sentinel-ncrp-logo.webp`.
Use that exact file everywhere from here on (decks, the Stitch pages
below, printed material) rather than re-running this prompt — a second
generation will not produce pixel-identical output, and consistency
matters more than a marginally different variant. The prompt is kept
below only as a record of how it was produced.

```
Design a clean, modern logo mark for a government cybercrime-analysis
tool called "SENTINEL-NCRP". The concept: a shield silhouette (a
generic protection/law-enforcement symbol — not any specific force's
actual crest, no swords, no temple motifs, no real insignia elements)
merged with a subtle radar/scanning sweep arc inside it, suggesting
vigilant digital monitoring. Color palette, chosen to evoke an Indian
state police department's institutional colors without copying any
real emblem: a deep navy blue (#122B52) as the dominant shield color, a
warm gold/brass accent (#C9A227) for the shield's border and the scan
arc, and a small crimson-red accent (#8E1F2B) used sparingly as a single
detail (e.g. a thin band at the base of the shield) — plus white
negative space. Flat, vector, minimal — no gradients, no 3D bevels, no
photographic elements, no text inside the mark. The logo must read
clearly at small sizes (as a browser favicon and a mobile app icon).
Produce it on a plain white background, centered, with generous
padding. Do not include any real emblem, state seal, coat of arms, or
any existing police force's actual insignia, motto scroll, or crest
elements — this must be an entirely original mark that merely evokes
the same institutional color family.
```

Variant if you want a wordmark version:
```
Using the same shield-and-scan-arc mark described above, now add the
wordmark "SENTINEL" in a clean, slightly condensed, high-legibility
grotesk typeface (like Inter or IBM Plex Sans, bold weight), set in the
same navy (#122B52), to the right of the icon mark, vertically centered.
Keep "-NCRP" in a lighter weight directly below "SENTINEL" at about 40%
of the main wordmark's size, in the gold accent color (#C9A227).
```

---

## 2. Master design-system prompt (run this first in Stitch)

If Stitch's interface accepts an uploaded image alongside the prompt,
attach `branding/sentinel-ncrp-logo.webp` and add one line at the very
top of the prompt: "Use the attached logo exactly as provided, unchanged
— do not redraw, recolor, or reinterpret it." That keeps Stitch from
generating its own, slightly different shield mark on each page. If
Stitch is text-only in your version, keep the paragraph below as-is
(it already locks the same navy/gold values the real logo uses) and
place the actual logo file into the exported screens yourself afterward.

```
I'm designing a web application called SENTINEL-NCRP for Indian police
Cyber Crime Wing officers (built for the TN Police Hackathon 2026). It
is an internal, officer-facing tool for analyzing cybercrime complaints
already filed through India's National Cyber Crime Reporting Portal
(NCRP) — extracting fraud indicators, scoring risk, correlating fraud
rings, and generating legal evidence certificates and takedown notices.
Every AI output requires explicit human officer sign-off before it has
any legal effect — this is a core design principle, not an afterthought,
so the UI must always visually distinguish "AI-suggested" from
"officer-confirmed." A finalized logo already exists (navy shield with
a gold scan-ring arc, "SENTINEL" wordmark in navy, "-NCRP" in gold) —
match the UI's palette to this logo exactly rather than inventing a new
one.

Design direction: serious, trustworthy, built-for-work — not a consumer
app. Dense information layouts are fine and expected (officers will use
this daily, not casually). Color palette deliberately evokes Tamil Nadu
Police's own institutional colors (navy and gold) without reproducing
their actual emblem anywhere in the UI: primary color deep navy
(#122B52), accent warm gold/brass (#C9A227) for primary buttons, active
tabs, and highlights, and a restrained crimson-red (#8E1F2B) reserved
only for the highest-priority escalation state — not used decoratively
anywhere else. Neutral background: off-white/light grey (#F4F6F8), with
a dark-mode variant in near-black navy (#0E1526) for night-shift use.
Typography: Inter or IBM Plex Sans, clear hierarchy, no decorative
fonts. Include a persistent language toggle in the top bar (English /
தமிழ் — Tamil), since this is built specifically for Tamil Nadu Police.
Include a small footer line on every screen: "Built for TN Police
Hackathon 2026 — Prototype, not an official TN Police product." Do not
render any real government emblem, state seal, or official insignia
anywhere in the UI — the navy/gold palette is the only intentional
reference to the department's visual identity.

This is a web app (desktop-first, officers at a workstation, but should
degrade reasonably on tablet). Platform: responsive web app.
```

---

## 3. Per-page Stitch prompts

Run the master prompt above once per Stitch project, then run each of
these in the same project so they share the established design system.

### 3a. Login page

```
Design the login screen for SENTINEL-NCRP. Centered card on the navy
background, with the SENTINEL-NCRP logo mark above the form. Fields:
Officer ID, Password, and a role selector shown as two tabs or a
segmented control — "Investigating Officer" and "Reviewing / Nodal
Officer" — since the role determines what the officer can do after
login (investigating officers triage and escalate; reviewing/nodal
officers approve and sign draft evidence certificates and takedown
notices). Below the form, a small line of text: "For hackathon
demonstration — officer roster is local and does not connect to any
live NCRP or I4C system." Include the English/Tamil toggle in the top
corner even on this screen. Keep it calm and uncluttered — this is the
first thing a judge or officer sees.
```

### 3b. Triage dashboard / queue

```
Design the main dashboard for SENTINEL-NCRP, shown immediately after
login. Top bar: logo, search, language toggle, officer name/role,
logout. Below that, three clearly separated columns or filter tabs
matching the triage states: "Escalate Now" (amber-red accent, shown
first/most prominent), "Queue for Review" (gold accent), and
"Insufficient Signal" (neutral grey — explicitly NOT labeled "benign" or
"closed", just "not enough signal yet"). Each complaint appears as a
compact card: complaint ID, a one-line extracted summary, the fraud-type
classification badge, a confidence percentage, a small icon indicating
whether classification was AI-rule-based or LLM-based, and — if
relevant — a small "part of a linked fraud ring (4 other complaints)"
badge. Include a small persistent panel in a corner or sidebar titled
"System Health" showing a simple chart of today's rule-based vs.
LLM-classified ratio and average confidence, with a subtle warning
state if the mix looks unusual.
```

### 3c. Complaint detail & evidence view

```
Design the complaint detail screen for SENTINEL-NCRP, opened by
clicking a card from the dashboard. Left column: the original raw
complaint text exactly as filed (monospace or clearly marked as
"verbatim source text", not reformatted). Right column, stacked
sections: (1) Extracted Indicators — a tagged list of domains, UPI IDs,
phone numbers, bank accounts, each shown as a small pill/chip; (2) Risk
Assessment — a horizontal weighted bar showing which red flags
contributed to the score (e.g. "crypto-only payment," "urgent payment
demand"), not just a single number; (3) Fraud Type Classification — the
assigned category, confidence, and classification method (rule-based or
LLM), with a visible "Officer confirms" / "Officer overrides" button
pair — this decision point must be visually prominent, not buried; (4)
a collapsed "AI self-critique" panel the officer can expand, showing a
short second-pass note on what might be wrong with the classification
above it. At the bottom, a button: "Generate Evidence Certificate
(Section 63 BSA)."
```

### 3d. Fraud-ring correlation graph

```
Design a screen for SENTINEL-NCRP showing cross-complaint fraud-ring
correlation. Main area: a node-link graph where complaint nodes
connect when they share an indicator (same UPI ID, phone number, bank
account, or domain) — clusters of 3+ connected complaints should visibly
stand out (e.g. a soft highlighted background region around the
cluster) since those represent an active fraud ring, not isolated
incidents. Clicking a node opens a small side panel with that
complaint's summary and a "View full complaint" link back to the detail
screen. Above the graph, a simple toggle to filter by shared-indicator
type (UPI / phone / domain / bank account). Keep the graph visually
calm — muted edges, the accent gold only for the officer's currently
selected node/cluster — this screen needs to read clearly at a glance
during a live demo, not look like a cluttered network-security tool.
```

### 3e. Evidence certificate & takedown notice generator

```
Design a document-preview screen for SENTINEL-NCRP that shows a
generated Section 63(4) Bharatiya Sakshya Adhiniyam evidence certificate
and, separately, a draft Section 79(3)(b) IT Act takedown notice, as
clean printable/exportable document previews (think: a formal letter
layout, serif body text inside the preview pane itself even though the
surrounding app UI stays sans-serif, to visually signal "this part is
the actual legal document"). Each preview shows auto-filled fields
(device ID, hash, timestamp, complaint reference, the reviewing
officer's name and ID pulled from their login) with those auto-filled
values visually distinguished (e.g. a light highlight) from the fixed
legal boilerplate text around them, so an officer can see exactly what
the system filled in versus the standard language. Include "Approve &
Sign," "Request changes," and "Export as PDF" buttons at the bottom,
with "Approve & Sign" only enabled for the Reviewing/Nodal Officer role.
```

### 3f. System health / observability panel (standalone, expanded view)

```
Design a dedicated system-health screen for SENTINEL-NCRP (the expanded
version of the small dashboard widget). Show: a line chart of
classification confidence scores over the current session/day; a
stacked bar showing the daily rule-based vs. LLM-classified ratio; a
callout card that appears only when something looks unusual (e.g. "LLM
classification failures spiked at 14:02 — system automatically fell
back to rule-based classification, flagged 6 complaints for manual
confidence review"); and a simple uptime/connectivity indicator showing
whether the optional LLM API is currently reachable, with a clear
"Operating in offline/rule-based fallback mode" banner state for when it
isn't. This screen exists to demonstrate the system is honest about its
own reliability, not just functional — keep it legible and calm, like an
operations dashboard, not alarming.
```

### 3g. Search / cross-complaint lookup

```
Design a search screen for SENTINEL-NCRP. A prominent search bar at the
top accepts any indicator type — a UPI ID, phone number, domain, or
bank account number — and auto-detects which type was entered (show a
small label like "Searching as: UPI ID" beneath the bar once typing
starts). Results show every past complaint containing that exact
indicator as a list of compact rows (complaint ID, date filed, fraud
type, current triage state), with a clear "This indicator appears in 5
complaints" count at the top — this is the same underlying data as the
fraud-ring graph (item 3d) but presented as a flat searchable list for
an officer who already has a specific lead (a tip-off phone number, a
suspicious UPI ID) rather than browsing visually. Include a small
"View as graph" link that jumps to the fraud-ring graph screen filtered
to this indicator.
```

### 3h. Website / screenshot evidence capture

```
Design a screen for SENTINEL-NCRP for capturing and reviewing website
evidence tied to a complaint (a fraudulent website, fake payment page,
or phishing page named in the complaint). Layout: a large screenshot
preview pane on the left (placeholder: a mock browser window showing a
generic fake-looking payment page), and on the right a stacked panel
with: capture metadata (URL, capture timestamp, SHA-256 hash of the
screenshot file — shown in monospace), a "Chain of custody" mini-
timeline (captured → hashed → attached to complaint → certificate
generated), and a note field for the officer's own observations. A
clear banner at the top states "Evidence capture requires the officer
to have already navigated to and screenshotted the page manually — this
tool does not auto-browse or auto-fetch external sites," since an
automated crawler visiting a live scam page has real safety and legal
implications the UI should not paper over. Button at the bottom:
"Attach to Evidence Certificate" (links to screen 3e).
```

### 3i. Local intelligence / blacklist management (admin)

```
Design an admin settings screen for SENTINEL-NCRP for managing the
local blacklist/whitelist intelligence table (trusted domains like
bank websites, vs. known-fraudulent or reported domains). Show it as an
editable table: domain, status (a colored pill — "Trusted", "Reported",
"Blacklisted"), date added, and who added it (tied to officer login).
Include an "Add entry" button opening a small form (domain, status,
optional note), and a search/filter bar above the table. Restrict edit
access visually to the Reviewing/Nodal Officer role — show a small lock
icon next to edit controls for the Investigating Officer role, since
changing this table affects every future complaint's risk scoring, not
just one record, and that should feel like a deliberately higher-
permission action than approving a single complaint.
```

### 3j. Reports & export

```
Design a reports screen for SENTINEL-NCRP. Top: a date-range picker and
a fraud-type filter. Middle: a simple summary row of stat tiles (total
complaints processed, number escalated, number of fraud rings detected,
average time-to-triage) and one bar chart showing complaint volume by
fraud type for the selected range. Bottom: an export panel with a
clearly labeled button "Export as CSV/XLSX (matches NCRP reporting
field format)" and a secondary "Export evidence certificates (ZIP)"
button. Keep this screen simple and scannable — it's meant for a
supervisor reviewing a shift or a day, not for deep analysis.
```

### 3k. Officer activity / audit log

```
Design an audit log screen for SENTINEL-NCRP, listing every
sign-off action taken in the system as a reverse-chronological table:
timestamp, officer name and role, action (e.g. "Approved evidence
certificate for complaint #4821," "Overrode AI classification from
'Phishing' to 'Fake banking/financial' for complaint #4790," "Added
domain to blacklist"), and a link to the affected record. Include a
filter by officer and by action type. This screen exists specifically
to make every human decision in the system traceable after the fact —
present it plainly, like a ledger, not styled as a dashboard.
```

### 3l. About / project info

```
Design a simple about/info screen for SENTINEL-NCRP, reachable from the
top bar. Content: the SENTINEL-NCRP logo and full name, one paragraph
describing what it does (analyzing NCRP complaints, not replacing
officer judgment), a clearly labeled line "Built for TN Police Hackathon
2026," and three short cards linking out to "Decisions Log," "Review
Notes," and "Untested Conditions" — framed as "Engineering Transparency"
rather than buried legal/changelog text, since these documents are a
deliberate part of this project's credibility pitch, not boilerplate.
```

### 3m. Case closure / final disposition

```
Design a case-closure screen for SENTINEL-NCRP, reached from the
complaint detail view once an officer is ready to close out a
complaint's workflow. Show a disposition form: a required dropdown
("Takedown notice issued", "Escalated to another agency/jurisdiction",
"Insufficient evidence — closed", "Duplicate of complaint #____"), a
free-text resolution note, and a read-only summary strip reminding the
officer what the AI originally suggested vs. what action was actually
taken (e.g. "AI suggested: escalate_now, Fraud type: Phishing. Officer
action: Escalated to Cyber Crime Cell, Chennai"). This comparison is
deliberate — it's what lets a supervisor later check whether AI
suggestions and officer decisions tend to agree or diverge. A single
"Close Case" button at the bottom, disabled until the dropdown and note
are filled in.
```

### 3n. Live escalation alert (toast / notification)

```
Design a real-time notification toast for SENTINEL-NCRP that appears in
the corner of the screen (over any page) when a new complaint is
auto-triaged as "Escalate Now" or when a new complaint joins an
existing fraud-ring cluster. Keep it small and non-blocking: an icon
matching the escalation color, one line of text ("New high-priority
complaint: #5102 — Fake banking/financial, 3 shared indicators with
active ring"), a timestamp, and a single "View" button. Show 2-3 stacked
toast examples so the pattern for multiple simultaneous alerts is clear.
This should look calm and professional, not like a flashing consumer-app
alert — officers will see dozens of these in a shift.
```

### 3o. Offline / degraded-mode banner and empty states

```
Design the honest "things aren't fully working" states for
SENTINEL-NCRP, since this project treats degraded-mode transparency as
a feature, not something to hide. Show three small states as separate
cards in one frame: (1) a top-of-screen banner, in a calm amber (not
alarming red), reading "Offline mode — LLM classification unavailable,
using rule-based fallback. Confidence scores may be lower." with a
small retry icon; (2) an empty-state illustration for the triage
dashboard when there are zero complaints in a filter ("No complaints
currently need review — queue is clear", simple line-art icon, not a
cartoon mascot); (3) a failed-search state for the lookup screen
("No complaints found matching this indicator") with a suggestion to
check the indicator was entered correctly. These should all feel like
the same calm, professional design system as every other screen — not
an afterthought tacked on at the end.
```

---

## Notes on using these prompts

- Run the master prompt first in a single Stitch project; keep every
  page prompt in that same project so Stitch reuses the color system,
  type scale, and component style rather than inventing a new one each
  time.
- The "AI-suggested vs. officer-confirmed" visual distinction mentioned
  in the master prompt is the single most important repeated
  instruction — it's the UI expression of the spec's mandatory
  human-in-the-loop requirement, and it's worth checking that every
  generated screen actually honors it before using the output as-is.
- None of these prompts ask for a real TN Police emblem, a real
  officer's name, or a real complaint's content — keep it that way if
  you iterate on these prompts further.
