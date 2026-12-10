/*
 * Cape Town AI Tracker: all data lives here.
 *
 * DATA RULES (enforced by js/app.js at load time):
 *  - Never invent numbers, addresses or companies.
 *  - Every funding round needs an http(s) `source` URL, or it is not shown.
 *  - `amountUSD` is a number, or null with `undisclosed: true`. Undisclosed rounds are
 *    listed in the table but never counted in totals.
 *  - `date` is "YYYY-MM": the month of the announcement in the cited article. It is null when
 *    the article reports the round without saying when it happened (it then appears in the
 *    timeline's "Month unknown" bucket and is never placed in a guessed month).
 *  - `loc: "confirmed"` only when a public source gives a street or suburb. Everything else
 *    is `loc: "approx"` and sits on a city-level point.
 *  - Sectors are the tracker's own grouping, based on how each source article describes the
 *    company. They are not official classifications.
 *
 * Every figure below was checked against the cited article on 2026-12-10.
 */
window.CT_DATA = {
  updated: "2026-12-10",

  // lat/lng for confirmed companies are hand-placed geocodes of the address text
  // (accurate to roughly a block).
  companies: [
    { id: "yazi", name: "Yazi", loc: "confirmed",
      address: "Pier Place, Heerengracht, Foreshore",
      lat: -33.9178, lng: 18.4262,
      sector: "Research & insights",
      blurb: "AI-run surveys and interviews over WhatsApp.",
      locationSource: null },
    { id: "hyperion", name: "Hyperion / HyperionDev", loc: "confirmed",
      address: "Mandela Rhodes Place, cnr Wale & Burg St, CBD",
      lat: -33.9238, lng: 18.4186,
      sector: "Enterprise AI",
      blurb: "Enterprise AI products. Started out in developer training and online education.",
      locationSource: null },
    { id: "capetownai", name: "Cape Town AI", loc: "confirmed",
      address: "Woodstock (suburb level only)",
      lat: -33.9283, lng: 18.4468,
      sector: null,
      blurb: "",
      locationSource: null },

    // Public sources only say "Cape Town": shown on one city-centre point, dashed, off by default.
    { id: "cue", name: "Cue", loc: "approx", address: "Cape Town (no street published)",
      sector: "Customer service AI", blurb: "Autonomous AI customer-service agents, UK and South Africa." },
    { id: "aidiagnostics", name: "AI Diagnostics", loc: "approx", address: "Cape Town (no street published)",
      sector: "Health AI", blurb: "AI stethoscope for TB screening." },
    { id: "verascient", name: "Verascient", loc: "approx", address: "Cape Town (no street published)",
      sector: "Enterprise AI", blurb: "AI workflows and agents for businesses." },
    { id: "hyperdev", name: "HyperDev", loc: "approx", address: "Cape Town (no street published)",
      sector: "Developer tools", blurb: "Generative-AI software development platform." },
    { id: "tennsa", name: "Tennsa", loc: "approx", address: "Cape Town (no street published)",
      sector: "Enterprise AI", blurb: "AI business-intelligence platform." }
  ],

  // City-level point used for every "approx" company (Cape Town city centre).
  cityCentre: { lat: -33.9249, lng: 18.4241 },

  rounds: [
    { company: "cue", amountUSD: 5000000, amountLocal: null, stage: "Primary round",
      date: "2026-07", lead: "Knife Capital, FAM Investments (co-leads)",
      note: "The article does not name a series.",
      source: "https://iafrica.com/cape-towns-cue-raises-5m-to-scale-autonomous-ai-customer-service-agents-across-uk-and-south-africa/" },
    { company: "aidiagnostics", amountUSD: 4500000, amountLocal: "R85m", stage: "Pre-Series A",
      date: "2026-04", lead: null,
      note: "The source gives R85m as \"roughly $4.5m–$5m\". The lower bound is used here.",
      source: "https://launchbaseafrica.com/2026/04/15/south-african-medtech-ai-diagnostics-lands-5m-to-tackle-the-tb-epidemic-with-ai-stethoscopes/" },
    { company: "hyperion", amountUSD: 1500000, amountLocal: null, stage: "Seed",
      date: null, lead: null,
      note: "Reported 30 Nov 2026. The article doesn't say when the round happened or who led it.",
      source: "https://www.techinafrica.com/south-africas-hyperion-raises-1-5m-seed-to-build-enterprise-ai-for-african-businesses/" },
    { company: "verascient", amountUSD: 1200000, amountLocal: "R19.2m", stage: "Pre-seed",
      date: "2026-08", lead: "Founder Collective",
      note: null,
      source: "https://www.bizcommunity.com/article/cape-town-ai-startup-verascient-raises-r192m-297557a" },
    { company: "hyperdev", amountUSD: 1000000, amountLocal: "R16m", stage: "Pre-seed",
      date: "2026-07", lead: null,
      note: "The source says \"just over\" $1M. The month comes from the article's URL.",
      source: "https://weetracker.com/2026/07/07/hyperdev-raises-1m-pre-seed-ai-software-development-platform/" },
    { company: "tennsa", amountUSD: 61000, amountLocal: "R1m+", stage: "Pre-seed",
      date: "2026-08", lead: "Oakvale Invest",
      note: "The source says \"exceeding ZAR 1 million (~US$61,000)\".",
      source: "https://innovation-village.com/tennsa-secures-pre-seed-investment-from-oakvale-invest/" },
    { company: "yazi", amountUSD: null, undisclosed: true, amountLocal: null, stage: "First institutional round",
      date: "2026-04", lead: "3 Capital Ventures",
      note: "The amount was not disclosed. The reported R30m is the pre-money valuation, not the investment.",
      source: "https://iafrica.com/cape-town-ai-research-platform-yazi-raises-first-institutional-funding-at-r30-million-valuation/" }
  ],

  excluded: [
    { name: "Healthleap", reason: "Not Cape Town-based. Its $38M round is still counted in the national comparison." },
    { name: "Refiant AI", reason: "Headquarters unclear." },
    { name: "Cerebrium", reason: "Its round was in 2025, and the company is now based in New York." }
  ],

  // Known gaps, shown on the page so readers can see what is NOT claimed.
  gaps: [
    "No public source has been linked yet for the three street/suburb addresses (Yazi, Hyperion, Cape Town AI).",
    "No 2026 funding round was found for Cape Town AI, and no sector source either.",
    "The Hyperion article doesn't name the city or say outright that Hyperion is the former HyperionDev. It links to hyperiondev.com.",
    "Reports of a R1bn private-capital target for the national AI fund could not be confirmed in the sources checked, so it is not shown."
  ],

  // National comparison (Launch Base Africa, 3 Nov 2026).
  comparison: {
    source: "https://launchbaseafrica.com/2026/11/03/south-africa-and-egypt-contest-africas-ai-funding-crown/",
    sourceName: "Launch Base Africa, 3 Nov 2026",
    rows: [
      { label: "South Africa, disclosed core AI rounds 2026", usdM: 55 },
      { label: "South Africa without Healthleap's $38M round", usdM: 17 },
      { label: "Egypt, disclosed core AI rounds 2026", usdM: 22 }
    ]
  },

  // President Ramaphosa's proposed AI fund.
  fund: {
    status: "Proposed",
    totalZARm: 200,
    usdM: 11.8,
    parts: [
      { label: "Venture capital fund", zarM: 100 },
      { label: "Credit guarantee fund (similar size)", zarM: 100 }
    ],
    caveat: "The guarantee would not necessarily mean another R100m of cash going directly to startups.",
    pledges: [
      { who: "Andile Ngcaba", zarM: 25, note: "25% of the venture capital fund" }
    ],
    government: "The government has said it will \"seek to match\" entrepreneurs' commitments. No amount or launch date has been set.",
    scope: "National: not allocated to any city.",
    sources: [
      { name: "CNBC Africa, 25 Nov 2026", url: "https://www.cnbcafrica.com/2026/south-africa-bets-r100-million-on-ai-start-ups-as-global-rivals-spend-billions" },
      { name: "Serrari Group, 26 Nov 2026", url: "https://serrarigroup.com/south-africa-bets-r100-million-on-its-ai-startup-economy/" }
    ]
  }
};
