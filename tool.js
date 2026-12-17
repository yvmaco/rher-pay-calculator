'use strict';

// Percent inputs are percentages (6.5 means 6.5%, not 0.065).
const mortgageMath = (() => {
  function atYear({ amount, property, rate }, growth, year) {
    const owed = amount * (1 + rate / 100) ** year;
    const home = property * (1 + growth / 100) ** year;
    return { year, owed, home, left: Math.max(0, home - owed) };
  }
  function projectionYears(age, { projection_end_age, projection_max_years }) {
    return Math.min(projection_end_age - age, projection_max_years);
  }
  function maximumRelease(property, age, ltvByAge) {
    const lastAge = Math.max(...Object.keys(ltvByAge).map(Number));
    // Keep within the cap for whole-pound entries. No extrapolation above the last age band.
    return Math.floor(property * ltvByAge[Math.min(age, lastAge)] / 100);
  }
  function doublingTime(rate) {
    return rate === 0 ? Infinity : Math.log(2) / Math.log1p(rate / 100);
  }
  function readNumber(input) {
    return typeof input === 'number' ? input :
      typeof input === 'string' && input.trim() !== '' ? Number(input) : NaN;
  }
  function within(value, [min, max]) {
    return Number.isFinite(value) && value >= min && value <= max;
  }
  function validate(raw, data) {
    const { limits, max_ltv_by_age } = data;
    const { age, property, amount, rate, growth } = Object.fromEntries(
      ['age', 'property', 'amount', 'rate', 'growth'].map(key => [key, readNumber(raw[key])])
    );
    const errors = {};
    if (!Number.isInteger(age) || !within(age, limits.age)) errors.age = 'age';
    if (!Number.isInteger(property) || !within(property, limits.property)) errors.property = 'property';
    const cap = errors.age || errors.property ? null : maximumRelease(property, age, max_ltv_by_age);
    if (!Number.isInteger(amount) || amount < limits.minimum_release) errors.amount = 'amount';
    else if (cap !== null && amount > cap) errors.amount = 'cap';
    if (!within(rate, limits.interest_rate)) errors.rate = 'rate';
    if (!data.growth_rates.includes(growth)) errors.growth = 'growth';
    return { errors, cap, values: { age, property, amount, rate, growth } };
  }
  return { atYear, projectionYears, maximumRelease, doublingTime, validate };
})();

if (typeof module === 'object' && module.exports) module.exports = mortgageMath;
if (typeof document !== 'undefined') startTool();

function startTool() {
  const { atYear, projectionYears, doublingTime, validate } = mortgageMath;
  const $ = id => document.getElementById(id);
  const money = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });
  const decimal = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
  const compactMoney = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', notation: 'compact', maximumFractionDigits: 2 });
  const pounds = value => money.format(value);
  const fields = ['age', 'property', 'amount', 'rate', 'growth'];
  let data, rows = [], started = false, showed = false, lastGrowth, chartWidth = 0, wasOpen;
  const event = name => { if (Array.isArray(window.dataLayer)) window.dataLayer.push({ event: name }); };
  const put = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
  const years = n => `${n} ${n === 1 ? 'year' : 'years'}`;
  const setBounds = (id, [min, max]) => Object.assign($(id), { min, max });
  const getValues = () => Object.fromEntries(fields.map(key => [key, $(key).value]));

  function init(config) {
    const { limits, example, default_interest_rate, growth_rates, default_growth_rate, max_ltv_by_age } = config;
    const bands = Object.keys(max_ltv_by_age).map(Number).sort((a, b) => a - b);
    if (typeof config.verified !== 'boolean' ||
        (config.verified && (!/^\d{4}-\d{2}-\d{2}$/.test(config.as_of_date) || typeof config.source !== 'string' || !config.source.trim())) ||
        bands[0] !== limits.age[0] || bands.at(-1) > limits.age[1] ||
        bands.some((age, i) => age !== bands[0] + i || !(max_ltv_by_age[age] > 0 && max_ltv_by_age[age] <= 100)) ||
        growth_rates.length !== 3 || new Set(growth_rates).size !== 3 || growth_rates.some(rate => !Number.isFinite(rate) || rate < 0) ||
        !Number.isInteger(limits.comparison_year) || limits.comparison_year < 1 ||
        projectionYears(limits.age[1], limits) < 1 ||
        Object.keys(validate({ ...example, rate: default_interest_rate, growth: default_growth_rate }, config).errors).length) {
      throw new Error('Invalid illustration figures');
    }
    data = config;
    setBounds('age', limits.age);
    setBounds('property', limits.property);
    setBounds('rate', limits.interest_rate);
    $('amount').min = $('amount-slider').min = limits.minimum_release;
    fields.slice(0, 3).forEach(key => { $(key).value = example[key]; });
    $('rate').value = default_interest_rate;
    $('growth').replaceChildren(...growth_rates.map(g => new Option(`${g}% a year`, g)));
    $('growth').value = lastGrowth = default_growth_rate;
    put('age-help', `Enter an age from ${limits.age[0]} to ${limits.age[1]}.`);
    put('property-help', `Enter ${pounds(limits.property[0])} to ${pounds(limits.property[1])} in whole pounds.`);
    put('rate-help', `Enter a rate from ${limits.interest_rate[0]}% to ${limits.interest_rate[1]}%.`);
    $('offline').hidden = $('load').hidden = true;
    $('details').hidden = $('result').hidden = false;
    if (data.verified) {
      const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${data.as_of_date}T00:00:00Z`));
      put('source', `Figures as of ${date}. Source: ${data.source}`);
      $('source').hidden = true; // Reveal only after the figures have rendered successfully.
    }
    render();
    $('draft').hidden = data.verified;
    $('source').hidden = !data.verified;
    document.querySelectorAll('.print-draft').forEach(banner => { banner.hidden = data.verified; });
  }

  function render(announce = false) {
    $('age-joint').hidden = $('application').value !== 'joint';
    const { errors, cap, values } = validate(getValues(), data);
    const { age, property, rate, amount, growth } = values;
    const { limits, growth_rates } = data;
    const messages = {
      age: `Enter a whole age from ${limits.age[0]} to ${limits.age[1]}.`,
      property: $('property-help').textContent,
      amount: `Enter an amount of at least ${pounds(limits.minimum_release)} in whole pounds.`,
      cap: `Enter ${pounds(cap ?? 0)} or less for this example.`,
      rate: $('rate-help').textContent
    };
    let firstError;
    fields.slice(0, 4).forEach(key => {
      const error = $(`${key}-error`);
      const invalid = Boolean(errors[key]);
      const message = invalid ? messages[errors[key]] : '';
      if (invalid && !firstError) firstError = message;
      put(error.id, message);
      error.hidden = !invalid;
      $(key).setAttribute('aria-invalid', String(invalid));
    });
    const slider = $('amount-slider');
    slider.disabled = cap === null || cap < limits.minimum_release;
    if (cap !== null) {
      $('amount').max = slider.max = cap;
      slider.value = Number.isFinite(amount) ? amount : limits.minimum_release;
      slider.setAttribute('aria-valuetext', pounds(Number(slider.value)));
    } else {
      $('amount').removeAttribute('max');
      slider.removeAttribute('aria-valuetext');
    }
    put('cap', cap === null ? 'Enter a valid age and home value to see the maximum.' :
      `Maximum for this illustration: ${pounds(cap)}.${age > Math.max(...Object.keys(data.max_ltv_by_age).map(Number)) ? ' This uses the last age band in the figures.' : ''}`);
    const valid = !Object.keys(errors).length;
    $('result-content').hidden = $('breakdown').hidden = $('jump-result').hidden = !valid;
    $('invalid-result').hidden = valid;
    if (announce) put('error-announcement', firstError || '');
    if (!valid) {
      rows = [];
      put('result-announcement', '');
      return false;
    }

    const span = projectionYears(age, limits);
    const comparison = limits.comparison_year;
    const headlineYear = Math.min(comparison, span);
    const headline = atYear(values, growth, headlineYear);
    put('headline', `If you released ${pounds(amount)} today, you could owe about ${pounds(headline.owed)} after ${years(headlineYear)}, if no payments are made.`);
    const doubling = doublingTime(rate);
    put('doubling', doubling === Infinity ? 'At 0% interest, the amount you owe does not grow.' :
      `At this rate, the amount you owe roughly doubles in about ${decimal.format(doubling)} years.`);
    put('print-inputs', `${$('application').selectedOptions[0].text} application. Youngest homeowner: ${age}. Starting home value: ${pounds(property)}. Release: ${pounds(amount)}. Annual interest: ${rate}%.`);
    put('timeline-context', `Years 1 to ${span}, assuming ${growth}% house price growth a year.`);
    put('year-caption', `Annual figures at ${growth}% house price growth, rounded to the nearest pound.`);
    rows = Array.from({ length: span }, (_, i) => atYear(values, growth, i + 1));
    $('year-rows').innerHTML = rows.map(({ year, owed, home, left }) =>
      `<tr${year === headlineYear ? ' class="milestone"' : ''}><th scope="row">${year}</th><td>${wrapMoney(owed)}</td><td>${wrapMoney(home)}</td><td>${wrapMoney(left)}</td></tr>`).join('');
    drawChart();
    put('comparison-title', `Compare home values after ${years(comparison)}`);
    $('scenarios').innerHTML = growth_rates.map(option => {
      const row = atYear(values, option, comparison);
      return `<section class="scenario${option === growth ? ' selected' : ''}"><h4>${option}% a year${option === growth ? '<span class="sr-only"> (selected)</span>' : ''}</h4><dl><dt>Home value</dt><dd>${wrapMoney(row.home)}</dd><dt>Amount owed</dt><dd>${wrapMoney(row.owed)}</dd><dt>What’s left</dt><dd>${wrapMoney(row.left)}</dd></dl></section>`;
    }).join('');
    const family = atYear(values, growth, comparison);
    const shortfall = family.owed > family.home;
    put('family', shortfall ? `For your family: at ${growth}% house price growth, there could be nothing left from the home’s value after ${years(comparison)}.` :
      `For your family: at ${growth}% house price growth, about ${pounds(family.left)} could be left from the home’s value after ${years(comparison)}, before any costs.`);
    put('shortfall', 'In this example, the amount owed would be higher than the home’s value.');
    $('shortfall').hidden = !shortfall;
    $('comparison-note').hidden = span >= comparison;
    put('comparison-note', `This ${comparison}-year comparison goes beyond the ${span}-year period shown in the chart and table.`);
    if (announce) put('result-announcement', `${$('headline').textContent} ${$('family').textContent}${shortfall ? ' ' + $('shortfall').textContent : ''}`);
    if (!showed) { event('result_shown'); showed = true; }
    return true;
  }

  // Allow long pound amounts to wrap between groups at narrow widths.
  const wrapMoney = value => pounds(value).replaceAll(',', ',<wbr>');

  function drawChart(width = $('chart').clientWidth) {
    if (!rows.length || width < 2) return;
    chartWidth = width;
    const chart = $('chart');
    const height = 224, left = 77, right = width - 13, top = 16, bottom = 186;
    const peak = Math.max(...rows.flatMap(row => [row.owed, row.home, row.left]));
    const unit = 10 ** Math.floor(Math.log10(peak / 4));
    const tick = [1, 2, 2.5, 5, 10].map(n => n * unit).find(n => n >= peak / 4);
    const x = year => left + (year - 1) * (right - left) / (rows.length - 1 || 1);
    const y = value => bottom - value * (bottom - top) / (4 * tick);
    chart.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const grid = Array.from({ length: 5 }, (_, i) => {
      const pos = y(i * tick);
      return `<line x1="${left}" x2="${right}" y1="${pos}" y2="${pos}" class="grid-line"/><text x="${left - 8}" y="${pos + 5}" text-anchor="end">${compactMoney.format(i * tick)}</text>`;
    }).join('');
    const labels = [...new Set([1, Math.ceil(rows.length / 2), rows.length])].map((year, i, all) =>
      `<text x="${x(year)}" y="213" text-anchor="${i === 0 ? 'start' : i === all.length - 1 ? 'end' : 'middle'}">Year ${year}</text>`).join('');
    const lines = ['home', 'left', 'owed'].map(key =>
      `<polyline class="line-${key}" points="${rows.map(row => `${x(row.year)},${y(row[key])}`).join(' ')}"/><circle class="end-${key}" ${key === 'left' ? 'r="4.5"' : 'r="3"'} cx="${x(rows.length)}" cy="${y(rows.at(-1)[key])}"/>`).join('');
    chart.innerHTML = grid + lines + labels;
  }

  $('inputs').addEventListener('input', eventObject => {
    if (!started) { event('tool_started'); started = true; }
    if (eventObject.target === $('amount-slider')) $('amount').value = $('amount-slider').value;
    render();
  });
  $('inputs').addEventListener('change', () => {
    if (!started) { event('tool_started'); started = true; }
    const growth = Number($('growth').value);
    if (lastGrowth !== growth) { event('scenario_changed'); lastGrowth = growth; }
    render(true);
  });
  $('inputs').addEventListener('submit', e => {
    e.preventDefault();
    if (render(true)) $('result-title').focus();
    else $('inputs').querySelector('[aria-invalid="true"]')?.focus();
  });
  document.querySelectorAll('[data-event]').forEach(link => link.addEventListener('click', () => event(link.dataset.event)));
  new ResizeObserver(() => {
    const width = $('chart').clientWidth;
    if (width !== chartWidth) drawChart(width);
  }).observe($('chart'));
  window.addEventListener('beforeprint', () => {
    wasOpen = $('year-details').open;
    $('year-details').open = true;
    if (rows.length) drawChart($('chart').clientWidth);
  });
  window.addEventListener('afterprint', () => { $('year-details').open = wasOpen; });

  function loadError() {
    $('load').hidden = false;
    put('load', 'The illustration figures could not be opened. Check data/rates.json and try again.');
  }
  if (location.protocol === 'file:') {
    $('offline').hidden = false;
    $('load').hidden = true;
    $('data-file').addEventListener('change', async () => {
      try {
        const file = $('data-file').files[0];
        if (file) init(JSON.parse(await file.text()));
      } catch { loadError(); }
    });
  } else {
    $('load').hidden = false;
    fetch('data/rates.json', { credentials: 'omit' })
      .then(response => { if (!response.ok) throw new Error('Figures unavailable'); return response.json(); })
      .then(init).catch(loadError);
  }
}
