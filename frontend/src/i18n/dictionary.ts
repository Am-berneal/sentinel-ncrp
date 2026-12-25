// Bilingual EN/Tamil string table. Pattern lifted directly from the
// original design mockups' officer_login/code.html `copy` object (same
// two-locale shape), generalized across all pages. Only UI chrome is translated —
// raw complaint text, extracted indicators, and officer-entered notes
// stay in their original language, per the design system's own voice
// guidance and per PROTOTYPE_UNIQUES.md item 7 (bilingual UI, not
// bilingual extraction).

export type Locale = "en" | "ta";

export const dictionary = {
  en: {
    appName: "SENTINEL-NCRP",
    orgSubtitle: "Tamil Nadu Police · Cyber Crime Wing",
    footerDisclaimer: "Built for TN Police Hackathon 2026 — Prototype, not an official TN Police product.",
    footerVersion: "SENTINEL-NCRP · v1.0 Prototype",

    nav_dashboard: "Triage Dashboard",
    nav_search: "Search",
    nav_fraudRing: "Fraud-Ring Graph",
    nav_jurisdiction: "Jurisdiction Flags",
    nav_systemHealth: "System Health",
    nav_reports: "Reports & Export",
    nav_audit: "Audit Log",
    nav_admin: "Admin Settings",
    nav_about: "About",
    nav_logout: "Log out",

    login_heading: "Officer Sign-In",
    login_subtitle: "Select your operational role and enter station credentials.",
    login_role_label: "Officer Role",
    login_role_io: "Investigating Officer",
    login_role_nodal: "Reviewing / Nodal Officer",
    login_hint_io: "Triage NCRP complaints, verify AI indicators, and escalate cases.",
    login_hint_nodal: "Approve and sign draft evidence certificates and takedown notices.",
    login_officerId: "Officer ID",
    login_password: "Password",
    login_submit: "Sign In to Workbench",
    login_demoNote: "For hackathon demonstration — officer roster is local and does not connect to any live NCRP or I4C system.",

    triage_title: "Triage Dashboard",
    triage_escalateNow: "Escalate Now",
    triage_queueForReview: "Queue for Review",
    triage_insufficientSignal: "Insufficient Signal",
    triage_insufficientSignalHint: "Not enough signal yet — not \"benign\"",
    triage_systemHealthWidget: "System Health",
    triage_ruleVsLlm: "Rule-based vs. LLM today",
    triage_avgConfidence: "Avg. confidence",
    triage_ringBadge: (n: number) => `Linked fraud ring (${n} more)`,
    triage_aiSuggested: "AI-Suggested · Unverified",
    triage_officerConfirmed: "Officer-Confirmed",

    detail_verbatimSource: "Verbatim source text",
    detail_extractedIndicators: "Extracted Indicators",
    detail_riskAssessment: "Risk Assessment",
    detail_classification: "Fraud Type Classification",
    detail_confirmIndicator: "Confirm Indicator",
    detail_overrideClassification: "Override Classification",
    detail_selfCritique: "AI Self-Critique",
    detail_generateCertificate: "Generate Evidence Certificate (Section 63 BSA)",
    detail_jurisdictionFlag: "Jurisdiction & Fund-Trail Flag",

    cert_title: "Section 63(4) BSA Evidence Certificate",
    cert_takedownTitle: "Draft Section 79(3)(b) Takedown Notice",
    cert_approveSign: "Approve & Sign",
    cert_requestChanges: "Request Changes",
    cert_exportPdf: "Export as PDF",
    cert_sahyogExport: "Export in Sahyog-Compatible Format",
    cert_sahyogNote: "Formats the notice to match the field layout state nodal officers submit through the MHA/I4C Sahyog portal for Section 79(3)(b) requests. This only matches the submission format — it does not submit anything automatically; the nodal officer still reviews and files it themselves through their own Sahyog account.",

    ring_title: "Fraud-Ring Correlation",
    ring_filterBy: "Filter by shared indicator",

    search_placeholder: "Search by UPI ID, phone number, domain, or bank account…",
    search_detectedAs: (type: string) => `Searching as: ${type}`,
    search_resultCount: (n: number) => `This indicator appears in ${n} complaints`,
    search_viewAsGraph: "View as graph",
    search_noResults: "No complaints found matching this indicator. Check that it was entered correctly.",

    health_title: "System Health & Observability",
    health_confidenceOverTime: "Classification confidence over time",
    health_methodMix: "Rule-based vs. LLM-classified ratio",
    health_offlineBanner: "Offline mode — LLM classification unavailable, using rule-based fallback. Confidence scores may be lower.",

    jurisdiction_title: "Jurisdiction & Multi-State Fund-Trail Flags",
    jurisdiction_subtitle: "NCRP already assigns primary jurisdiction by the complainant's address. This flags the separate, harder problem: when a complaint's fund trail crosses into another state, so inter-state coordination starts early instead of being discovered weeks later.",
    jurisdiction_crossesLine: "Fund trail crosses state line",
    jurisdiction_noCrossing: "No cross-state fund trail detected",
    jurisdiction_recommendedAction: "Recommended action",
    jurisdiction_routeRequest: "Draft inter-state coordination request",

    reports_title: "Reports & Export",
    reports_exportCsv: "Export as CSV/XLSX (matches NCRP reporting field format)",
    reports_exportCerts: "Export evidence certificates (ZIP)",

    audit_title: "Officer Activity / Audit Log",

    admin_title: "Local Intelligence (Blacklist/Whitelist) Management",
    admin_addEntry: "Add entry",

    about_title: "About SENTINEL-NCRP",
    about_transparency: "Engineering Transparency",
    about_mission: "Mission",
    about_engineeringPrinciple: "Engineering Principle",
    about_docs: "Decision & Review Documentation",
    about_competitors: "How this differs from existing tools",

    closure_title: "Case Closure / Final Disposition",
    closure_close: "Close Case",
    closure_aiSuggestion: "AI-Suggested Disposition",
    closure_disposition: "Officer Disposition",
    closure_confirmClose: "Confirm & Close Case",
    closure_closed: "Case Closed",

    evidence_title: "Website / Screenshot Evidence Capture",
    evidence_manualNotice: "The visual screenshot itself still requires the officer to navigate to and capture the page manually — this tool never renders, browses, or screenshots external sites automatically. It may separately run a bounded, read-only DNS/HTTP-header metadata check (below), which never downloads page content.",

    empty_queueClear: "No complaints currently need review — queue is clear",
  },
  ta: {
    appName: "SENTINEL-NCRP",
    orgSubtitle: "தமிழ்நாடு காவல்துறை · சைபர் கிரைம் பிரிவு",
    footerDisclaimer: "TN போலீஸ் ஹேக்கத்தான் 2026-க்காக உருவாக்கப்பட்டது — முன்மாதிரி, அதிகாரபூர்வ தயாரிப்பு அல்ல.",
    footerVersion: "SENTINEL-NCRP · v1.0 முன்மாதிரி",

    nav_dashboard: "வகைப்படுத்தல் டாஷ்போர்டு",
    nav_search: "தேடல்",
    nav_fraudRing: "மோசடி வளைய வரைபடம்",
    nav_jurisdiction: "அதிகார வரம்பு குறிகள்",
    nav_systemHealth: "கணினி ஆரோக்கியம்",
    nav_reports: "அறிக்கைகள் & ஏற்றுமதி",
    nav_audit: "செயல்பாட்டுப் பதிவு",
    nav_admin: "நிர்வாக அமைப்புகள்",
    nav_about: "பற்றி",
    nav_logout: "வெளியேறு",

    login_heading: "அதிகாரி உள்நுழைவு",
    login_subtitle: "உங்கள் பணியிடப் பொறுப்பைத் தேர்ந்தெடுத்து விவரங்களை உள்ளிடவும்.",
    login_role_label: "அதிகாரி பொறுப்பு",
    login_role_io: "புலனாய்வு அதிகாரி",
    login_role_nodal: "மதிப்பாய்வு / நோடல் அதிகாரி",
    login_hint_io: "NCRP புகார்களை வகைப்படுத்தி, AI குறியீடுகளைச் சரிபார்க்கவும்.",
    login_hint_nodal: "சட்ட சான்றிதழ்கள் மற்றும் முடக்க அறிவிப்புகளுக்கு ஒப்புதல் அளிக்கவும்.",
    login_officerId: "அதிகாரி அடையாள எண்",
    login_password: "கடவுச்சொல்",
    login_submit: "பணிமனையில் உள்நுழைக",
    login_demoNote: "ஹேக்கத்தான் செயல்விளக்கத்திற்காக — அதிகாரி பட்டியல் உள்ளூர் முறையில் இயங்குகிறது; நேரடி NCRP அல்லது I4C உடன் இணைக்கப்படவில்லை.",

    triage_title: "வகைப்படுத்தல் டாஷ்போர்டு",
    triage_escalateNow: "உடனடியாக பரிந்துரை செய்",
    triage_queueForReview: "மதிப்பாய்வுக்கு வரிசைப்படுத்து",
    triage_insufficientSignal: "போதுமான குறி இல்லை",
    triage_insufficientSignalHint: "இன்னும் போதுமான குறி இல்லை — \"பாதிப்பில்லை\" அல்ல",
    triage_systemHealthWidget: "கணினி ஆரோக்கியம்",
    triage_ruleVsLlm: "இன்றைய விதி vs. LLM",
    triage_avgConfidence: "சராசரி நம்பகத்தன்மை",
    triage_ringBadge: (n: number) => `இணைக்கப்பட்ட மோசடி வளையம் (${n} மேலும்)`,
    triage_aiSuggested: "AI-பரிந்துரை · சரிபார்க்கப்படவில்லை",
    triage_officerConfirmed: "அதிகாரி-உறுதிப்படுத்தியது",

    detail_verbatimSource: "மூல உரை (அப்படியே)",
    detail_extractedIndicators: "பிரித்தெடுக்கப்பட்ட குறிகள்",
    detail_riskAssessment: "ஆபத்து மதிப்பீடு",
    detail_classification: "மோசடி வகைப்பாடு",
    detail_confirmIndicator: "குறியை உறுதிப்படுத்து",
    detail_overrideClassification: "வகைப்பாட்டை மாற்று",
    detail_selfCritique: "AI சுய-விமர்சனம்",
    detail_generateCertificate: "ஆதார சான்றிதழை உருவாக்கு (பிரிவு 63 BSA)",
    detail_jurisdictionFlag: "அதிகார வரம்பு & நிதி பாதை குறி",

    cert_title: "பிரிவு 63(4) BSA ஆதார சான்றிதழ்",
    cert_takedownTitle: "வரைவு பிரிவு 79(3)(b) நீக்க அறிவிப்பு",
    cert_approveSign: "ஒப்புதல் & கையொப்பம்",
    cert_requestChanges: "மாற்றங்களைக் கோரவும்",
    cert_exportPdf: "PDF ஆக ஏற்றுமதி செய்",
    cert_sahyogExport: "Sahyog-இணக்கமான வடிவத்தில் ஏற்றுமதி",
    cert_sahyogNote: "MHA/I4C Sahyog போர்ட்டல் வழியாக நோடல் அதிகாரிகள் சமர்ப்பிக்கும் பிரிவு 79(3)(b) வடிவத்துடன் பொருந்துமாறு அறிவிப்பை வடிவமைக்கிறது. இது வடிவத்தை மட்டுமே பொருத்துகிறது — எதையும் தானாக சமர்ப்பிக்காது; நோடல் அதிகாரி தங்கள் சொந்த Sahyog கணக்கின் மூலம் மதிப்பாய்வு செய்து தாக்கல் செய்ய வேண்டும்.",

    ring_title: "மோசடி வளைய தொடர்பு",
    ring_filterBy: "பகிரப்பட்ட குறியால் வடிகட்டு",

    search_placeholder: "UPI ஐடி, தொலைபேசி எண், டொமைன் அல்லது வங்கிக் கணக்கு மூலம் தேடவும்…",
    search_detectedAs: (type: string) => `தேடப்படுகிறது: ${type}`,
    search_resultCount: (n: number) => `இந்த குறி ${n} புகார்களில் தோன்றுகிறது`,
    search_viewAsGraph: "வரைபடமாகக் காண்க",
    search_noResults: "இந்த குறிக்கு பொருந்தும் புகார்கள் எதுவும் இல்லை. சரியாக உள்ளிடப்பட்டதா எனச் சரிபார்க்கவும்.",

    health_title: "கணினி ஆரோக்கியம் & கண்காணிப்பு",
    health_confidenceOverTime: "காலப்போக்கில் வகைப்பாடு நம்பகத்தன்மை",
    health_methodMix: "விதி-அடிப்படை vs. LLM-வகைப்படுத்தப்பட்ட விகிதம்",
    health_offlineBanner: "ஆஃப்லைன் பயன்முறை — LLM வகைப்பாடு கிடைக்கவில்லை, விதி-அடிப்படையிலான மாற்று பயன்படுத்தப்படுகிறது.",

    jurisdiction_title: "அதிகார வரம்பு & பல்-மாநில நிதி பாதை குறிகள்",
    jurisdiction_subtitle: "புகாரதாரரின் முகவரியின் அடிப்படையில் NCRP ஏற்கனவே முதன்மை அதிகார வரம்பை ஒதுக்குகிறது. இது வேறு, கடினமான பிரச்சினையைக் குறிக்கிறது: நிதி பாதை மற்றொரு மாநிலத்திற்குச் செல்லும்போது, வாரங்களுக்குப் பிறகு கண்டுபிடிப்பதற்குப் பதிலாக மாநிலங்களுக்கிடையேயான ஒருங்கிணைப்பு முன்கூட்டியே தொடங்குகிறது.",
    jurisdiction_crossesLine: "நிதி பாதை மாநில எல்லையைக் கடக்கிறது",
    jurisdiction_noCrossing: "மாநிலம் கடக்கும் நிதி பாதை கண்டறியப்படவில்லை",
    jurisdiction_recommendedAction: "பரிந்துரைக்கப்பட்ட நடவடிக்கை",
    jurisdiction_routeRequest: "மாநிலங்களுக்கிடையேயான ஒருங்கிணைப்பு கோரிக்கையை வரைவு செய்",

    reports_title: "அறிக்கைகள் & ஏற்றுமதி",
    reports_exportCsv: "CSV/XLSX ஆக ஏற்றுமதி (NCRP அறிக்கை வடிவத்துடன் பொருந்தும்)",
    reports_exportCerts: "ஆதார சான்றிதழ்களை ஏற்றுமதி செய் (ZIP)",

    audit_title: "அதிகாரி செயல்பாடு / தணிக்கை பதிவு",

    admin_title: "உள்ளூர் புலனாய்வு (கறுப்பு/வெள்ளை பட்டியல்) மேலாண்மை",
    admin_addEntry: "உள்ளீடு சேர்",

    about_title: "SENTINEL-NCRP பற்றி",
    about_transparency: "பொறியியல் வெளிப்படைத்தன்மை",
    about_mission: "நோக்கம்",
    about_engineeringPrinciple: "பொறியியல் கொள்கை",
    about_docs: "முடிவு & மதிப்பாய்வு ஆவணங்கள்",
    about_competitors: "இது பிற கருவிகளிலிருந்து எவ்வாறு வேறுபடுகிறது",

    closure_title: "வழக்கு முடிவு / இறுதி தீர்ப்பு",
    closure_close: "வழக்கை மூடு",
    closure_aiSuggestion: "AI-பரிந்துரைக்கப்பட்ட தீர்ப்பு",
    closure_disposition: "அதிகாரி தீர்ப்பு",
    closure_confirmClose: "உறுதிசெய்து வழக்கை மூடு",
    closure_closed: "வழக்கு மூடப்பட்டது",

    evidence_title: "இணையதள / ஸ்கிரீன்ஷாட் ஆதார சேகரிப்பு",
    evidence_manualNotice: "காட்சி ஸ்கிரீன்ஷாட்டிற்கு அதிகாரி கைமுறையாக பக்கத்திற்குச் சென்று படமெடுக்க வேண்டும் — இந்த கருவி தானாக வெளிப்புற தளங்களை உலாவாது அல்லது காட்சிப்படுத்தாது. இது தனியாக ஒரு வரம்புள்ள, read-only DNS/HTTP-header சரிபார்ப்பை (கீழே) இயக்கலாம், இது பக்க உள்ளடக்கத்தை பதிவிறக்காது.",

    empty_queueClear: "தற்போது மதிப்பாய்வு தேவைப்படும் புகார்கள் இல்லை — வரிசை சுத்தமாக உள்ளது",
  },
} as const;

export type DictionaryKey = keyof typeof dictionary.en;
