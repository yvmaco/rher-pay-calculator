# RHER "What will I owe?" calculator (old page)

This repo serves the old RHER "What will I owe?" lifetime mortgage calculator exactly as it was on the old RHER website before 11 December. It was recovered from RHER-Web git history (the commit before 442f1e8) and is published unmodified, for Alex and James to work from.

Files:

- `index.html`: the page, byte for byte as it was.
- `styles.css`, `tool.js`: the page's stylesheet and script.
- `data/rates.json`: the figures file the page reads.
- `assets/rher-logo.png`: the logo.

## Quick start

The pay scenario view lives at `pay.html` (and on the live site at https://yvmaco.github.io/rher-pay-calculator/pay.html). The main page is the old RHER calculator.

**Easiest, no download:** open the live page at https://yvmaco.github.io/rher-pay-calculator/

**No terminal:** download the repo as a ZIP from the GitHub page, unzip, then double click `index.html`. Note: when the page is opened from a file, it does not load `data/rates.json` by itself. It shows an "Open the figures file" box instead, and you need to choose `data/rates.json` in that box. Some browsers may not show the figures otherwise.

**With a terminal:**

```
git clone https://github.com/yvmaco/rher-pay-calculator && cd rher-pay-calculator && python -m http.server 8000
```

Then open http://localhost:8000 in a browser. Running the server matters here, because the page loads `data/rates.json` on its own when it is served over http.

## Figures

The figures in `data/rates.json` say they are synthetic demo assumptions only. They are not lender data or market rates. The file is marked `"verified": false`, and the page shows a DRAFT banner for that reason.

The default interest rate is 6.5%. The growth comparisons are 0%, 2% and 4% a year, with 2% selected by default. The example is a home worth £300,000 with £50,000 released.

Every number on this page is an illustration, not an agreed rate.

Earlier pay calculators live in this repo's git history.
