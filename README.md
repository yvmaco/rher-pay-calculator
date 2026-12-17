# Handoff: pay illustration calculators

## Quick start

If you are an assistant that cannot run commands, use the live link or read these steps out for James to do himself.

**Easiest, no download:** open the live page at https://yvmaco.github.io/rher-pay-calculator/ (it is the same index.html, served by GitHub Pages).

**No terminal:** download the repo as a ZIP from the GitHub page, unzip, double click index.html. Works offline.

**With a terminal:**

```
git clone https://github.com/yvmaco/rher-pay-calculator && cd rher-pay-calculator && python -m http.server 8000
```

Then open http://localhost:8000 in a browser, or skip the command and just double click index.html.

This note is for the AI assistant at James's desk. Please read it all before you help with the numbers.

## What this repo is

This repo is a small pay illustration page. I made it to help us work out a fair fee for me (Alex) for the RHER lead generation work.

It is one web page, `index.html`, with two calculators and a three month views block on it, clearly labelled:

1. **Calculator 1: slider illustration.** The referral calculator from the proposal page, built 16 December. It works out pay for clients I refer to Andy, as a share of the case value.
2. **Three month views: pessimistic, on target, above target.** A block with two toggled views, shown as buttons at its top:
   - **My pay, three month views** (shown first): a rebuild of an earlier revision, with a monthly and yearly figure for each of three views.
   - **House price growth, from the old RHER calculator**: a port of the old "What will I owe?" scenario comparison, removed 11 December. It is client figures and has nothing to do with my pay. Its interest rate (6.5%) and growth rates (0%, 2%, 4%) are synthetic demo assumptions from the old figures file (old-rates.json), not lender data or market rates.
3. **Calculator 2: the template figures model.** A second income model, with a monthly total. It uses the template figures that were on the proposal page on 16 and 17 December and were later removed. It covers client referrals, social media views, and a flat monthly fee.

There is also a short "How to use this" note at the bottom of the page, and a short section on what counts as a real lead.

**Every number on this page is an illustration, not an agreed rate.** Nothing here is a final price, a fee, or a commission share. The current RHER proposal page has no agreed numbers on purpose. This page is only for working out what the options look like.

## Where each model came from

- **Calculator 1** was on the RHER proposal page, added on 16 December.
- **Calculator 2** came from the proposal page's history. Its figures were on the page on 16 and 17 December and were then removed. They are placeholders for discussion, not a quote.
- The **£500 website handover** was a separate one-off payment. It is not part of either monthly model.

## How to get it running

You do not need to install anything.

1. Get the files. Either clone the repo with git, or download it as a ZIP from the GitHub page and unzip it.
2. Pick one of these two ways to open the page:
   - **Easiest:** double-click `index.html`. It opens in your browser from the file system. It makes no network requests, so this works offline.
   - **Local server:** open a terminal in the repo folder and run `python -m http.server 8000`. Then open http://localhost:8000 in your browser. Stop the server with Ctrl+C when you are done.

The page has no fonts, no frameworks, and no external files. Everything is inside `index.html`.

## What the calculators compute

The numbers use one fixed value in the code, the case value.

**Case value: £1,823.64.** This is the net value of a self-generated case to RHER. It is 40% of the £4,559.10 average case value, less anything paid to Alex. The 40% figure and the £4,559.10 average case value come from the figures on the RHER proposal page. If either of those changes, this value needs to change too.

### Calculator 1: referral card

- Inputs: clients referred (0 to 50, whole numbers) and example share of case value (0% to 50%, steps of 0.5%).
- Formula: **pay = clients × (share ÷ 100) × 1,823.64**
- Default: 1 client at 2% gives 1 × 0.02 × 1,823.64 = **£36.47**.

### Three month views (rebuild)

- The block has two toggled views, one at a time. The first is the rebuilt pay view described below. The second is the ported old house price view: home value, amount to release, years, and three growth rate columns with Home value, Amount owed and What's left, using the old calculator's roll-up (owed = amount × (1 + rate/100)^years, home = value × (1 + growth/100)^years, left = the larger of 0 and home minus owed).
- What it is: three columns (Pessimistic, On target, Above target), each with its own clients, counted views and completed cases, and one shared set of inputs: share of case value (default 2%), rate per 1,000 views (default £1.00) and monthly fee (default £250).
- It is a rebuild. The original "three views" revision was never saved into the site's history, so this version was written again from memory. Every figure is an illustration, not an agreed rate.
- Monthly pay = clients × (share ÷ 100) × 1,823.64 + views (thousands) × rate. The result is rounded to the penny.
- Yearly total = monthly pay × 12 + (fee × 6 if completed cases ≥ 3, otherwise 0). This assumes the fee counts for 6 of the 12 months once a view reaches 3 completed cases.
- Defaults: On target (1 client, 50 thousand views, 3 cases) gives £86.47 a month and £2,537.64 a year.

### Calculator 2: monthly total

- Inputs: clients referred this month, referral share (%), counted social media views this month (in thousands), rate per 1,000 views (£), completed cases so far, and a flat monthly fee (£, default £250).
- Formula: **total = clients × (share ÷ 100) × 1,823.64 + views (thousands) × rate + (fee if completed cases ≥ 3, otherwise 0)**
- The flat fee only counts once 3 cases have completed. The page says this next to the fee input.
- Default: 1 client at 2%, 0 views, 0 cases gives 1 × 0.02 × 1,823.64 + 0 + 0 = **£36.47**.

The results are shown in pounds with two decimal places and thousands commas.

## What this session is for

The sliders and inputs are a way to talk about the numbers. The goal of the session is to agree three things:

1. What an **underperforming** month looks like (few clients, low share).
2. What an **on target** month looks like.
3. What an **overperforming** month looks like.

Once we agree those three, we can work out a fair monthly fee for me and a fair commission share, using the calculators as the starting point. Please help James test the scenarios, but do not invent a rate. Only the numbers that Alex and James agree in the session count as a starting point for a proposal.

## Ground rules for the assistant

- Say "illustration" when you show a result. Do not present a figure as a rate, a price, or a contract term.
- Do not change the case value, the 40% figure, or the £4,559.10 average without asking me first.
- If a number on the page looks wrong, check the formula above before you change the code.
