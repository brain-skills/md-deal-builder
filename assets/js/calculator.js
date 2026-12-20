'use strict';

const $ = (id) => document.getElementById(id);
const language = document.documentElement.lang;
const nf = new Intl.NumberFormat(language, { maximumFractionDigits: 0 });
const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const dollarsAndCents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
function money(n) {
  if (!Number.isFinite(n)) return '—';
  return (Math.round(n * 100) % 100 ? dollarsAndCents : dollars).format(n);
}
const rateMoney = money;
const t = (key, values = {}) => TEXT[key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
let tab = 'school',
  displayedRows = [];
function safe(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
}
function price() {
  const n = Number($('priceRange').value);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}
function syncPriceRange() {
  const range = $('priceRange'),
    output = $('priceValue'),
    p = price();
  output.textContent = rateMoney(p);
  range.setAttribute('aria-valuetext', rateMoney(p) + ' ' + t('perStudentYear'));
  const ratio = (p - Number(range.min)) / (Number(range.max) - Number(range.min));
  range.style.setProperty('--price-progress', ratio * 100 + '%');
  const width = range.clientWidth;
  if (!width) return;
  const thumbSize = parseFloat(getComputedStyle(range).getPropertyValue('--price-thumb-size')),
    thumbX = thumbSize / 2 + (width - thumbSize) * ratio,
    bubbleLeft = Math.max(0, Math.min(width - output.offsetWidth, thumbX - output.offsetWidth / 2));
  output.style.left = bubbleLeft + 'px';
  output.style.setProperty('--pointer-x', thumbX - bubbleLeft + 'px');
}
function metric(title, value, note, type) {
  return `<div class="metric"><div class="metrichead"><span class="metriclabel">${title}</span><span class="metricico">${icon(type)}</span></div><div class="metricvalue">${value}</div><div class="metricnote">${note}</div></div>`;
}
function showTable(headers, rows, barColumn = false) {
  displayedRows = rows;
  const columns = barColumn ? [headers[0], t('distributionHeader'), ...headers.slice(1)] : headers;
  $('tHead').innerHTML =
    '<tr>' +
    columns
      .map(
        (h, i) =>
          '<th scope="col" class="' +
          (barColumn && i === 1 ? 'bucket-column' : i ? 'num' : '') +
          '">' +
          safe(h) +
          '</th>'
      )
      .join('') +
    '</tr>';
  $('tBody').innerHTML = rows
    .map(
      (row) =>
        '<tr class="' +
        (row.total ? 'totalrow' : row.muted ? 'mutedrow' : '') +
        '">' +
        row.cells
          .map(
            (v, i) =>
              '<td class="' +
              (i ? 'num' : 'strong') +
              '">' +
              safe(v) +
              '</td>' +
              (barColumn && i === 0
                ? '<td class="bucket-column">' +
                  (row.bar !== undefined
                    ? '<span class="bucketbar" aria-hidden="true"><span class="bucketfill" data-width="' +
                      row.bar +
                      '"></span></span>'
                    : '') +
                  '</td>'
                : '')
          )
          .join('') +
        '</tr>'
    )
    .join('');
  for (const bar of $('tBody').querySelectorAll('.bucketfill')) bar.style.width = bar.dataset.width + '%';
}
function periodAmounts(annualCents) {
  return [money(Math.round(annualCents / 12) / 100), money(annualCents / 100)];
}
function revenueMetrics(state, note) {
  const [monthly, annual] = periodAmounts(state.annualCents);
  if (state.valid && state.extrasAnnualCents)
    note = t('includesExtras', { amount: money(state.extrasAnnualCents / 100) });
  return (
    metric(t('monthMetric'), monthly, t('monthlyNote'), 'month') +
    metric(t('yearMetric'), annual, note, 'year')
  );
}
function renderGeneric(state) {
  const { rate, annualCents, extrasMonthlyCents, extrasOneTimeCents } = state;
  const s = state.schools, total = state.config.students;
  const average = (total / s).toLocaleString(language, {maximumFractionDigits: 1});
  $('rangePanel').hidden = false;
  $('tabs').hidden = true;
  const parts = [state.rateCents * total, state.extrasAnnualCents - extrasOneTimeCents, extrasOneTimeCents];
  parts.forEach((cents,i) => {
    $('distribution').children[i].style.flexGrow = state.valid ? cents : 0;
    $('amounts').children[i].querySelector('dd').textContent = state.valid ? money(cents / 100) : '—';
  });
  $('districtHint').hidden = true;
  $('districtHint').textContent = '';
  $('tableTitle').textContent = t('genericTitle');
  $('tableSubtitle').textContent = t('genericSubtitle', { schools: nf.format(s), students: nf.format(total) });
  $('sourcePill').hidden = false;
  $('sourcePill').className = 'pill';
  $('sourcePill').textContent = t('plan');
  $('metrics').innerHTML =
    metric(t('schoolsMetric'), nf.format(s), t('scopeNote'), 'schools') +
    metric(t('studentsMetric'), nf.format(total), t('perSchool', { students: average }), 'students') +
    revenueMetrics(state, t('rateNote', { price: rateMoney(rate) }));
  const rows = [
    {
      total: true,
      cells: [nf.format(s), nf.format(total), average, rateMoney(rate), ...periodAmounts(annualCents)],
    },
  ];
  showTable(
    [
      'schoolsHeader',
      'studentsTotalHeader',
      'averageHeader',
      'rateHeader',
      'monthHeader',
      'yearHeader',
    ].map((k) => t(k)),
    rows
  );
  $('explanation').textContent = t('genericExplanation', {
    students: nf.format(total),
    price: rateMoney(rate),
    extras: state.valid
      ? (extrasMonthlyCents ? t('invExtrasCalc', { price: money(extrasMonthlyCents / 100) }) : '') +
        (state.extrasYearlyCents ? t('invHostingCalc', { price: money(state.extrasYearlyCents / 100) }) : '') +
        (extrasOneTimeCents ? t('invOnceCalc', { price: money(extrasOneTimeCents / 100) }) : '')
      : '',
    annual: money(annualCents / 100),
  });
  $('sourceDescription').hidden = true;
  $('sourceLinks').hidden = true;
  $('sourceLinks').innerHTML = '';
}
function buildGroups(d, rateCents) {
  const groups = buckets
    .map((b) => {
      const rows = d.rows.filter((r) => r.count >= b.a && r.count <= b.b);
      const students = rows.reduce((a, r) => a + r.count, 0);
      return {
        name:
          b.a === 0
            ? t('under199')
            : b.b === Infinity
              ? nf.format(b.a) + '+'
              : nf.format(b.a) + '–' + nf.format(b.b),
        schools: rows.length,
        students,
        average: rows.length ? Math.round(students / rows.length) : 0,
      };
    })
    .filter((x) => x.schools > 0);
  const max = Math.max(1, ...groups.map((g) => g.schools));
  return groups.map((g) => ({
    bar: (100 * g.schools) / max,
    cells: [g.name, nf.format(g.schools), nf.format(g.average), ...periodAmounts(g.students * rateCents)],
  }));
}
function renderDistrict(d, state) {
  const { rateCents, annualCents, extrasAnnualCents } = state;
  const rows = d.rows,
    listed = rows.reduce((a, r) => a + r.count, 0),
    diff = d.total - listed;
  $('rangePanel').hidden = true;
  $('districtHint').hidden = false;
  $('districtHint').textContent = t('districtHint', {
    county: d.county,
    year: d.year,
    schools: nf.format(d.schools),
  });
  $('metrics').innerHTML =
    metric(t('districtSchools'), nf.format(d.schools), t('registryNote'), 'schools') +
    metric(t('studentsMetric'), nf.format(d.total), t('yearNote', { year: d.year }), 'students') +
    revenueMetrics(state, t('allSchools'));
  $('tableTitle').textContent = d.name;
  $('tableSubtitle').textContent = t('districtSubtitle', {
    schools: nf.format(d.schools),
    year: d.year,
    county: d.county,
  });
  $('sourcePill').hidden = true;
  $('tabs').hidden = false;
  const grouped = tab === 'group';
  const result = grouped
    ? buildGroups(d, rateCents)
    : rows
        .slice()
        .sort((a, b) => a.count - b.count)
        .map((r) => ({
          cells: [r.name, '1', nf.format(r.count), ...periodAmounts(r.count * rateCents)],
        }));
  if (diff)
    result.push({
      muted: true,
      cells: [t('unallocated'), '—', grouped ? '—' : nf.format(diff), ...periodAmounts(diff * rateCents)],
    });
  if (state.valid && extrasAnnualCents)
    result.push({ cells: [t('invAddons'), '—', '—', ...periodAmounts(extrasAnnualCents)] });
  result.push({
    total: true,
    cells: [
      t('total'),
      nf.format(d.schools),
      grouped ? t('totalStudents', { students: nf.format(d.total) }) : nf.format(d.total),
      ...periodAmounts(annualCents),
    ],
  });
  const headers = grouped
    ? ['studentsSchoolHeader', 'schoolsHeader', 'averageHeader', 'monthHeader', 'yearHeader']
    : ['schoolHeader', 'schoolsHeader', 'studentsHeader', 'monthHeader', 'yearHeader'];
  showTable(
    headers.map((k) => t(k)),
    result,
    grouped
  );
  $('explanation').textContent =
    t('districtExplanation') +
    (diff
      ? t('reconciliation', {
          listed: nf.format(listed),
          total: nf.format(d.total),
          difference: nf.format(diff),
        })
      : '');
  $('sourceDescription').hidden = false;
  $('sourceLinks').hidden = false;
  $('sourceDescription').textContent = t('districtSource', {
    year: d.year,
    source: t(d.year === '2024–2025' ? 'source2024' : 'source2025'),
    note: (language === 'en' ? ENROLLMENT_NOTES_EN[d.id] : d.note) || '',
  });
  const link = (url, label) =>
    `<a href="${safe(url)}" target="_blank" rel="noopener noreferrer">${safe(label)}</a>`;
  $('sourceLinks').innerHTML =
    '<div class="school-source-links">' +
    link(d.source, t('schoolLink')) +
    link(PE_URL, t('officialLink')) +
    '</div>';
}
function syncStepButtons() {
  document.querySelectorAll('.range-step').forEach((button) => {
    const range = $(button.dataset.range),
      value = Number(range.value),
      direction = Number(button.dataset.direction);
    button.disabled = direction < 0 ? value <= Number(range.min) : value >= Number(range.max);
    const label = t(button.dataset.label);
    button.setAttribute('aria-label', label);
    button.title = label;
  });
}
function render() {
  document
    .querySelectorAll('.range-panel input[type=range]')
    .forEach((range) =>
      range.style.setProperty(
        '--range-progress',
        ((Number(range.value) - Number(range.min)) / (Number(range.max) - Number(range.min))) * 100 + '%'
      )
    );
  syncPriceRange();
  syncStepButtons();
  const d = DISTRICTS.find((x) => x.id === $('district').value);
  const state = pricingState();
  selectPricingTab(pricingTab);
  if (d) renderDistrict(d, state);
  else renderGeneric(state);
  renderInflation(state.config, state.cpi);
  renderPricing(state);
  document.dispatchEvent(new CustomEvent('pricing:render', {detail:state}));
}
function initializeLabels() {
  document.title = t('estimateTitle');
  document.querySelector('meta[name="description"]').content = t('description');
  document.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  $('pageHeading').innerHTML = t('heading');
  $('pricingNote').innerHTML = t('boxnote');
  $('district').setAttribute('aria-label', t('districtSelect'));
  $('printBtn').title = t('printTitle');
  $('printBtn').setAttribute('aria-label',t('printTitle'));
  render();
  document.dispatchEvent(new Event('pricing:language'));
}
$('district').options.length = 1;
for (const d of DISTRICTS) {
  const option = document.createElement('option');
  option.value = d.id;
  option.textContent = t('districtOption', d);
  $('district').appendChild(option);
}
$('district').addEventListener('change', () => {
  salesTax.reset();
  tab = 'school';
  if (!$('district').value && pricingTab !== 'extras') selectPricingTab('scope');
  syncTabs();
  render();
});
document.querySelectorAll('.range-step').forEach((button) =>
  button.addEventListener('click', () => {
    const range = $(button.dataset.range);
    Number(button.dataset.direction) < 0 ? range.stepDown() : range.stepUp();
    range.dispatchEvent(new Event('input', { bubbles: true }));
  })
);
$('priceRange').addEventListener('input', render);
$('schools').addEventListener('input', render);
$('students').addEventListener('input', render);
new ResizeObserver(syncPriceRange).observe($('priceRange'));
function syncTabs() {
  document.querySelectorAll('.tab').forEach((b) => {
    const active = b.dataset.tab === tab;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
}
document.querySelectorAll('.tab').forEach((b) =>
  b.addEventListener('click', () => {
    tab = b.dataset.tab;
    syncTabs();
    render();
  })
);
$('printBtn').addEventListener('click', () => {
  document.dispatchEvent(new Event('pricing:close-menus'));
  if (pricingReady()) window.print();
});
