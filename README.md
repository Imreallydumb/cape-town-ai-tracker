# Cape Town AI Tracker 2026

**An interactive, fully source-linked dashboard of the AI startup scene in Cape Town, South Africa.**

**[View the live dashboard →](https://imreallydumb.github.io/cape-town-ai-tracker/)**
Plain HTML, CSS and JavaScript, with no build step and no framework.

![Screenshot of the dashboard](docs/screenshot.jpg)

## Headline findings (as of 10 Dec 2026)
- **$13.3M** in disclosed 2026 funding across **6** Cape Town AI rounds, plus **1** round whose amount wasn't disclosed (Yazi).
- The largest round is **Cue's $5M** (July), ahead of **AI Diagnostics' R85m (~$4.5–5M)** pre-Series A (April).
- Nationally, a single round dominates: Healthleap's **$38M** is about 70% of South Africa's ~$55M in disclosed AI funding. Without it, South Africa (~$17M) trails Egypt (~$22M) ([Launch Base Africa](https://launchbaseafrica.com/2026/11/03/south-africa-and-egypt-contest-africas-ai-funding-crown/)).
- President Ramaphosa has proposed a **R100m** AI venture fund plus a credit guarantee fund of similar size: potentially **R200m (~$11.8M) combined, not $200M**. So far only **R25m** (Andile Ngcaba) is pledged on record.

## What makes it different: honest data handling
This project treats "what we don't know" as a first-class feature.

| Problem | How the tracker handles it |
|---|---|
| A round with no source | It isn't shown. `js/app.js` checks every row at load time and lists any row it held back. |
| An undisclosed amount | The round is listed as "Undisclosed" and never estimated into a total. |
| A source gives a range ("$4.5m–$5m") | The lower bound is used, and the range is noted next to the row. |
| The article doesn't say when the round happened | It goes in a separate **"Month unknown"** timeline column, not a guessed month. |
| Only "Cape Town" is public, no street | The pin is dashed, sits on one city-level point, is clustered, is off by default and is kept out of the heat layer. |
| A claim couldn't be verified (e.g. a R1bn fund target) | It's left out and listed under **Known gaps** on the page. |

All 10 source articles were checked by hand against the article text, not just against search snippets.

## Features
- **Map:** Leaflet with a heat layer, sector-coloured pins and legend, clustered approximate pins, and dark-mode tiles.
- **KPIs:** total disclosed funding, round count, largest round and companies shown, all updated live by the filters.
- **Charts:** funding by startup, by sector, and by month.
- **Fund what-if slider:** hypothetical pledges are hatched and clearly separated from the R25m on record.
- **National comparison:** South Africa vs Egypt, plus this tracker's Cape Town total.
- **Sortable table:** every round, with stage, lead investor, notes and a source link.
- **Shareable views:** filters, sort order and slider value are saved in the URL, and "Copy link to this view" copies it.
- **Accessibility:**
  - Skip link and visible focus outlines.
  - Filter chips announce whether they are on, and sortable headers announce their sort order.
  - Status messages are read aloud by screen readers.
  - Keyboard-reachable map pins, plus a text list of locations beside the map.
  - Colour is never the only signal, and light and dark themes are both checked for contrast.

## Project structure
```
index.html        page structure
css/styles.css    light/dark themes, layout, chart styles
js/app.js         validation, map, charts, timeline, table, URL state
data/data.js      ALL data: companies, rounds, sources, exclusions, gaps
docs/             README assets
```

## Adding or correcting data
Edit `data/data.js`. A round looks like this:
```js
{ company: "cue", amountUSD: 5000000, amountLocal: null, stage: "Primary round",
  date: "2026-07", lead: "Knife Capital, FAM Investments (co-leads)",
  note: "The article does not name a series.",
  source: "https://..." }
```
Rows without a `source`, or with an invalid amount or date, are held back automatically, and the page says why.

## Deliberately excluded
- **Healthleap:** not Cape Town-based (it is still counted in the national comparison).
- **Refiant AI:** headquarters unclear.
- **Cerebrium:** its round was in 2025, and the company is now based in New York.

## Run locally
Open `index.html` in a browser, or serve the folder with any static server (e.g. `npx serve .`).
To publish, enable **GitHub Pages** on the `main` branch (root folder).

## Credits
Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Built with [Leaflet](https://leafletjs.com/), [Leaflet.markercluster](https://github.com/Leaflet/Leaflet.markercluster) and [Leaflet.heat](https://github.com/Leaflet/Leaflet.heat).
Funding figures belong to the linked publications. This project only links and summarises them.

## License
Code: MIT (see `LICENSE`).
