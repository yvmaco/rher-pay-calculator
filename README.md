# Handoff: pay illustration calculator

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

This repo is a small pay illustration calculator. I made it to help us work out a fair fee for me (Alex) for the RHER lead generation work.

It is one web page, `index.html`, with two calculators:

1. **Referral card.** Pay for clients I refer to Andy, as a share of the case value.
2. **Views card.** Pay for social channel views, as a rate per 1,000 views.

There is also a short "How to use this" note at the bottom of the page.

**Every number on this page is an illustration, not an agreed rate.** Nothing here is a final price, a fee, or a commission share. The current RHER proposal page has no agreed numbers on purpose. This calculator is only for working out what the options look like.

## How to get it running

You do not need to install anything.

1. Get the files. Either clone the repo with git, or download it as a ZIP from the GitHub page and unzip it.
2. Pick one of these two ways to open the page:
   - **Easiest:** double-click `index.html`. It opens in your browser from the file system. It makes no network requests, so this works offline.
   - **Local server:** open a terminal in the repo folder and run `python -m http.server 8000`. Then open http://localhost:8000 in your browser. Stop the server with Ctrl+C when you are done.

The page has no fonts, no frameworks, and no external files. Everything is inside `index.html`.

## What the calculators compute

The numbers come from one value in the code, the case value.

**Case value: £1,823.64.** This is the net value of a self-generated case to RHER. It is 40% of the £4,559.10 average case value, less anything paid to Alex. The 40% figure and the £4,559.10 average case value come from the figures on the RHER proposal page. If either of those changes, this value needs to change too.

### Referral card

- Inputs: clients referred (0 to 50, whole numbers) and example share of case value (0% to 50%, steps of 0.5%).
- Formula: **pay = clients × (share ÷ 100) × 1,823.64**
- Default: 1 client at 2% gives 1 × 0.02 × 1,823.64 = **£36.47**.

### Views card

- Inputs: views this month in thousands (0 to 500, steps of 10) and example rate per 1,000 views (£0 to £50, steps of £0.25).
- Formula: **pay = views × rate**, where views is the number of thousands on the slider.
- Default: 50 thousand views at £1.00 gives 50 × 1.00 = **£50.00**.

Both results are shown in pounds with two decimal places and thousands commas.

## What this session is for

The sliders are a way to talk about the numbers. The goal of the session is to agree three things:

1. What an **underperforming** month looks like (low clients, low views).
2. What an **on target** month looks like.
3. What an **overperforming** month looks like.

Once we agree those three, we can work out a fair monthly fee for me and a fair commission share, using the calculator as the starting point. Please help James test the scenarios, but do not invent a rate. Only the numbers that Alex and James agree in the session count as a starting point for a proposal.

## Ground rules for the assistant

- Say "illustration" when you show a result. Do not present a figure as a rate, a price, or a contract term.
- Do not change the case value, the 40% figure, or the £4,559.10 average without asking me first.
- If a number on the page looks wrong, check the formula above before you change the code.
