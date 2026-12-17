/* RHER lead generation model. Mirrors RHER-Lead-Generation-Cost-Model.xlsx (11 December 2026). */
(function (root) {
  const DEFAULTS = {
    caseValue: 4559.10,      // average case value, 407-case cohort
    rherShare: 0.40,         // network 10%, adviser 50%, RHER 40%
    baseClicks: 45,          // Google organic clicks a month (Search Console)
    baseEnquiries: 1.6,      // website enquiries a month
    paidStart: 3,            // month paid media starts
    learnMonths: 2,          // learning months after paid starts
    learnFactor: 1.5,        // CPL multiplier while learning
    otherCosts: 0,           // other monthly costs
    scenarios: {
      under:  { label: 'Under target', short: 'Conservative', clicks12: 65,  uplift: 1.2, gCPL: 150, mCPL: 60, orgRate: 0.10, gRate: 0.05, mRate: 0.02 },
      on:     { label: 'On target',    short: 'Central',      clicks12: 100, uplift: 1.5, gCPL: 100, mCPL: 40, orgRate: 0.15, gRate: 0.08, mRate: 0.03 },
      over:   { label: 'Above target', short: 'Upside',       clicks12: 150, uplift: 1.8, gCPL: 70,  mCPL: 25, orgRate: 0.20, gRate: 0.12, mRate: 0.05 }
    }
  };

  // Google share used by the plan for each preset budget; custom budgets interpolate.
  function defaultGoogleShare(budget) {
    if (budget <= 500) return 1;
    if (budget <= 1000) return 1 - 0.25 * (budget - 500) / 500;
    if (budget <= 2500) return 0.75 - 0.05 * (budget - 1000) / 1500;
    return 0.7;
  }

  function run(opts, sc) {
    const o = Object.assign({}, DEFAULTS, opts);
    const months = [];
    let t = { clicks: 0, orgEnq: 0, orgCases: 0, media: 0, gEnq: 0, mEnq: 0, paidCases: 0 };
    for (let m = 1; m <= 12; m++) {
      const clicks = o.baseClicks + (sc.clicks12 - o.baseClicks) * m / 12;
      const orgEnq = o.baseEnquiries * clicks / o.baseClicks * (m === 1 ? 1 : sc.uplift);
      const orgCases = orgEnq * sc.orgRate;
      const media = m >= o.paidStart ? o.budget : 0;
      const lf = (m >= o.paidStart && m < o.paidStart + o.learnMonths) ? o.learnFactor : 1;
      const gEnq = media * o.googleShare / (sc.gCPL * lf);
      const mEnq = media * (1 - o.googleShare) / (sc.mCPL * lf);
      const paidCases = gEnq * sc.gRate + mEnq * sc.mRate;
      months.push({ m, clicks, orgEnq, paidEnq: gEnq + mEnq, enq: orgEnq + gEnq + mEnq, cases: orgCases + paidCases, media });
      t.clicks += clicks; t.orgEnq += orgEnq; t.orgCases += orgCases; t.media += media;
      t.gEnq += gEnq; t.mEnq += mEnq; t.paidCases += paidCases;
    }
    const perCase = o.caseValue * o.rherShare;
    const enquiries = t.orgEnq + t.gEnq + t.mEnq;
    const cases = t.orgCases + t.paidCases;
    const income = cases * perCase;
    const baselineCases = o.baseEnquiries * 12 * sc.orgRate;
    const baselineEnq = o.baseEnquiries * 12;
    const extraCases = cases - baselineCases;

    // Alexander's pay
    let fee;
    if (o.feeModel === 'hybrid') {
      fee = o.retainer * 12 + o.pct * o.caseValue * cases;
    } else {
      fee = o.fixedFee * 12;
    }
    const other = o.otherCosts * 12;
    const totalCost = t.media + fee + other;
    const extraIncome = extraCases * perCase;
    return {
      months, perCase, enquiries, baselineEnq, orgEnq: t.orgEnq, paidEnq: t.gEnq + t.mEnq,
      enqMonth12: months[11].enq, cases, baselineCases, extraCases, income, extraIncome,
      media: t.media, fee, other, totalCost,
      net: income - totalCost,
      netVsNothing: extraIncome - totalCost,
      costPerCase: cases ? totalCost / cases : 0,
      breakEvenCPL: perCase * sc.gRate,
      maxFixedFee: Math.max(0, (extraIncome - t.media - other) / 12)
    };
  }

  function runAll(opts) {
    const s = opts.scenarios || DEFAULTS.scenarios;
    return { under: run(opts, s.under), on: run(opts, s.on), over: run(opts, s.over) };
  }

  root.RHERModel = { DEFAULTS, run, runAll, defaultGoogleShare };
  if (typeof module !== 'undefined') module.exports = root.RHERModel;
})(typeof window !== 'undefined' ? window : globalThis);
