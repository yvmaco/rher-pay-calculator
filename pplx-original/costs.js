(function(){
  const M = window.RHERModel;
  const gbp = v => (v < 0 ? '-' : '') + '\u00a3' + Math.round(Math.abs(v)).toLocaleString('en-GB');
  const base = { budget: 500, googleShare: 1 };
  const A = M.runAll(Object.assign({}, base, { feeModel: 'fixed', fixedFee: 1000 }));
  const B = M.runAll(Object.assign({}, base, { feeModel: 'hybrid', retainer: 500, pct: 0.10 }));
  const keys = ['under','on','over'];
  const rows = [
    ['Expected cases', r => r.cases.toFixed(1)],
  ];
  const tb = document.querySelector('#feeTable tbody');
  const cls = v => v >= 0 ? 'pos' : 'neg';
  let html = '';
  html += '<tr><td>Expected cases</td>' + keys.map(k => '<td class="r">' + A[k].cases.toFixed(1) + '</td>').join('') + '</tr>';
  html += '<tr><td>Option A: Alexander\'s pay</td>' + keys.map(k => '<td class="r">' + gbp(A[k].fee) + '</td>').join('') + '</tr>';
  html += '<tr><td>Option B: Alexander\'s pay</td>' + keys.map(k => '<td class="r">' + gbp(B[k].fee) + '</td>').join('') + '</tr>';
  html += '<tr class="hl"><td>Option A: RHER result</td>' + keys.map(k => '<td class="r ' + cls(A[k].netVsNothing) + '">' + gbp(A[k].netVsNothing) + '</td>').join('') + '</tr>';
  html += '<tr><td>Option B: RHER result</td>' + keys.map(k => '<td class="r ' + cls(B[k].netVsNothing) + '">' + gbp(B[k].netVsNothing) + '</td>').join('') + '</tr>';
  tb.innerHTML = html;

  const mb = document.getElementById('maxFeeBody');
  mb.innerHTML = [0,500,1000,2500].map(b => {
    const R = M.runAll({ budget: b, googleShare: M.defaultGoogleShare(b), feeModel: 'fixed', fixedFee: 0 });
    return '<tr><td>' + (b ? gbp(b) : 'Organic only (\u00a30)') + '</td>' + keys.map(k => '<td class="r">' + (R[k].maxFixedFee > 0 ? gbp(R[k].maxFixedFee) + ' a month' : 'None') + '</td>').join('') + '</tr>';
  }).join('');

  if (window.Chart) {
    const css = getComputedStyle(document.documentElement);
    Chart.defaults.font.family = "'Satoshi', sans-serif";
    Chart.defaults.color = css.getPropertyValue('--ink-2').trim();
    new Chart(document.getElementById('feeChart'), {
      type: 'bar',
      data: {
        labels: ['Under target', 'On target', 'Above target'],
        datasets: [
          { label: 'Option A: fixed \u00a31,000 a month', data: keys.map(k => Math.round(A[k].fee)), backgroundColor: css.getPropertyValue('--accent').trim(), borderRadius: 6 },
          { label: 'Option B: \u00a3500 plus 10% of case value', data: keys.map(k => Math.round(B[k].fee)), backgroundColor: css.getPropertyValue('--gold').trim(), borderRadius: 6 }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' }, title: { display: true, text: "Alexander's pay over 12 months" },
          tooltip: { callbacks: { label: c => c.dataset.label + ': ' + gbp(c.raw) } } },
        scales: { y: { ticks: { callback: v => gbp(v) }, grid: { color: '#ece6db' } }, x: { grid: { display: false } } }
      }
    });
  }
})();
