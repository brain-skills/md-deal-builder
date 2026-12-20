'use strict';

// This is the standalone document sent to the district, not a stylesheet for index.html.
// Keep its resources self-contained so printing works without the repository or a web server.
const invoiceStyle = `* {
  box-sizing: border-box;
}
:root {
  --ink: #212f3e;
  --body: #4b6070;
  --muted: #596f7b;
  --line: #dce5e9;
  --paper: #fff;
  --panel: #f5f8f9;
  --green: #10674c;
  --tint: #eaf6f0;
  --blue: #176b9b;
}
@media screen {
  html[data-theme="dark"] {
    color-scheme: dark;
    --ink: #e2e6ec;
    --body: #c3cbd6;
    --muted: #a9b4c5;
    --line: #41434b;
    --paper: #202024;
    --panel: #19191d;
    --green: #65d59e;
    --tint: #22322c;
    --blue: #82c0e4;
  }
}
body {
  margin: 0;
  background: var(--paper);
  color: var(--ink);
  font:
    14px/1.45 Inter,
    Arial,
    sans-serif;
  font-variant-numeric: tabular-nums;
  -webkit-font-smoothing: antialiased;
}
main {
  position: relative;
  padding: 38px 42px 26px;
  background: var(--paper);
  overflow: hidden;
}
main:before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 5px;
  background: linear-gradient(100deg, #249fdd, #35b67f);
}
header,
.total,
footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
}
header {
  padding-bottom: 25px;
  border-bottom: 1px solid var(--line);
}
.logo {
  width: 270px;
  max-width: 40%;
  flex: none;
}
.logo svg {
  display: block;
  width: min(218px, 100%);
  height: auto;
}
.logo small {
  margin-top: 7px;
  overflow-wrap: anywhere;
}
.payment {
  padding: 14px 0;
  border-top: 1px solid var(--line);
  overflow-wrap: anywhere;
  break-inside: avoid;
}
.payment p {
  white-space: pre-line;
  font-size: 13px;
}
.payment b {
  color: var(--ink);
}
.draft {
  margin: 0 0 16px;
  font-size: 16px;
  font-weight: 700;
  color: var(--blue);
  text-align: center;
  text-transform: uppercase;
  letter-spacing: .12em;
}
.pair {
  overflow-wrap: anywhere;
}
header div:last-child {
  text-align: right;
  min-width: 0;
}
h1 {
  margin: 0;
  font-size: 28px;
  letter-spacing: -0.045em;
  line-height: 1.2;
}
h2 {
  margin: 0;
  font-size: 17px;
  letter-spacing: -0.025em;
}
p {
  margin: 4px 0 0;
  color: var(--body);
}
small {
  display: block;
  color: var(--muted);
  font-size: 12px;
  font-weight: 450;
  margin-top: 3px;
}
b,
strong {
  font-weight: 680;
}
header b {
  color: var(--blue);
}
header p,
.pair p,
.amounts td:first-child,
.total,
.cpi {
  overflow-wrap: anywhere;
}
.pair {
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: 28px;
  margin: 24px 0;
}
.label {
  font-size: 11px;
  letter-spacing: 0.075em;
  text-transform: uppercase;
  font-weight: 700;
  color: var(--muted);
}
.pair b {
  display: block;
  font-size: 16px;
  letter-spacing: -0.02em;
  color: var(--ink);
}
.counts {
  display: grid;
  grid-template-columns: 1fr 1fr 1.65fr;
  padding: 16px 0;
  background: var(--panel);
  border-radius: 9px;
  margin: 0 0 25px;
}
.counts > div {
  padding: 0 18px;
  display: grid;
  align-content: space-between;
  gap: 3px;
  min-width: 0;
}
.counts > div + div {
  border-left: 1px solid var(--line);
}
.counts b {
  font-size: 21px;
  letter-spacing: -0.04em;
  overflow-wrap: anywhere;
}
.counts > div:last-child b {
  color: var(--green);
}
table {
  border-collapse: collapse;
  width: 100%;
  margin-top: 10px;
  font-size: 13px;
  table-layout: fixed;
}
th,
td {
  text-align: right;
  border-bottom: 1px solid var(--line);
  padding: 11px 12px;
  overflow-wrap: anywhere;
}
th {
  font-size: 11px;
  font-weight: 620;
  color: var(--body);
  background: var(--panel);
}
td:first-child,
th:first-child {
  text-align: left;
  width: 48%;
}
td + td,
th + th {
  border-left: 1px solid var(--line);
}
td:last-child {
  font-weight: 650;
}
tr {
  break-inside: avoid;
}
.total {
  padding: 18px;
  margin-top: 16px;
  border-radius: 9px;
  background: var(--tint);
  color: var(--green);
}
.total b {
  font-size: 15px;
}
.total strong {
  font-size: 28px;
  letter-spacing: -0.04em;
  text-align: right;
  line-height: 1.15;
}
.cpi {
  padding: 18px 0;
  color: var(--body);
  font-size: 12px;
  line-height: 1.55;
}
.cpi b {
  font-weight: 650;
  color: var(--ink);
}
.cpi p {
  margin: 3px 0;
}
footer {
  border-top: 1px solid var(--line);
  padding-top: 15px;
  font-size: 11.5px;
  color: var(--muted);
}
footer b {
  white-space: nowrap;
  color: var(--body);
}
@media screen and (max-width: 820px) {
  main {
    padding: 28px 24px;
  }
}
@media screen and (max-width: 620px) {
  body {
    font-size: 13px;
  }
  main {
    padding: 22px 14px;
  }
  header,
  footer,
  .total {
    align-items: start;
    flex-direction: column;
    gap: 9px;
  }
  header div:last-child {
    text-align: left;
  }
  header {
    padding-bottom: 14px;
  }
  .logo {
    width: 165px;
    max-width: 75%;
  }
  h1 {
    font-size: 23px;
    margin-top: 9px;
  }
  .pair {
    grid-template-columns: 1fr;
    gap: 12px;
    margin: 16px 0;
  }
  .pair b {
    font-size: 14px;
  }
  .counts {
    grid-template-columns: 1fr 1fr;
    margin-bottom: 18px;
    gap: 10px 0;
    padding: 12px 0;
  }
  .counts > div {
    padding: 0 12px;
  }
  .counts > div:last-child {
    grid-column: 1/-1;
    border: 0;
  }
  .counts b {
    font-size: 18px;
  }
  h2 {
    font-size: 15px;
  }
  table {
    font-size: 11px;
  }
  th,
  td {
    padding: 8px 4px;
  }
  th {
    font-size: 10px;
  }
  td:first-child,
  th:first-child {
    width: 39%;
  }
  th:nth-child(2) {
    width: 24%;
  }
  td small {
    font-size: 10px;
  }
  .total {
    padding: 12px;
  }
  .total strong {
    font-size: 23px;
    text-align: left;
  }
  .cpi {
    font-size: 11.5px;
  }
}
@media screen and (max-width: 350px) {
  td {
    font-size: 10px;
    letter-spacing: -0.02em;
  }
  td:first-child,
  th:first-child {
    width: 40%;
  }
  th:nth-child(2) {
    width: 23%;
  }
}
@page {
  size: letter;
  margin: 13mm;
}
@media print {
  * {
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  body {
    background: white;
    font-size: 12px;
    /* Keep amounts, dates and contact details searchable when printed to PDF. */
    font-family: Arial, sans-serif;
    font-variant-numeric: normal;
  }
  main {
    padding: 24px 0 0;
    border: 0;
    border-radius: 0;
    box-shadow: none;
    margin: 0;
    max-width: none;
    overflow: visible;
  }
  header {
    padding-bottom: 16px;
  }
  .logo {
    width: 182px;
  }
  h1 {
    font-size: 23px;
  }
  .pair {
    margin: 14px 0;
  }
  .pair b {
    font-size: 14px;
  }
  .counts {
    margin-bottom: 17px;
    padding: 10px 0;
  }
  .counts b {
    font-size: 17px;
  }
  h2 {
    font-size: 15px;
  }
  table {
    font-size: 12px;
  }
  th,
  td {
    padding: 7px 9px;
  }
  small {
    font-size: 10.5px;
  }
  .total {
    margin-top: 10px;
    padding: 12px;
  }
  .total strong {
    font-size: 23px;
  }
  .total b {
    font-size: 14px;
  }
  .cpi {
    padding: 12px 0;
    font-size: 11px;
  }
  footer {
    padding-top: 10px;
    font-size: 10px;
  }
  .total,
  .cpi,
  footer {
    break-inside: avoid;
  }
  /* Allow room for the per-school breakdown on a full annual invoice. */
  main:has(.amounts + .amounts) {
    padding-top: 16px;
  }
  main:has(.amounts + .amounts) .pair {
    margin: 10px 0;
  }
  main:has(.amounts + .amounts) .counts {
    margin-bottom: 12px;
    padding: 8px 0;
  }
  main:has(.amounts + .amounts) table {
    margin-top: 7px;
  }
  main:has(.amounts + .amounts) :is(th, td) {
    padding-block: 5px;
  }
  main:has(.amounts + .amounts) td small {
    margin-top: 1px;
  }
  .payment {
    padding: 8px 0;
    break-after: avoid;
  }
  .payment p {
    font: 11px/1.35 Arial, sans-serif;
  }
  main:has(.payment) .cpi { padding-block: 7px; }
  main:has(.payment) .total { padding-block: 8px; }
  main:has(.payment) header { padding-bottom: 10px; }
  main:has(.payment) .amounts :is(th, td) { padding-block: 4px; }
}
`;
const invoiceLogo =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 92.946 16"><defs><linearGradient id="md-invoice-gradient" x1="36.37" x2="36.37" y1="826" y2="842" data-name="Logo gradient" gradientTransform="translate(0 -826)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#249fdd"/><stop offset="1" stop-color="#27dc6f"/></linearGradient></defs><g id="md-invoice-layer"><path d="M53.69 12.51h-4.84l-.74 2.23h-3.99L49.1 1.08h4.38l4.96 13.66h-4.01zm-.95-2.91-1.47-4.42-1.45 4.42zM21.9 4.12v2.23h4.36v2.89H21.9v2.46h4.94v3.04H18.1V1.08h8.74v3.04zM15.94 1.08v13.66h-3.8V7.21l-2.58 7.53H6.38l-2.6-7.59v7.59H0V1.08h4.59l3.43 8.87 3.35-8.87z" fill="var(--ink)"/><path d="M37.65.96c1.04.18 1.99.59 2.82 1.17l.68-.67 1.79 1.79-.68.68c.34.48.61 1.01.82 1.56h-3.33a4.21 4.21 0 0 0-3.37-1.68c-2.33 0-4.21 1.89-4.21 4.21s1.89 4.21 4.21 4.21c1.89 0 3.48-1.24 4.02-2.95h-4.44V6.75h8.42v2.53h-.96a7 7 0 0 1-1.17 2.82l.68.68-1.79 1.79-.68-.68c-.83.58-1.79.99-2.82 1.17v.96h-2.53v-.96c-1.04-.18-2-.59-2.83-1.17l-.67.68-1.79-1.79.67-.68c-.58-.83-.98-1.79-1.17-2.82h-.96V6.75h.96c.18-1.04.59-2 1.17-2.83l-.67-.67 1.79-1.79.67.67c.83-.58 1.79-.99 2.83-1.17V0h2.53v.96z" style="fill:url(#md-invoice-gradient)"/><path d="M71.542 1.09c.75 0 1.37.177 1.85.54.49.365.79.857.91 1.476h-1.78c-.1-.157-.23-.275-.4-.363a1.2 1.2 0 0 0-.58-.128c-.42 0-.74.137-.99.403-.24.266-.35.63-.35 1.092 0 .511.13.905.38 1.17.26.266.63.394 1.12.394.58 0 .99-.266 1.24-.787h-1.66v-1.19h3.08V5.3q-.195.472-.57.886c-.375.414-.56.501-.94.678a3.1 3.1 0 0 1-1.31.266c-.6 0-1.12-.128-1.58-.384-.45-.255-.81-.62-1.06-1.072-.25-.462-.37-.984-.37-1.574s.12-1.102.37-1.564a2.7 2.7 0 0 1 1.06-1.072c.45-.256.98-.384 1.58-.384zM65.881 1.08h1.65v6.05h-1.65zM75.353 1.08h1.65v6.05h-1.65zM82.429 2.42h-1.58v4.71h-1.65V2.42h-1.57V1.08h4.8zM90.29 5.84h1.84v1.29h-3.5V1.08h1.65v4.76zM61.79 1.08c.62 0 1.17.13 1.63.39.47.25.83.61 1.09 1.06.25.46.38.98.38 1.57s-.13 1.1-.39 1.56c-.25.46-.62.82-1.09 1.08s-1.01.39-1.63.39h-2.35V1.08zm-.7 4.57h.57c.48 0 .86-.13 1.14-.4s.41-.65.41-1.14-.14-.88-.41-1.15c-.28-.27-.65-.41-1.14-.41h-.57v3.11zM87.998 7.13h-1.74l-.32-.99h-2.11l-.32.99h-1.74l2.17-6.05h1.9zm-3.75-2.27h1.27l-.64-1.96zM63.275 10.089c.118-.058.365-.078.562-.078.256 0 .532.039.748.126s.433.213.64.387l1.23-1.026c-.295-.261-.66-.455-1.112-.6-.443-.135-.935-.213-1.456-.213s-.984.068-1.378.213-.699.358-.905.63c-.217.27-.325.6-.325.977 0 .29.06.532.177.736s.276.367.463.503c.187.135.403.252.63.339.226.097.452.174.688.242s.543.126.74.193.444.136.562.213.207.184.207.3-.158.213-.296.281-.485.107-.75.107a2.7 2.7 0 0 1-.896-.155 2.9 2.9 0 0 1-.797-.465l-1.131 1.104c.373.319.679.474 1.121.62s.955.212 1.545.212c.915 0 1.634-.164 2.136-.494.501-.329.757-.793.757-1.384q0-.45-.177-.755c-.177-.305-.275-.387-.462-.523a3.6 3.6 0 0 0-.63-.348 10 10 0 0 0-.689-.232c-.236-.068-.543-.126-.74-.194-.186-.058-.464-.126-.582-.203s-.197-.165-.197-.281.179-.194.297-.252zM73.051 9.585a2.1 2.1 0 0 0-.885-.67c-.376-.16-.793-.23-1.261-.23h-3.337v6.05h1.69v-2.13h1.647c.468 0 .885-.08 1.261-.23.377-.16.672-.38.885-.68.224-.3.326-.65.326-1.05s-.112-.77-.326-1.06m-1.52 1.47c-.082.11-.273.19-.406.25-.132.05-.404.08-.557.08h-1.31v-1.48h1.31c.153 0 .425.03.557.08s.324.14.406.25c.081.11.152.25.152.41s-.07.3-.152.41M75.467 8.685l-2.737 6.05h1.755l.407-1.02h3.184l.396 1.02h1.766l-2.706-6.05zm.014 3.71 1.003-2.22 1.003 2.22zM84.804 13.16a2.5 2.5 0 0 1-.787.116c-.256 0-.572-.039-.789-.116s-.513-.184-.67-.32c-.158-.134-.366-.299-.455-.492-.088-.193-.166-.416-.166-.657s.078-.454.166-.657c.089-.194.297-.358.454-.493s.455-.242.671-.31.533-.106.789-.106c.295 0 .56.039.787.126.226.077.413.193.57.338l1.3-1.102a4 4 0 0 0-1.172-.59c-.452-.144-.944-.212-1.485-.212s-1.034.077-1.486.222c-.453.155-.856.358-1.2.629s-.61.59-.798.956c-.197.368-.285.773-.285 1.208s.098.832.285 1.208c.187.368.463.696.807.967s.748.483 1.21.638.955.222 1.496.222c.58 0 1.083-.068 1.516-.213a4 4 0 0 0 1.16-.59l-1.308-1.1c-.167.144-.374.26-.6.337zM89.133 13.335v-.99h3.437v-1.38h-3.437v-.87h3.752v-1.41h-5.433v6.05h5.494v-1.41h-3.813z" fill="var(--ink)"/></g></svg>';
function invoiceDocument(data, state, charges) {
  const { config, cpi, base, inflation, selected, rateCents } = state;
  const { client, number, reference, orderRef, issued, payment, draft } = data;
  const title = t(payment.auto ? 'invNotice' : 'invPayable');
  const auto = payment.auto;
  const totalLabel = t(charges?.sales.pending ? 'taxPeriodNet' : auto ? 'invDebitTotal' : 'invDueTotal');
  const notes = charges ? [charges.breakdown, ...salesTax.breakdown(charges.sales), ...charges.notes] : [];
  const paymentBlock = `<section class="payment">
    <h2>${t(auto ? 'invAuto' : 'invPayment')}</h2>
    <p><b>${t(auto ? 'invDebit' : 'invDue')} · ${safe(payment.due)}</b>${auto ? ' · ' + payment.cycle : ''}</p>
    ${auto ? '<p>' + t('invAutoNote') + '</p>' : ''}
    ${payment.instructions ? '<p>' + safe(payment.instructions) + '</p>' : ''}
  </section>`;
  const locale = language;
  const district = DISTRICTS.find((d) => d.id === $('district').value);
  const schools = state.schools;
  const amount = (cents) => cents == null ? '—' : dollarsAndCents.format(cents / 100);
  const index = (n) =>
    n.toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3, useGrouping: false });
  function amountRow(label, unitCents, periodCents, detail) {
    const note = detail ? '<small>' + safe(detail) + '</small>' : '';
    const price = unitCents === null ? '—' : amount(unitCents);
    return `<tr><td>${safe(label)}${note}</td><td>${price}</td><td>${amount(periodCents)}</td></tr>`;
  }
  function amountTable(title, unit, rows) {
    if (!rows.length) return '';
    return `<table class="amounts">
 <thead><tr><th scope="col">${title}</th><th scope="col">${unit}</th><th scope="col">${t('invPeriodAmount')}</th></tr></thead>
 <tbody>${rows.join('')}</tbody>
</table>`;
  }
  const licenses = [amountRow(t('invBase'), base, charges?.base, t('invBaseNote'))];
  const indexed = charges?.start >= 12 && config.enabled;
  if (indexed)
    licenses.push(
      amountRow(t('invIndex'), inflation, charges.inflation, t('invApplied') + ' · ' + cpiPercent(cpi.appliedPercent))
    );
  const addons = [];
  selected.forEach((service, i) => {
    const { key, cents, quantity } = service;
    const billed = charges?.addons[i];
    if (service.yearly) {
      const detail = t(charges?.legacyHostingSchedule?'invHostingLegacy':'invHostingAnnual',
        { price: amount(service.annualCents) });
      addons.unshift(amountRow(t(key), null, billed, detail));
    } else if (service.oneTime) {
      if (billed || charges?.start === 0) addons.push(amountRow(t(key), null, billed, t('invOneTime')));
    } else {
      const detail = t('invSchoolDetail', { price: amount(cents), count: nf.format(quantity) });
      addons.push(amountRow(t(key), service.monthlyCents, billed, detail));
    }
  });
  const details = [
    t('invReferenceIndex') + ' · ' + cpiMonthName($('cpiBaseMonth').value) + ' · ' + index(config.base),
  ];
  if (indexed) {
    details.push(
      t('invCurrentIndex') +
        ' · ' +
        cpiMonthName(config.currentMonth) +
        ' · ' +
        index(config.current) +
        (cpiSource === 'manual' ? ' · ' + t('invManualIndex') : '')
    );
    const conditions = [
      t('invChange') + ' ' + cpiPercent(cpi.rawPercent),
      t('invApplied') + ' ' + cpiPercent(cpi.appliedPercent),
    ];
    if (config.useCap && cpi.annualComparison)
      conditions.push(t('invCap', { cap: config.cap.toLocaleString(locale) }));
    if (config.noDecrease) conditions.push(t('invFloor'));
    details.push(conditions.join(' · '));
    if (config.months === 0 && config.base !== config.current) details.push(t('invManual'));
    if (config.useCap && !cpi.annualComparison) details.push(t('invNoCap', { months: config.months }));
  } else if (charges) details.push(t('invNoIndex'));
  const font =
    interLicense +
    '\n@font-face{font-family:Inter;src:' +
    interSource +
    ';font-weight:100 900;font-style:normal;font-display:swap}';
  const logo = invoiceLogo;
  const unit = amount(rateCents),
    total = amount(charges?.total);
  return `<!doctype html>
<html lang="${language}" data-theme="${document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · ${safe(number)} · ${safe(client)}</title>
<style>${font}
${invoiceStyle}</style></head>
<body>
<main>
${draft ? '<div class="draft">' + t('invDraft') + '</div>' : ''}
<header>
 <div class="logo"><div role="img" aria-label="Mega Digital Space">${logo}</div><small>Mega Digital LLC<br>online@megadigital.space</small></div>
 <div><h1>${title}</h1><p><b>${safe(number)}</b></p><small>${t('invIssued', { date: issued })}</small></div>
</header>
<section class="pair">
 <div><div class="label">${t('invBillTo')}</div><p><b>${safe(client) || '—'}</b></p>
 ${reference ? '<small>' + t('invRef') + ' · ' + safe(reference) + '</small>' : ''}
 ${orderRef ? '<small>' + t('invExternal') + ' · ' + safe(orderRef) + '</small>' : ''}</div>
 <div><div class="label">${t('invPeriodTitle')}</div><p><b>${charges?.range || '—'}</b></p><small>${charges ? charges.duration + ' · ' + charges.term : ''}</small></div>
</section>
<section class="counts">
 <div><span class="label">${t('invSchools')}</span><b>${nf.format(schools)}</b></div>
 <div><span class="label">${t('invStudents')}</span><b>${nf.format(config.students)}</b></div>
 <div><span class="label">${t('invRate')}</span><b>${unit}</b></div>
</section>
<h2>${t('invProduct')}</h2>
${amountTable(t('invDetail'), t('invUnit'), licenses)}
${amountTable(t('invAddons'), t('invMonthly'), addons)}
<div class="total">
 <div><b>${totalLabel}</b>${notes.map((note) => '<small>' + safe(note) + '</small>').join('')}</div>
 <strong>${total} USD</strong>
</div>
<div class="cpi"><b>CPI-U · CUUR0000SA0</b>${details.map((s) => '<p>' + safe(s) + '</p>').join('')}</div>
${paymentBlock}
<footer><span>${t(draft ? 'invDraft' : auto ? 'invAutoFooter' : 'invPaymentRef')}</span><b>Mega Digital LLC</b></footer>
</main></body></html>`;
}
