(function(){
  const M = window.RHERModel;
  const $ = id => document.getElementById(id);
  const gbp = v => (v < 0 ? '-' : '') + '\u00a3' + Math.round(Math.abs(v)).toLocaleString('en-GB');
  const n1 = v => (Math.round(v * 10) / 10).toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const n0 = v => Math.round(v).toLocaleString('en-GB');
  const KEYS = ['under','on','over'];
  const clone = o => JSON.parse(JSON.stringify(o));

  let state = {
    budget: 500, paidStart: 3, feeModel: 'fixed', fixedFee: 1000, retainer: 500, pct: 10, otherCosts: 0,
    caseValue: M.DEFAULTS.caseValue, share: 40, gshare: null, scenarios: clone(M.DEFAULTS.scenarios)
  };

  const ASSUMP = [
    ['clicks12', 'Google clicks a month by month 12', 1, ''],
    ['uplift', 'Website conversion uplift (x)', 0.1, ''],
    ['gCPL', 'Google CPL (\u00a3)', 5, ''],
    ['mCPL', 'Meta CPL (\u00a3)', 5, ''],
    ['orgRate', 'Organic conversion (%)', 1, 'pct'],
    ['gRate', 'Google conversion (%)', 1, 'pct'],
    ['mRate', 'Meta conversion (%)', 1, 'pct']
  ];

  function buildAssump() {
    $('assumpBody').innerHTML = ASSUMP.map(([k, label, step, t]) =>
      '<tr><td>' + label + '</td>' + KEYS.map(s => {
        const v = state.scenarios[s][k];
        return '<td><input type="number" step="' + step + '" data-s="' + s + '" data-k="' + k + '" data-t="' + t + '" value="' + (t === 'pct' ? +(v * 100).toFixed(1) : v) + '" aria-label="' + label + ' ' + s + '"></td>';
      }).join('') + '</tr>').join('');
    $('assumpBody').querySelectorAll('input').forEach(inp => inp.addEventListener('input', () => {
      let v = parseFloat(inp.value); if (isNaN(v) || v < 0) return;
      if (inp.dataset.t === 'pct') v = v / 100;
      if ((inp.dataset.k === 'gCPL' || inp.dataset.k === 'mCPL' || inp.dataset.k === 'clicks12') && v <= 0) return;
      state.scenarios[inp.dataset.s][inp.dataset.k] = v; update();
    }));
  }

  function opts(over) {
    const gs = state.gshare === null ? M.defaultGoogleShare(state.budget) : state.gshare / 100;
    return Object.assign({
      budget: state.budget, googleShare: gs, paidStart: state.paidStart,
      feeModel: state.feeModel, fixedFee: state.fixedFee, retainer: state.retainer, pct: state.pct / 100,
      otherCosts: state.otherCosts, caseValue: state.caseValue, rherShare: state.share / 100,
      scenarios: state.scenarios
    }, over || {});
  }

  // charts
  const css = getComputedStyle(document.documentElement);
  const C = { under: css.getPropertyValue('--under').trim(), on: css.getPropertyValue('--on').trim(), over: css.getPropertyValue('--over').trim(),
    gold: css.getPropertyValue('--gold').trim(), ink3: css.getPropertyValue('--ink-3').trim(), grid: '#ece6db' };
  let enqChart, moneyChart, feeCurve;
  if (window.Chart) {
    Chart.defaults.font.family = "'Satoshi', sans-serif";
    Chart.defaults.color = css.getPropertyValue('--ink-2').trim();
    const months = Array.from({ length: 12 }, (_, i) => 'M' + (i + 1));
    enqChart = new Chart($('enqChart'), {
      type: 'line',
      data: { labels: months, datasets: [
        { label: 'Above target', borderColor: C.over, backgroundColor: C.over, data: [], tension: .25, pointRadius: 2 },
        { label: 'On target', borderColor: C.on, backgroundColor: C.on, data: [], tension: .25, pointRadius: 2, borderWidth: 3 },
        { label: 'Under target', borderColor: C.under, backgroundColor: C.under, data: [], tension: .25, pointRadius: 2 },
        { label: 'Do nothing', borderColor: C.ink3, backgroundColor: C.ink3, data: [], borderDash: [6, 5], pointRadius: 0 }
      ] },
      options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
        plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: c => c.dataset.label + ': ' + n1(c.raw) + ' enquiries' } } },
        scales: { y: { beginAtZero: true, grid: { color: C.grid }, title: { display: true, text: 'Enquiries' } }, x: { grid: { display: false } } } }
    });
    moneyChart = new Chart($('moneyChart'), {
      type: 'bar',
      data: { labels: ['Under target', 'On target', 'Above target'], datasets: [
        { label: 'Media spend', stack: 'cost', backgroundColor: '#9aa6b2', data: [], borderRadius: 4 },
        { label: "Alexander's pay", stack: 'cost', backgroundColor: C.gold, data: [], borderRadius: 4 },
        { label: 'Other costs', stack: 'cost', backgroundColor: '#cfc6b6', data: [], borderRadius: 4 },
        { label: 'Extra RHER income vs doing nothing', stack: 'income', backgroundColor: C.on, data: [], borderRadius: 4 }
      ] },
      options: { responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: c => c.dataset.label + ': ' + gbp(c.raw) } } },
        scales: { y: { stacked: true, grid: { color: C.grid }, ticks: { callback: v => gbp(v) } }, x: { stacked: true, grid: { display: false } } } }
    });
    feeCurve = new Chart($('feeCurve'), {
      type: 'line',
      data: { labels: [], datasets: [
        { label: 'Above target', borderColor: C.over, backgroundColor: C.over, data: [], pointRadius: 0, tension: 0 },
        { label: 'On target', borderColor: C.on, backgroundColor: C.on, data: [], pointRadius: 0, borderWidth: 3, tension: 0 },
        { label: 'Under target', borderColor: C.under, backgroundColor: C.under, data: [], pointRadius: 0, tension: 0 },
        { label: 'Your setting', type: 'scatter', data: [], backgroundColor: '#1c2733', pointRadius: 6, pointStyle: 'rectRot' }
      ] },
      options: { responsive: true, maintainAspectRatio: false, parsing: false,
        plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { title: i => gbp(i[0].raw.x) + ' a month', label: c => c.dataset.label + ': ' + gbp(c.raw.y) } } },
        scales: { x: { type: 'linear', min: 0, max: 3000, ticks: { callback: v => gbp(v) }, grid: { display: false }, title: { display: true, text: '' } },
          y: { grid: { color: c => c.tick.value === 0 ? '#1c2733' : C.grid, lineWidth: c => c.tick.value === 0 ? 1.5 : 1 }, ticks: { callback: v => gbp(v) }, title: { display: true, text: 'RHER result, 12 months' } } } }
    });
  }

  function sync() {
    $('budget').value = state.budget; $('start').value = state.paidStart;
    $('fixedFee').value = state.fixedFee; $('retainer').value = state.retainer; $('pct').value = state.pct; $('other').value = state.otherCosts;
    $('caseValue').value = state.caseValue; $('share').value = state.share;
  }

  function update() {
    const gs = state.gshare === null ? M.defaultGoogleShare(state.budget) : state.gshare / 100;
    $('budgetOut').textContent = state.budget ? gbp(state.budget) : '\u00a30';
    $('startOut').textContent = state.paidStart;
    $('fixedOut').textContent = gbp(state.fixedFee);
    $('retOut').textContent = gbp(state.retainer);
    $('pctOut').textContent = state.pct + '%';
    $('otherOut').textContent = gbp(state.otherCosts);
    $('gshare').value = Math.round(gs * 100);
    $('gshareOut').textContent = Math.round(gs * 100) + '%';
    $('pctHint').textContent = gbp(state.caseValue * state.pct / 100) + ' on an average case, which is ' + Math.round(state.pct / state.share * 100) + '% of RHER\'s share.';
    $('splitHint').textContent = state.budget === 0 ? 'No paid ads. Website, guides, videos and free social posts only.'
      : 'Split: ' + Math.round(gs * 100) + '% Google Search, ' + Math.round((1 - gs) * 100) + '% Meta. Year 1 media spend ' + gbp(state.budget * (13 - state.paidStart)) + '.';
    document.querySelectorAll('#budgetChips button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.b === state.budget));
    $('mFixed').setAttribute('aria-pressed', state.feeModel === 'fixed');
    $('mHybrid').setAttribute('aria-pressed', state.feeModel === 'hybrid');
    $('fixedBox').hidden = state.feeModel !== 'fixed';
    $('hybridBox').hidden = state.feeModel !== 'hybrid';

    const R = M.runAll(opts());
    const on = R.on;

    // KPIs
    const feeLabel = state.feeModel === 'fixed' ? 'Fixed ' + gbp(state.fixedFee) + ' a month' : gbp(state.retainer) + ' a month plus ' + state.pct + '% of case value';
    const feeRange = state.feeModel === 'fixed' ? gbp(on.fee) : gbp(R.under.fee) + ' to ' + gbp(R.over.fee);
    $('kpis').innerHTML = [
      ['Total cost to RHER, year 1', state.feeModel === 'fixed' ? gbp(on.totalCost) : gbp(R.under.totalCost) + ' to ' + gbp(R.over.totalCost), 'Media, Alexander and other costs'],
      ['Media spend', gbp(on.media), state.budget ? 'From month ' + state.paidStart : 'Organic only'],
      ["Alexander's pay", feeRange, feeLabel],
      ['Break-even Google cost per lead', gbp(on.breakEvenCPL), 'On target. Under target ' + gbp(R.under.breakEvenCPL)]
    ].map(([k, v, s]) => '<div class="kpi"><div class="k">' + k + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></div>').join('');

    // Scenario cards
    const labels = { under: ['Under target', 'Conservative'], on: ['On target', 'Central'], over: ['Above target', 'Upside'] };
    $('scen').innerHTML = KEYS.map(k => {
      const r = R[k];
      const roi = r.totalCost > 0 ? (r.extraIncome / r.totalCost) : 0;
      return '<div class="sc ' + k + '"><h4>' + labels[k][0] + '<span>' + labels[k][1] + '</span></h4>' +
        '<div class="big">' + n0(r.enquiries) + '</div><div class="big-l">enquiries in 12 months</div>' +
        '<dl>' +
        '<dt>A month by month 12</dt><dd>' + n1(r.enqMonth12) + '</dd>' +
        '<dt>Organic / paid</dt><dd>' + n0(r.orgEnq) + ' / ' + n0(r.paidEnq) + '</dd>' +
        '<dt>Expected cases</dt><dd>' + n1(r.cases) + '</dd>' +
        '<dt>RHER income</dt><dd>' + gbp(r.income) + '</dd>' +
        '<dt>Total cost</dt><dd>' + gbp(r.totalCost) + '</dd>' +
        '<dt>Cost per case</dt><dd>' + (r.cases ? gbp(r.costPerCase) : 'n/a') + '</dd>' +
        '<dt>RHER result vs doing nothing</dt><dd class="' + (r.netVsNothing >= 0 ? 'pos' : 'neg') + '">' + gbp(r.netVsNothing) + '</dd>' +
        '<dt>Back for every \u00a31 spent</dt><dd>' + (r.totalCost > 0 ? '\u00a3' + roi.toFixed(2) : 'n/a') + '</dd>' +
        '</dl></div>';
    }).join('');

    if (!window.Chart) return;
    enqChart.data.datasets[0].data = R.over.months.map(m => m.enq);
    enqChart.data.datasets[1].data = R.on.months.map(m => m.enq);
    enqChart.data.datasets[2].data = R.under.months.map(m => m.enq);
    enqChart.data.datasets[3].data = Array(12).fill(1.6);
    enqChart.update('none');

    moneyChart.data.datasets[0].data = KEYS.map(k => Math.round(R[k].media));
    moneyChart.data.datasets[1].data = KEYS.map(k => Math.round(R[k].fee));
    moneyChart.data.datasets[2].data = KEYS.map(k => Math.round(R[k].other));
    moneyChart.data.datasets[3].data = KEYS.map(k => Math.round(R[k].extraIncome));
    moneyChart.update('none');

    // fee curve
    const fixed = state.feeModel === 'fixed';
    const xs = []; for (let x = 0; x <= (fixed ? 3000 : 2000); x += 50) xs.push(x);
    const order = ['over', 'on', 'under'];
    order.forEach((k, i) => {
      feeCurve.data.datasets[i].data = xs.map(x => {
        const r = M.run(opts(fixed ? { fixedFee: x } : { retainer: x }), state.scenarios[k]);
        return { x, y: Math.round(r.netVsNothing) };
      });
    });
    const cur = fixed ? state.fixedFee : state.retainer;
    feeCurve.data.datasets[3].data = [{ x: cur, y: Math.round(on.netVsNothing) }];
    feeCurve.options.scales.x.max = fixed ? 3000 : 2000;
    feeCurve.options.scales.x.title.text = fixed ? "Alexander's fixed monthly fee" : "Alexander's monthly retainer (plus " + state.pct + '% of case value)';
    feeCurve.update('none');
    $('feeCurveTitle').textContent = fixed ? "RHER's result at different fixed fees" : "RHER's result at different retainers";
    const be = KEYS.map(k => R[k].maxFixedFee);
    $('feeCurveNote').textContent = fixed
      ? 'Where each line crosses zero is the most RHER could pay and still break even in year 1: ' + (be[1] > 0 ? gbp(be[1]) : 'none') + ' a month on target, ' + (be[0] > 0 ? gbp(be[0]) : 'none') + ' under target and ' + (be[2] > 0 ? gbp(be[2]) : 'none') + ' above target, at this budget.'
      : 'Each line shows RHER\'s result as the retainer changes, with the case share added on top.';
  }

  // events
  const bind = (id, key, num) => $(id).addEventListener('input', e => { state[key] = num ? parseFloat(e.target.value) || 0 : e.target.value; update(); });
  bind('budget', 'budget', true); bind('start', 'paidStart', true); bind('fixedFee', 'fixedFee', true);
  bind('retainer', 'retainer', true); bind('pct', 'pct', true); bind('other', 'otherCosts', true);
  bind('caseValue', 'caseValue', true); bind('share', 'share', true);
  $('gshare').addEventListener('input', e => { state.gshare = +e.target.value; update(); });
  $('gshareAuto').addEventListener('click', e => { e.preventDefault(); state.gshare = null; update(); });
  document.querySelectorAll('#budgetChips button').forEach(b => b.addEventListener('click', () => { state.budget = +b.dataset.b; sync(); update(); }));
  $('mFixed').addEventListener('click', () => { state.feeModel = 'fixed'; update(); });
  $('mHybrid').addEventListener('click', () => { state.feeModel = 'hybrid'; update(); });
  $('resetAll').addEventListener('click', () => {
    state = { budget: 500, paidStart: 3, feeModel: 'fixed', fixedFee: 1000, retainer: 500, pct: 10, otherCosts: 0,
      caseValue: M.DEFAULTS.caseValue, share: 40, gshare: null, scenarios: clone(M.DEFAULTS.scenarios) };
    buildAssump(); sync(); update();
  });

  buildAssump(); sync(); update();
})();
