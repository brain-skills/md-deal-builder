'use strict';

const pricingTabs = [...document.querySelectorAll('[data-pricing-tab]')];
const districtSetupCents = 15000;
const services = [...document.querySelectorAll('[data-addon]')].map((toggle) => {
  const card = toggle.closest('.extra-option');
  return {
    toggle,
    input: $(toggle.id + 'Rate'),
    oneTime: toggle.id === 'extraIntegration',
    yearly: toggle.id === 'extraStorage',
    subtotal: card.querySelector('.service-subtotal'),
    schoolCount: card.querySelector('.school-quantity output'),
  };
});
let pricingTab = 'scope',
  pricingTabKey = '';

function restorePricingTab(estimateId) {
  // Each exported estimate starts on its own saved tab and remembers later changes separately.
  pricingTabKey = 'md.deal.activeTab' + (estimateId ? '.' + estimateId : '');
  try {
    const saved = localStorage.getItem(pricingTabKey);
    if (pricingTabs.some((item) => item.dataset.pricingTab === saved)) pricingTab = saved;
  } catch {}
}

function selectPricingTab(requested, focus = false) {
  const hasDistrict = Boolean($('district').value);
  $('scopeTab').hidden = hasDistrict;
  const active =
    pricingTabs.find((item) => !item.hidden && item.dataset.pricingTab === requested) ||
    pricingTabs.find((item) => !item.hidden);
  const next = active.dataset.pricingTab;
  if (pricingTab !== next && next === 'cpi') renderCpiStatus();
  if (pricingTabKey && pricingTab !== next) {
    try {
      localStorage.setItem(pricingTabKey, next);
    } catch {}
  }
  pricingTab = next;
  for (const item of pricingTabs) {
    const selected = item === active;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    $(item.getAttribute('aria-controls')).hidden = !selected;
  }
  if (focus) active.focus();
}
for (const item of pricingTabs) {
  item.addEventListener('click', () => selectPricingTab(item.dataset.pricingTab));
  item.addEventListener('keydown', (event) => {
    const visible = pricingTabs.filter((tab) => !tab.hidden),
      index = visible.indexOf(item);
    const directions = {
      Home: 0,
      End: visible.length - 1,
      ArrowLeft: (index + visible.length - 1) % visible.length,
      ArrowRight: (index + 1) % visible.length,
    };
    if (!Object.hasOwn(directions, event.key)) return;
    event.preventDefault();
    selectPricingTab(visible[directions[event.key]].dataset.pricingTab, true);
  });
}

function pricingState() {
  const config = cpiConfig(),
    cpi = calculateCpiAdjustment(config);
  const base = Math.round(config.basePrice * 100);
  const invalid = [];
  function hundredths(input) {
    const n = readDecimal(input.id);
    if (!Number.isFinite(n)) {
      invalid.push(input);
      return 0;
    }
    return Math.round(n * 100);
  }
  const district = DISTRICTS.find((item) => item.id === $('district').value);
  const scopeError = !district && [$('schoolCount'),$('studentCount')].find(input=>!input.validity.valid);
  const schools = district?.schools ?? Number($('schools').value);
  hostingBudget.update(schools);
  const usageError = usageBudget.update(schools,config.students);
  if (usageError) invalid.push(usageError);
  const selected = services
    .filter((service) => service.toggle.checked)
    .map(({ toggle, input, oneTime, yearly }) => {
      const key = toggle.id;
      const cents = hundredths(input);
      const monthly = !oneTime && !yearly;
      const quantity = monthly ? schools : 1;
      const monthlyCents = monthly ? cents * quantity : 0;
      const annualCents = monthly ? monthlyCents * 12 : cents;
      if (!Number.isSafeInteger(annualCents)) invalid.push(input);
      return { key, cents, quantity, oneTime, yearly, monthlyCents, annualCents };
    });
  // District setup is a single implementation fee even with external hosting.
  if (hostingBudget.requiresSetup) selected.push({
    key:'extraDistrictApi', cents:districtSetupCents, quantity:1, oneTime:true, yearly:false,
    monthlyCents:0, annualCents:districtSetupCents
  });
  const extrasMonthlyCents = selected.reduce((sum, service) => sum + service.monthlyCents, 0);
  const extrasOneTimeCents = selected.reduce(
    (sum, service) => sum + (service.oneTime ? service.cents : 0),
    0
  );
  const extrasYearlyCents = selected.find(service => service.yearly)?.annualCents ?? 0;
  const extrasAnnualCents = extrasMonthlyCents * 12 + extrasYearlyCents + extrasOneTimeCents;
  const inflation = cpi.valid ? Math.round(cpi.effectivePrice * 100) - base : 0;
  const rateCents = base + inflation;
  const annualCents = rateCents * config.students + extrasAnnualCents;
  if (!invalid.length && !Number.isSafeInteger(annualCents)) {
    invalid.push(...selected.filter(item => item.cents > 0).map(item => $(item.key + 'Rate')).filter(Boolean));
  }
  const rateValid = cpi.valid;
  const valid = rateValid && !invalid.length && !scopeError;
  return {
    config,
    cpi,
    invalid,
    scopeError,
    base,
    schools,
    districtSite:hostingBudget.districtSite,
    selected,
    extrasMonthlyCents,
    extrasYearlyCents,
    extrasOneTimeCents,
    extrasAnnualCents,
    inflation,
    valid,
    rateCents: rateValid ? rateCents : NaN,
    rate: rateValid ? rateCents / 100 : NaN,
    annualCents: valid ? annualCents : NaN,
  };
}
function signedAmount(cents) {
  return (cents > 0 ? '+' : cents < 0 ? '−' : '') + rateMoney(Math.abs(cents) / 100);
}
$('deploymentSummary').textContent = deployment.summary;

function renderExtrasEquation({selected, extrasAnnualCents, extrasOneTimeCents, invalid, scopeError}) {
  const equation = $('extrasEffect');
  $('extrasCount').textContent = t('extrasCount', {count:selected.length});
  if (invalid.length || scopeError) {
    equation.textContent = '—';
    return;
  }
  const labels = {
    extraAi:'OpenAI', extraSupport:'Telnyx', extraStorage:t('extraStorage'),
    extraDistrictApi:t('extrasApiShort'), extraIntegration:t('extrasDevelopment')
  };
  const parts = [];
  for (const [key, label] of Object.entries(labels)) {
    const service = selected.find(item => item.key === key);
    if (!service) continue;
    const part = document.createElement('span');
    const period = document.createElement('span');
    part.className = 'extras-part';
    period.className = service.oneTime ? 'extras-once' : 'extras-period';
    period.textContent = ' ' + t(service.oneTime ? 'extrasOnce' : 'extrasPeriod');
    part.append((parts.length ? ' + ' : '') + label + ' ' + money(service.annualCents / 100), period);
    parts.push(part);
  }
  // A single line item already gives its full price and billing period.
  if (parts.length !== 1) {
    const total = document.createElement('span');
    total.className = 'extras-total';
    total.textContent = (parts.length ? ' = ' : '') +
      t(extrasOneTimeCents ? 'extrasFirstYear' : 'extrasAnnual', {price:money(extrasAnnualCents / 100)});
    parts.push(total);
  }
  equation.replaceChildren(...parts);
}

function renderPricing(state) {
  usageBudget.compare(state);
  salesTax.display(state);
  const {
    config,
    cpi,
    invalid,
    base,
    schools,
    extrasAnnualCents,
    selected,
    inflation,
    rate,
    valid,
  } = state;
  const extrasError = invalid.length > 0;
  const {scopeError}=state;
  const setup=selected.find(item=>item.key==='extraDistrictApi');
  $('districtSetupInfo').textContent=setup ?
    t('extraDistrictApi')+' · '+money(setup.cents/100)+' '+t('extrasOnce') :
    state.districtSite ? tr('Включено','Included') : tr('Только школы','Schools only');
  deployment.render($('estimateDeployment'), scopeError?.id==='schoolCount' ? null : deployment.plan(schools,state.districtSite));
  $('metrics').hidden=!!scopeError;
  $('resultTable').closest('section').hidden=!!scopeError;
  $('openUsage').disabled=$('hostingHelp').disabled=!!scopeError;
  const schoolHint = t($('district').value ? 'serviceSchoolsAuto' : 'serviceSchoolsEnrollment');
  const schoolUnit = t('serviceSchool_' + new Intl.PluralRules(language).select(schools));
  for (const { toggle, input, oneTime, yearly, schoolCount, subtotal } of services) {
    input.disabled = !toggle.checked;
    input.setAttribute(
      'aria-label',
      t(oneTime ? 'extrasOneTimeLabel' : yearly ? 'extrasYearlyLabel' : 'extrasRateLabel', { name: t(toggle.id) })
    );
    input.setAttribute('aria-invalid', String(invalid.includes(input)));
    if (oneTime || yearly) continue;
    schoolCount.parentElement.title = schoolHint;
    schoolCount.value = String(schools);
    schoolCount.setAttribute('aria-label', schoolHint);
    schoolCount.nextElementSibling.textContent = schoolUnit;
    const service = selected.find((item) => item.key === toggle.id);
    subtotal.value = !service
      ? ''
      : scopeError || invalid.includes(input)
        ? '—'
        : t('serviceSubtotal', { price: money(service.monthlyCents / 100) });
  }
  for (const [id, hasError] of [
    ['scopeTab', !!scopeError],
    ['cpiTab', !cpi.valid],
    ['extrasTab', extrasError],
  ]) {
    $(id).classList.toggle('has-error', hasError);
  }
  const error = $('pricingError');
  error.hidden = !invalid.length;
  error.textContent = invalid.length ? t('extrasError') : '';
  const field = invalid[0];
  if (field?.closest('#usage')) {
    const label = field.getAttribute('aria-label') || field.labels[0].textContent.trim();
    error.textContent = label+' — '+usageBudget.validationText(field);
  }
  if (scopeError) {
    error.hidden=false;
    error.textContent=scopeError.getAttribute('aria-label')+' — '+scopeError.validationMessage;
  }
  $('scopeTotal').textContent = scopeError ? '—' : t('scopeFormula', {
    students: nf.format(config.students),
    rate: rateMoney(rate),
    total: money(state.rateCents * config.students / 100),
  });
  renderExtrasEquation(state);
  $('baseAmount').textContent = rateMoney(base / 100);
  for (const [id, cents, err, display] of [
    ['cpiAmount', inflation, !cpi.valid, config.enabled ? signedAmount(inflation) : t('rateExcluded')],
    ['extrasAmount', extrasAnnualCents, extrasError || !!scopeError, money(extrasAnnualCents / 100)],
  ]) {
    $(id).textContent = err ? t('incomplete') : display;
    $(id).dataset.zero = String(!cents);
    $(id).classList.toggle('has-error', err);
  }
  $('finalRate').textContent = rateMoney(rate);
  $('cpiSaveStatus').textContent = '';
  const details = $('printDetails');
  details.replaceChildren();
  const line = (text) => {
    const p = document.createElement('div');
    p.textContent = text;
    details.appendChild(p);
  };
  if (!valid) {
    line(t('fixPricing'));
    return;
  }
  const terms = [
    t('printIndices', {
      baseMonth: cpiMonthName($('cpiBaseMonth').value),
      base: config.base.toFixed(3),
      month: cpiMonthName(config.currentMonth),
      current: config.current.toFixed(3),
    }),
    t(config.enabled ? 'cpiEnabledPrint' : 'cpiDisabledPrint'),
  ];
  if (config.enabled && config.noDecrease) terms.push(t('printNoDecrease'));
  if (config.enabled && config.useCap && cpi.annualComparison) terms.push(t('printCap', { cap: config.cap }));
  line(terms.join(' · '));
  for (const service of selected) {
    const detail = !service.oneTime && !service.yearly
      ? t('invSchoolDetail', { price: money(service.cents / 100), count: nf.format(service.quantity) }) +
        ' · '
      : '';
    const frequency = service.yearly ? t('extrasPrintYearly') : service.oneTime
      ? t('invOneTime')
      : t('extrasPrintMonthly', { price: money(service.monthlyCents / 100) });
    line([t(service.key), detail + frequency, money(service.annualCents / 100)].join(' · '));
  }
  line(t('printTerms'));
}
function pricingReady() {
  if (!$('district').value) {
    for (const count of [$('schoolCount'), $('studentCount')]) {
      if (!count.validity.valid) {
        selectPricingTab('scope');
        count.reportValidity();
        return false;
      }
    }
  }
  const { valid, cpi, invalid } = pricingState();
  if (valid) return true;
  const input = !cpi.valid
    ? $('cpiPanel').querySelector('[aria-invalid="true"]') || $('cpiBase')
    : invalid[0];
  selectPricingTab(!cpi.valid ? 'cpi' : 'extras');
  if (input.closest('#usage')) return usageBudget.open(input);
  input.focus();
  $('cpiSaveStatus').textContent = t('fixPricing');
  return false;
}
function storedNumber(el) {
  return Number.isFinite(readDecimal(el.id)) ? decimalText(el).replace(',', '.') : el.defaultValue;
}
function captureRateSettings() {
  const addons = {};
  for (const { toggle, input, oneTime, yearly } of services) {
    const amount = storedNumber(input);
    const entry = { enabled: toggle.checked };
    if (yearly) Object.assign(entry,hostingBudget.capture());
    else if (oneTime) entry.once = amount;
    else entry.monthlyPerSchool = amount;
    addons[toggle.id] = entry;
  }
  return { pricingTab, addons, usage:usageBudget.capture() };
}
function restoreRateSettings(settings,preserveRates) {
  const restoreValue = (el, value) => {
    if (typeof value === 'string' && Number.isFinite(readDecimal(el.id, value))) el.value = value;
  };
  for (const { toggle, input, yearly } of services) {
    const entry = settings?.addons?.[toggle.id];
    toggle.checked = typeof entry?.enabled === 'boolean' ? entry.enabled : toggle.defaultChecked;
    if (yearly) hostingBudget.restore(entry,preserveRates);
    else restoreValue(input, entry?.monthlyPerSchool ?? entry?.once ?? entry?.monthly ?? entry?.rate);
  }
  usageBudget.restore(settings?.usage,preserveRates);
  selectPricingTab(settings?.pricingTab);
}
for (const { toggle, input } of services) {
  toggle.addEventListener('change', render);
  input.addEventListener('input', render);
}
