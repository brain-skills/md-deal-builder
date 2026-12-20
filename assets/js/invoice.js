'use strict';

const invoiceDialog = $('invoiceDialog'),
  invoiceForm = $('invoiceForm');
function invoiceDate(date) {
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(date);
}
let invoiceIssue = null;
const pair = (n) => String(n).padStart(2, '0');
function contractReference(date) {
  const day = pair(date.getMonth() + 1) + pair(date.getDate()) + date.getFullYear();
  const minutes = date.getHours() * 60 + date.getMinutes();
  return 'MD-CNTR-' + day + '-' + minutes;
}
const invoiceSequences = new Map();
async function reserveInvoiceNumber(date) {
  const day = date.getFullYear() + pair(date.getMonth() + 1) + pair(date.getDate());
  const time = pair(date.getHours()) + pair(date.getMinutes()) + pair(date.getSeconds());
  const prefix = 'MD-INVC-' + day + '-' + time;
  const key = 'megaDigitalSpace.pricing.invoiceNumbers.v1.' + day;
  // Remember each used second, including repeated local times after a clock change.
  function reserve() {
    const counts = JSON.parse(localStorage.getItem(key) || '{}');
    const sameMinute = Object.keys(counts).some(second => second.startsWith(time.slice(0, 4)));
    const saved = Number.isSafeInteger(counts[time]) ? counts[time] : 0;
    const serial = Math.max(saved, invoiceSequences.get(prefix) || 0) + 1;
    counts[time] = serial;
    localStorage.setItem(key, JSON.stringify(counts));
    invoiceSequences.set(prefix, serial);
    return { number: prefix + (serial > 1 ? '-' + pair(serial) : ''), sameMinute };
  }
  try {
    return navigator.locks ? await navigator.locks.request(key, reserve) : reserve();
  } catch {
    // With storage blocked, keep a numeric sequence for this page only.
    const sameMinute = [...invoiceSequences.keys()].some(id => id.startsWith(prefix.slice(0, -2)));
    const serial =
      (invoiceSequences.get(prefix) || 100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 899999)) + 1;
    invoiceSequences.set(prefix, serial);
    return { number: prefix + '-' + serial, sameMinute };
  }
}
function clearInvoiceWarning() {
  $('invoiceWarning').hidden = true;
  $('invoiceExclude').hidden = true;
  for (const el of invoiceForm.querySelectorAll('[aria-invalid]')) {
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-errormessage');
  }
}
function invoiceWarning(key, field = '', focus = false) {
  $('invoiceWarning').hidden = false;
  $('invoiceMessage').textContent = t(key);
  $('invoiceExclude').hidden = key !== 'invIndexWarning';
  if (field) {
    $(field).setAttribute('aria-invalid', 'true');
    $(field).setAttribute('aria-errormessage', 'invoiceMessage');
    if (focus) $(field).focus();
  }
}
const contractSigned = $('invoiceSigned'),
  contractStart = $('invoiceStart'),
  contractLength = $('invoiceTerm'),
  customLength = $('invoiceCustomTerm');
let manualServiceStart = false;
function yearCountLabel(n) {
  const form = new Intl.PluralRules(language).select(n);
  return n + ' ' + t('invYear_' + form);
}
function loadTermChoices() {
  const previous = contractLength.value;
  const options = [new Option(t('invChooseTerm'), '')];
  for (let i = 1; i <= 10; i++) options.push(new Option(yearCountLabel(i), String(i)));
  options.push(new Option(t('invOtherTerm'), 'other'));
  contractLength.replaceChildren(...options);
  contractLength.value = previous;
  customLength.setAttribute('aria-label', t('invCustomTerm'));
  customLength.placeholder = t('invYears');
}
function invoiceTermYears() {
  const raw = contractLength.value === 'other' ? customLength.value : contractLength.value;
  return /^[1-9]\d{0,3}$/.test(raw) ? Number(raw) : 0;
}
// Use calendar dates, not elapsed hours. Each anniversary is based on the original
// start, so a Feb 29 start rolls to Mar 1 in common years and returns to Feb 29.
function contractBoundary(start, offset, end = false) {
  const date = new Date(start + 'T00:00:00Z');
  date.setUTCFullYear(date.getUTCFullYear() + offset);
  if (end) date.setUTCDate(date.getUTCDate() - 1);
  return date;
}
// Signing starts setup. Licensing, recurring charges and anniversaries use only service start.
function serviceDateProblem() {
  if (!contractSigned.value || !contractSigned.validity.valid) return ['invSignedError','invoiceSigned'];
  if (contractStart.validity.rangeUnderflow) return ['invServiceOrder','invoiceStart'];
  if (!contractStart.value || !contractStart.validity.valid) return ['invDateError','invoiceStart'];
  return null;
}
const longDate = new Intl.DateTimeFormat(language, {dateStyle:'long', timeZone:'UTC'});
function syncServiceDates() {
  const signed = contractSigned.validity.valid ? contractSigned.value : '';
  contractStart.min = signed || contractSigned.min;
  if (!manualServiceStart) {
    const schools = DISTRICTS.find(d => d.id === $('district').value)?.schools ?? Number($('schools').value);
    contractStart.value = deployment.suggestedStart(signed, schools, hostingBudget.districtSite);
  }
  $('autoServiceStart').hidden = !manualServiceStart;
  $('autoServiceStart').setAttribute('aria-label', t('invServiceReset'));
  for (const input of [contractSigned,contractStart]) {
    input.nextElementSibling.textContent = input.valueAsDate
      ? longDate.format(input.valueAsDate) : t('invChooseDate');
  }
  const issued = cpiQuotaDay(invoiceIssue?.created);
  dueDate.min = debitDate.min = contractStart.value > issued ? contractStart.value : issued;
}
function contractFits(term) {
  return term > 0 && contractBoundary(contractStart.value, term, true).getUTCFullYear() <= 9999;
}
const periodFormatter = new Intl.DateTimeFormat(language, {
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});
const periodButtons = [...invoiceForm.querySelectorAll('[data-period]')];
const billingDates = $('billingDates'),
  billingFrom = $('billingFrom'),
  billingThrough = $('billingThrough');
let billingMode = '12', manualMode = '12', manualOffset = 0;

function billingContract() {
  const term = invoiceTermYears();
  if (serviceDateProblem() || !contractFits(term)) return null;
  const start = contractStart.value;
  return { signed:contractSigned.value, start, term, months: term * 12, end: contractBoundary(start, term, true) };
}
// Anchor all billing months to the original day. If that day does not exist,
// the preceding period includes the last day of the short month.
function monthBoundary(start, offset) {
  const date = contractBoundary(start, 0);
  const month = date.getUTCMonth() + offset;
  date.setUTCMonth(month);
  if (date.getUTCMonth() !== month % 12) date.setUTCDate(1);
  return date;
}
function dateKey(date) {
  return date.toISOString().slice(0, 10);
}
function periodDates(contract, offset, length) {
  const from = monthBoundary(contract.start, offset);
  const through = monthBoundary(contract.start, offset + length);
  through.setUTCDate(through.getUTCDate() - 1);
  return { from, through };
}
function dateRange({ from, through }) {
  const format = periodFormatter.format;
  return format(from) + ' — ' + format(through);
}
// Keep the fraction in whole calendar days until the final rounding to cents.
function monthFraction(start, date) {
  const origin = contractBoundary(start, 0);
  let index = (date.getUTCFullYear() - origin.getUTCFullYear()) * 12 +
    date.getUTCMonth() - origin.getUTCMonth();
  if (date < monthBoundary(start, index)) index--;
  const left = monthBoundary(start, index);
  const days = (monthBoundary(start, index + 1) - left) / 86400000;
  return { elapsed: index * days + (date - left) / 86400000, days };
}
function monthPosition(start, date) {
  const {elapsed,days} = monthFraction(start,date);
  return elapsed / days;
}
// Both the invoice and Exhibit B subtract the same rounded cumulative balances.
// For example, 42 cents × 17/28 is exactly 25.5 cents and must round to 26.
function billingAllocation(startDate, from, through) {
  const first = monthFraction(startDate,from);
  const after = monthFraction(startDate,new Date(+through + 86400000));
  function portion(cents, divisor) {
    if (!Number.isSafeInteger(cents)) return NaN;
    const cumulative = ({elapsed,days}) => {
      const denominator = BigInt(days * divisor);
      return (BigInt(cents) * BigInt(elapsed) + denominator / 2n) / denominator;
    };
    return Number(cumulative(after) - cumulative(first));
  }
  return { start: first.elapsed / first.days, end: after.elapsed / after.days, portion };
}
function refreshBillingPicker(offset = 0, keepCustom = false) {
  syncServiceDates();
  const customTerm = contractLength.value === 'other';
  $('customTermField').hidden = !customTerm;
  customLength.hidden = customLength.disabled = !customTerm;
  const contract = billingContract();
  for (const button of periodButtons)
    button.setAttribute('aria-pressed', String(button.dataset.period === billingMode));
  const custom = billingMode === 'custom' && !!contract;
  $('billingCustom').hidden = !custom;
  $('billingRange').hidden = custom;
  for (const input of [billingFrom, billingThrough]) {
    input.disabled = !custom;
    if (custom) {
      input.min = contract.start;
      input.max = dateKey(contract.end);
    }
  }
  const prev = $('billingPrev'), next = $('billingNext');
  prev.title = t('invPrevious');
  next.title = t('invNext');
  prev.setAttribute('aria-label', prev.title);
  next.setAttribute('aria-label', next.title);
  prev.disabled = next.disabled = billingDates.disabled = true;
  if (!contract) {
    billingDates.replaceChildren(new Option(t('invNeedsTerm'), ''));
    return;
  }
  if (custom) {
    if (!keepCustom) {
      billingFrom.value = contract.start;
      billingThrough.value = dateKey(contract.end);
    }
    return;
  }
  const length = Number(billingMode);
  const last = contract.months - length;
  const current = Math.min(last, Math.max(0, Math.floor(offset / length) * length));
  // Keep the native menu small even for an unusually long custom term.
  const first = Math.max(0, current - 120 * length);
  const stop = Math.min(last, first + 239 * length);
  const options = document.createDocumentFragment();
  let group;
  for (let i = first; i <= stop; i += length) {
    if (length < 12 && (!group || i % 12 === 0)) {
      group = document.createElement('optgroup');
      group.label = t('invOption', { year: Math.floor(i / 12) + 1, term: contract.term });
      options.append(group);
    }
    const text = dateRange(periodDates(contract, i, length));
    (group || options).append(new Option(text, String(i)));
  }
  billingDates.replaceChildren(options);
  billingDates.value = String(current);
  billingDates.disabled = !last;
  prev.disabled = current === 0;
  next.disabled = current === last;
}
function billingPeriod(contract) {
  if (billingMode !== 'custom') {
    const start = Number(billingDates.value);
    const length = Number(billingMode);
    if (!billingDates.value || !Number.isInteger(start) || start < 0 || start + length > contract.months)
      return { error: 'invBoundsError', field: 'billingDates' };
    return { ...periodDates(contract, start, length), start, end: start + length };
  }
  for (const input of [billingFrom, billingThrough]) {
    if (!input.value || !input.validity.valid)
      return { error: 'invBoundsError', field: input.id };
  }
  const from = contractBoundary(billingFrom.value, 0);
  const through = contractBoundary(billingThrough.value, 0);
  if (through < from) return { error: 'invOrderError', field: 'billingThrough' };
  const { start, end } = billingAllocation(contract.start, from, through);
  return { from, through, start, end };
}
// Count anniversaries (including month zero) in the half-open interval [start, end).
function hostingForPeriod(annualCents, start, end) {
  const years = Math.ceil(end / 12) - Math.ceil(start / 12);
  return annualCents * Math.max(0, years);
}
// Billing periods cannot start before the agreement. Only its first period includes day one.
function oneTimeForPeriod(cents, contractStart, periodStart) {
  return contractStart && periodStart===contractStart ? cents : 0;
}
function invoiceCharges(state, contract) {
  const period = billingPeriod(contract);
  if (period.error) return period;
  const { start, end } = period;
  if (Math.ceil(end / 12) - Math.floor(start / 12) > 1)
    return { error: 'invPeriodError', field: billingMode === 'custom' ? 'billingThrough' : 'invoiceTerm' };
  if (start < 12 && state.inflation)
    return { error: 'invIndexWarning', field: billingMode === 'custom' ? 'billingFrom' : 'billingDates' };
  const { portion } = billingAllocation(contract.start, period.from, period.through);
  const license = (cents) => portion(cents * state.config.students, 12);
  const base = license(state.base);
  const licenses = license(state.rateCents);
  const legacyHostingSchedule=!!invoiceIssue?.legacyHostingSchedule;
  const addons = state.selected.map((item) => {
    if (item.yearly) return legacyHostingSchedule
      ? portion(item.annualCents,12) : hostingForPeriod(item.annualCents, start, end);
    return item.oneTime ? oneTimeForPeriod(item.cents,contract.start,dateKey(period.from)) : portion(item.monthlyCents, 1);
  });
  const extras = addons.reduce((sum, cents) => sum + cents, 0);
  const subtotal = licenses + extras;
  if (![base, licenses, ...addons, subtotal].every(Number.isSafeInteger))
    return { error: 'invAmountError' };
  const sales = salesTax.calculate(subtotal, licenses, state.selected, addons);
  if (sales.error) return { error: sales.error };
  const fullMonths = Number.isInteger(start) && Number.isInteger(end);
  const days = (period.through - period.from) / 86400000 + 1;
  const duration = fullMonths
    ? t('invMonths', { count: nf.format(end - start) })
    : t(days === 1 ? 'invDay' : 'invDays', { count: nf.format(days) });
  const notes = [];
  if (!fullMonths) notes.push(t('invPartial'));
  const breakdown = t('invCalc', {
    licenses: dollarsAndCents.format(licenses / 100),
    extras: dollarsAndCents.format(extras / 100),
  });
  return {
    ...period, base, inflation: licenses - base, addons, legacyHostingSchedule, sales, total: sales.total,
    duration, breakdown, notes, range: dateRange(period),
    term: t('invContractLength', { term: yearCountLabel(contract.term) }),
  };
}
const dueDate = $('invoiceDue');
const debitDate = $('invoiceDebit');
const authorized = $('invoiceAuthorized');
const viewer = $('invoiceViewer');
const documentType = () => invoiceForm.elements.paymentMethod.value;
const isAuto = () => $('invoiceAuto').checked;
const cycleLabel = () => t(({1:'invMonthlyCycle', 3:'invQuarterCycle', 6:'invHalfCycle',
  12:'invYearCycle', custom:'invCustomCycle'})[billingMode]);
const paymentCycle = () => ({1:'monthly',3:'quarterly',6:'half',12:'year',custom:'custom'})[billingMode];
// A matching annual estimate alone does not identify the period shown in Exhibit B.
function matchesBillingSnapshot(basis) {
  const contract = billingContract();
  const period = contract && billingPeriod(contract);
  if (!period || period.error) return false;
  const refs = documentReferences();
  return basis.from === dateKey(period.from) && basis.through === dateKey(period.through) &&
    basis.method === documentType() && basis.cycle === paymentCycle() &&
    (basis.due || '') === (isAuto() ? debitDate : dueDate).value &&
    (basis.orderRef || '') === refs.orderRef && basis.reference === refs.reference;
}
// The invoice and agreement belong to the estimate, not to a dialog opening.
// Keep only their identifiers and pricing inputs in this tab, never payment instructions.
const issueKey = 'md.deal.issue.v1';
function estimateKey(state = pricingState()) {
  const { schools, config, selected } = state;
  // The same index can yield a different rate outside the annual cap window.
  // Keep the old key for unadjusted agreements and the service list last.
  const observation = config.enabled && state.inflation ? [config.currentMonth] : [];
  return JSON.stringify([$('district').value, schools, config.students, config.basePrice,
    $('cpiBaseMonth').value, config.base, config.enabled, config.enabled && config.current,
    config.noDecrease, config.useCap, config.cap, ...observation, selected.map(item => [item.key, item.cents])]);
}
function dealKey(state = pricingState()) {
  return JSON.stringify([estimateKey(state), salesTax.capture()]);
}
function rememberIssue() {
  if (!invoiceIssue?.number) return;
  const { key, created, number, sameMinute } = invoiceIssue;
  const reference = $('invoiceRef').value.trim();
  try {
    sessionStorage.setItem(issueKey, JSON.stringify({
      key, hostingAnnual:true, legacyHostingSchedule:invoiceIssue.legacyHostingSchedule,
      created, number, reference, contract:invoiceIssue.contract, sameMinute, numbers: invoiceIssue.numbers,
      periodNumbers: invoiceIssue.periodNumbers
    }));
  } catch {}
}
function loadIssue() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(issueKey));
    if (!saved || typeof saved.reference !== 'string' ||
        !/^MD-INVC-\d{8}-\d{6}(-\d+)?$/.test(saved.number)) return;
    const created = new Date(saved.created);
    const [districtId] = JSON.parse(saved.key);
    if (!Number.isFinite(created.getTime())) return;
    if (!saved.hostingAnnual) {
      saved.legacyHostingSchedule=JSON.parse(saved.key).at(-1).some(([id])=>id==='extraStorage');
      saved.key = annualHostingEstimateKey(saved.key);
      saved.hostingAnnual = true;
      try { sessionStorage.setItem(issueKey, JSON.stringify(saved)); } catch {}
    }
    return { ...saved, created, districtId };
  } catch {}
}
// Preserve this tab's billing period and method across reloads and price revisions.
// Payment instructions and debit authorization are cleared on close and never stored.
const invoiceFormKey = 'md.deal.invoiceForm.v1';
const invoiceDraftFields = [
  'invoiceClient', 'invoiceRef', 'invoiceSigned', 'invoiceStart', 'invoiceTerm', 'invoiceCustomTerm',
  'billingFrom', 'billingThrough', 'autoFrequency', 'invoiceDue', 'invoiceDebit',
];
// A negotiated payment date belongs to one period and one payment method.
const paymentDates = new Map();
invoiceForm.addEventListener('reset', () => {
  paymentDates.clear();
  for (const field of [dueDate,debitDate]) delete field.dataset.billingPeriod;
});
function syncPaymentDate(contract) {
  const period = contract && billingPeriod(contract);
  if (!period || period.error) return;
  const field = isAuto() ? debitDate : dueDate;
  const key = [documentType(),contract.start,dateKey(period.from),dateKey(period.through)].join('|');
  const previous = field.dataset.billingPeriod;
  if (previous && previous !== key) {
    if (field.value) paymentDates.set(previous,field.value);
    else paymentDates.delete(previous);
    field.value = paymentDates.get(key) || '';
  }
  field.dataset.billingPeriod = key;
}
function saveInvoiceState() {
  if (!invoiceIssue?.number) return;
  const fields = Object.fromEntries(invoiceDraftFields.map(id => [id, $(id).value]));
  sessionStorage.setItem(invoiceFormKey, JSON.stringify({
    number: invoiceIssue.number, method: documentType(), fields, revised:invoiceIssue.key===null,
    duePeriod:dueDate.dataset.billingPeriod, debitPeriod:debitDate.dataset.billingPeriod,
    paymentDates:[...paymentDates],
    billingMode, manualMode, manualOffset, manualServiceStart, offset: Number(billingDates.value),
  }));
}
function restoreInvoiceState() {
  let state;
  try {
    const raw = sessionStorage.getItem(invoiceFormKey);
    if (!raw) return;
    sessionStorage.removeItem(invoiceFormKey);
    state = JSON.parse(raw);
  } catch { return; }
  const saved = loadIssue();
  const validPeriod = mode => periodButtons.some(button => button.dataset.period === mode);
  if (!state?.fields || !saved || saved.districtId !== $('district').value ||
      !['manual','auto'].includes(state.method) || saved.number !== state.number ||
      saved.numbers?.[state.method] !== state.number || !validPeriod(state.billingMode) ||
      !validPeriod(state.manualMode)) return;
  invoiceIssue = { ...saved, contract: saved.contract || contractReference(saved.created), reservations: {} };
  if (state.revised) invoiceIssue.key=null;
  loadTermChoices();
  for (const id of invoiceDraftFields) $(id).value = state.fields[id] ?? '';
  if (state.duePeriod) dueDate.dataset.billingPeriod=state.duePeriod;
  if (state.debitPeriod) debitDate.dataset.billingPeriod=state.debitPeriod;
  if (Array.isArray(state.paymentDates)) for (const pair of state.paymentDates) {
    if (Array.isArray(pair) && pair.length===2 && pair.every(value=>typeof value==='string'))
      paymentDates.set(pair[0],pair[1]);
  }
  $('invoiceClient').readOnly = !!saved.districtId;
  invoiceForm.elements.paymentMethod.value = state.method;
  // Legacy drafts hold an agreed billing start but no known signing date.
  manualServiceStart = state.manualServiceStart ?? !!contractStart.value;
  billingMode = state.billingMode;
  manualMode = state.manualMode;
  manualOffset = state.manualOffset;
  refreshBillingPicker(state.offset, true);
  $('newEstimate').hidden = false;
}
document.addEventListener('pricing:language', restoreInvoiceState, { once: true });
window.addEventListener('pagehide', () => {
  try { saveInvoiceState(); } catch {}
});
function documentReferences() {
  const value = $('invoiceRef').value.trim();
  const internal = /^MD-CNTR-\d{8}-\d{1,4}$/.test(value);
  return {
    reference: internal ? value : invoiceIssue.contract,
    orderRef: internal ? '' : value,
  };
}
function resetEstimate() {
  invoiceIssue = null;
  manualServiceStart = false;
  if (viewer.open) viewer.close();
  if (invoiceDialog.open) invoiceDialog.close();
  invoiceForm.reset();
  $('newEstimate').hidden = true;
  try {
    sessionStorage.removeItem(issueKey);
    sessionStorage.removeItem(invoiceFormKey);
  } catch {}
}
$('newEstimate').addEventListener('click', () => {
  if (!confirm(t('newEstimateConfirm'))) return;
  resetEstimate();
  salesTax.reset();
  render();
  openInvoice();
});
$('district').addEventListener('change', resetEstimate);
$('annualTax').addEventListener('change', () => {
  if (invoiceIssue) invoiceIssue.key = null;
});
$('invoiceRef').addEventListener('blur', () => {
  if (!invoiceIssue) return;
  if (!$('invoiceRef').value.trim()) $('invoiceRef').value = invoiceIssue.contract;
  updateReferenceWarning();
  rememberIssue();
});

function updateReferenceWarning() {
  $('referenceWarning').hidden = !invoiceIssue?.sameMinute || documentReferences().reference !== invoiceIssue.contract;
}

// Reserve a new number only after the previous one was used for a different period or tax basis.
// Browsing dates in an unissued form should not consume a number for each click.
function periodKey(charges) {
  const period = [documentType(), contractStart.value, dateKey(charges.from), dateKey(charges.through)].join('|');
  const revision = period + '|' + JSON.stringify(salesTax.capture());
  const numbers = invoiceIssue.periodNumbers;
  // Migrate a previously issued period once, retaining its original document number.
  if (numbers && Object.hasOwn(numbers,period)) {
    numbers[revision] = numbers[period];
    delete numbers[period];
  }
  return revision;
}
function rememberPeriod(charges) {
  invoiceIssue.periodNumbers ??= {};
  invoiceIssue.periodNumbers[periodKey(charges)] = invoiceIssue.number;
  rememberIssue();
}
function includesBillingDocument(issue, number) {
  return Object.values(issue.numbers).includes(number) ||
    Object.values(issue.periodNumbers || {}).includes(number);
}
function showDocumentNumber(charges) {
  const issue = invoiceIssue;
  if (!issue) return;
  const kind = documentType();
  if (charges && !charges.error && issue.periodNumbers) {
    const existing = issue.periodNumbers[periodKey(charges)];
    if (existing || Object.values(issue.periodNumbers).includes(issue.numbers[kind]))
      issue.numbers[kind] = existing;
  }
  issue.number = issue.numbers[kind];
  if (issue.number && $('invoiceNumber').value !== issue.number) rememberIssue();
  $('invoiceNumber').value = issue.number || '';
  $('invoicePreview').disabled = $('invoicePrint').disabled = !issue.number;
  if (!issue.number && !issue.reservations[kind]) {
    issue.reservations[kind] = reserveInvoiceNumber(issue.created).then(reserved => {
      delete issue.reservations[kind];
      if (invoiceIssue !== issue) return;
      // A previous period might have been selected again while the lock was pending.
      issue.numbers[kind] ??= reserved.number;
      issue.sameMinute ??= reserved.sameMinute;
      if (kind === documentType()) updateInvoiceSummary();
    });
  }
}

function markEdited() {
  invoiceDialog.querySelector('.invoice-print-frame')?.remove();
}
function updateInvoiceSummary() {
  clearInvoiceWarning();
  updateReferenceWarning();
  const auto = isAuto();
  invoiceForm.dataset.mode = documentType();
  $('manualPeriod').hidden = auto;
  $('autoPeriod').hidden = $('autoFrequency').disabled = !auto;
  $('invoiceNumber').labels[0].querySelector('span').textContent = t(auto ? 'invNoticeNumber' : 'invNumber');
  billingDates.labels[0].textContent = t(auto ? 'invAutoRange' : 'invRangeLabel');
  $('invoiceIntro').hidden = !auto;
  $('invoiceIntro').textContent = auto ? t('invAutoIntro') : '';
  const contract = billingContract();
  syncPaymentDate(contract);
  for (const field of [dueDate, debitDate]) {
    field.closest('label').hidden = field.disabled = (field === debitDate) !== auto;
    field.nextElementSibling.textContent = field.valueAsDate
      ? periodFormatter.format(field.valueAsDate) : t('invChooseDate');
  }
  $('invoiceRemit').closest('label').hidden = $('invoiceRemit').disabled = auto;
  $('debitConfirmation').hidden = authorized.disabled = !auto;
  $('invoiceCycle').textContent = t('invCycle') + ' · ' + cycleLabel();
  if (billingMode === 'custom') {
    for (const input of [billingFrom, billingThrough]) {
      input.nextElementSibling.textContent = input.valueAsDate
        ? periodFormatter.format(input.valueAsDate)
        : '';
    }
  }
  const state = pricingState();
  const charges = contract && invoiceCharges(state, contract);
  showDocumentNumber(charges);
  const ready = charges && !charges.error;
  const reason = agreementProblem($('invoiceClient').value.trim(),state,contract,charges);
  $('toContract').disabled = !!reason || !invoiceIssue?.number || !state.valid;
  const emptyField = reason && ['invoiceTerm','invoiceClient'].includes(reason[1]) && !$(reason[1]).value;
  $('agreementHint').hidden = !reason || !!charges?.error || !!emptyField;
  $('agreementHint').textContent = reason ? t(reason[0]) : '';
  $('invoiceTotalLabel').textContent = t(ready && charges.sales.pending ? 'taxPeriodNet' : auto ? 'invDebitTotal' : 'invDueTotal') +
    (ready ? ' · ' + charges.duration : '');
  $('invoicePeriod').textContent = ready ? charges.range : '';
  const taxSummary = ready && !charges.sales.pending
    ? salesTax.breakdown(charges.sales).slice(0, 2).join(' · ') : '';
  $('invoiceCalc').textContent = ready
    ? [charges.breakdown, taxSummary, ...charges.notes].filter(Boolean).join('\n') : '';
  $('invoiceAmount').textContent = ready ? dollarsAndCents.format(charges.total / 100) : '—';
  if (!serviceDateProblem() && invoiceTermYears() && !contract)
    invoiceWarning('invRangeError', 'invoiceStart');
  else if (charges?.error) invoiceWarning(charges.error, charges.field);
}
for (const button of periodButtons) {
  button.addEventListener('click', () => {
    if (button.dataset.period === billingMode) return;
    markEdited();
    const contract = billingContract();
    const previous = contract && billingPeriod(contract);
    authorized.checked = false;
    billingMode = button.dataset.period;
    if (billingMode === 'custom' && previous && !previous.error) {
      billingFrom.value = dateKey(previous.from);
      billingThrough.value = dateKey(previous.through);
    }
    refreshBillingPicker(previous?.start, true);
    updateInvoiceSummary();
  });
}
for (const [id, step] of [['billingPrev', -1], ['billingNext', 1]]) {
  $(id).addEventListener('click', () => {
    markEdited();
    authorized.checked = false;
    refreshBillingPicker(Number(billingDates.value) + step * Number(billingMode));
    updateInvoiceSummary();
  });
}
function openInvoice() {
  clearInputNotice();
  if (!pricingReady()) return;
  if (cpiLoadState === 'loading') {
    $('cpiSaveStatus').textContent = t('invWait');
    return;
  }
  const district = DISTRICTS.find((d) => d.id === $('district').value);
  const key = estimateKey();
  let resume = null;
  if (invoiceIssue?.key !== key) {
    const revising = invoiceIssue?.districtId === $('district').value;
    const prior = loadIssue();
    const saved = prior?.key === key ? prior : null;
    const created = saved?.created || new Date();
    invoiceIssue = {
      key, districtId:$('district').value, created,
      contract: (revising && invoiceIssue.contract) || saved?.contract || contractReference(created),
      numbers: {manual: saved?.numbers?.manual, auto: saved?.numbers?.auto},
      periodNumbers:saved?.periodNumbers, reservations: {}, sameMinute: saved?.sameMinute
    };
    // Preserve the original billing cycle only for an unchanged, pre-migration issue.
    invoiceIssue.legacyHostingSchedule=!!saved?.legacyHostingSchedule;
    // A revision gets fresh invoice numbers, while keeping the same district and term.
    if (!revising) {
      invoiceForm.reset();
      const basis = DealContract.basis;
      // After reload a price revision still belongs to the same draft, with a fresh invoice ID.
      if (basis && basis.districtId === $('district').value && prior?.numbers && (basis.reservedNumber || basis.number) &&
          includesBillingDocument(prior, basis.reservedNumber || basis.number) &&
          prior.districtId === $('district').value) {
        resume = basis;
        invoiceForm.elements.paymentMethod.value = basis.method;
        (isAuto() ? debitDate : dueDate).value = basis.due || '';
      }
      billingMode = manualMode = '12';
      manualOffset = 0;
      $('invoiceClient').value = district?.name || resume?.district || '';
      $('invoiceClient').readOnly = !!district;
      $('invoiceRef').value = saved?.reference || resume?.orderRef || resume?.reference || invoiceIssue.contract;
      contractSigned.value = resume ? resume.signed || '' : cpiQuotaDay(created);
      contractStart.value = resume?.start || '';
      manualServiceStart = resume ? resume.manualServiceStart ?? true : false;
    } else {
      // A price revision keeps the selected period. Only the new amount needs approval.
      authorized.checked = false;
      $('invoiceRemit').value = '';
    }
  }
  $('newEstimate').hidden = false;
  salesTax.syncInvoice();
  loadTermChoices();
  if (resume) {
    contractLength.value = resume.years > 10 ? 'other' : String(resume.years);
    if (resume.years > 10) customLength.value = String(resume.years);
    billingMode = manualMode = ({monthly:'1',quarterly:'3',half:'6',year:'12'})[resume.cycle] || 'custom';
    if (isAuto()) $('autoFrequency').value = billingMode;
    billingFrom.value = resume.from;
    billingThrough.value = resume.through;
  }
  const offset = resume ? monthPosition(resume.start, contractBoundary(resume.from, 0)) : Number(billingDates.value);
  refreshBillingPicker(offset, true);
  invoiceIssue.issued = invoiceDate(invoiceIssue.created);
  $('invoiceIssued').textContent = t('invIssued', { date: invoiceIssue.issued });
  $('invoiceRemit').placeholder = t('invRemitHint');
  $('invoiceClose').setAttribute('aria-label', t('invClose'));
  $('cpiSaveStatus').textContent = '';
  if (!invoiceDialog.open) invoiceDialog.showModal();
  invoiceHelp.refresh();
  updateInvoiceSummary();
  (district ? contractSigned : $('invoiceClient')).focus({preventScroll: true});
  invoiceDialog.scrollTop = 0;
}
function onInvoiceFieldChange(event) {
  markEdited();
  if (event.target !== authorized) authorized.checked = false;
  if (event.target.name === 'paymentMethod') {
    if (isAuto()) {
      manualMode = billingMode;
      manualOffset = Number(billingDates.value);
      billingMode = $('autoFrequency').value;
    } else if (invoiceForm.dataset.mode === 'auto') billingMode = manualMode;
    const offset = invoiceForm.dataset.mode === 'auto' ? manualOffset : Number(billingDates.value);
    refreshBillingPicker(isAuto() ? 0 : offset, true);
    invoiceHelp.refresh();
  }
  if (event.target === $('autoFrequency')) {
    billingMode = event.target.value;
    refreshBillingPicker(Number(billingDates.value));
  }
  if (event.target === $('invoiceRef')) rememberIssue();
  if (event.target === $('invoiceClient') && ['direct','exempt'].includes($('taxMode').value)) {
    salesTax.reset();
    render();
  }
  if (event.target === contractStart) manualServiceStart = true;
  if (event.target === contractSigned || event.target === contractStart)
    refreshBillingPicker(Number(billingDates.value), true);
  if (event.target === contractLength || event.target === customLength)
    refreshBillingPicker(0, !$('billingCustom').hidden);
  if (event.target === billingDates) refreshBillingPicker(Number(billingDates.value));
  updateInvoiceSummary();
}
customLength.addEventListener('beforeinput', (event) => {
  if (event.data == null) return;
  const value =
    customLength.value.slice(0, customLength.selectionStart) +
    event.data +
    customLength.value.slice(customLength.selectionEnd);
  if (value && !/^[1-9]\d{0,3}$/.test(value)) event.preventDefault();
});
customLength.addEventListener('input', () => {
  if (!customLength.validity.valid) customLength.value = '';
});
invoiceForm.addEventListener('input', onInvoiceFieldChange);
$('autoServiceStart').addEventListener('click', () => {
  markEdited();
  authorized.checked = false;
  manualServiceStart = false;
  refreshBillingPicker(Number(billingDates.value), true);
  updateInvoiceSummary();
  contractStart.focus({preventScroll:true});
});
invoiceForm.addEventListener('change', (event) => {
  if (event.target === contractLength && contractLength.value === 'other') {
    customLength.focus();
  }
});
invoiceDialog.addEventListener('close', () => {
  $('invoiceRemit').value = '';
  authorized.checked = false;
  invoiceDialog.querySelector('.invoice-print-frame')?.remove();
});
$('invoiceClose').addEventListener('click', () => invoiceDialog.close());
$('invoiceExclude').addEventListener('click', () => {
  markEdited();
  authorized.checked = false;
  $('cpiApply').checked = false;
  render();
  // Reprice through the same revision path as editing the calculator.
  openInvoice();
  (isAuto() ? $('autoFrequency') : periodButtons.find((button) => button.dataset.period === billingMode)).focus();
});
function invoiceProblem(client, contract, charges, forAgreement = false) {
  const dateProblem = serviceDateProblem();
  if (dateProblem) return dateProblem;
  if (!client) return ['invClientError', 'invoiceClient'];
  if (!invoiceTermYears())
    return ['invTermError', contractLength.value === 'other' ? 'invoiceCustomTerm' : 'invoiceTerm'];
  if (!contract) return ['invRangeError', 'invoiceStart'];
  if (charges.error) return [charges.error, charges.field];
  const date = isAuto() ? debitDate : dueDate;
  // A manual payment date and tax status can be agreed after the contract draft.
  if (forAgreement && !isAuto() && (!date.value || date.validity.valid)) return null;
  if (!date.value) return [isAuto() ? 'invDebitMissing' : 'invDueMissing', date.id];
  if (!date.validity.valid) return [isAuto() ? 'invDebitError' : 'invDueError', date.id];
  if (charges.sales.pending) return ['invTaxError', 'invoiceTaxMode'];
  if (isAuto() && !authorized.checked) return ['invAuthError', authorized.id];
  return null;
}

function agreementProblem(district, state, contract, charges) {
  const problem = invoiceProblem(district, contract, charges, true);
  if (problem) return problem;
  if (charges.start >= 12 || charges.end > 12) return ['invFirstYear'];
  if (contract.term > 100 || contract.signed < '1900-01-01' || !state.base) return ['invContractLimits'];
  return null;
}
function transferInvoice() {
  clearInvoiceWarning();
  const districtId = $('district').value;
  const district = DISTRICTS.find(item => item.id === districtId)?.name || $('invoiceClient').value.trim();
  const state = pricingState();
  const contract = billingContract();
  const charges = contract && invoiceCharges(state, contract);
  const problem = agreementProblem(district, state, contract, charges);
  if (problem) return invoiceWarning(...problem, true);
  if (!state.valid || !invoiceIssue?.number) return;
  const {config} = state;
  const info = {
    districtId, district, dealKey:dealKey(state), ...documentReferences(), reservedNumber: invoiceIssue.number,
    number: invoiceProblem(district, contract, charges) ? '' : invoiceIssue.number,
    issued: cpiQuotaDay(invoiceIssue.created), students: config.students, rate: state.base / 100,
    from: dateKey(charges.from), through: dateKey(charges.through),
    month: $('cpiBaseMonth').value, index: config.base, enabled: config.enabled,
    floor: config.noDecrease ? '0' : '', cap: config.useCap ? String(config.cap) : '',
  };
  const extras = {};
  const taxable = {};
  const mapping = {taxLicense:'license', extraAi:'ai', extraStorage:'hosting', extraSupport:'telnyx', extraIntegration:'custom', extraDistrictApi:'districtApi'};
  for (const item of state.selected) extras[mapping[item.key]] = item.cents / 100;
  for (const box of $('invoiceTax').querySelectorAll('[data-tax-key]'))
    taxable[mapping[box.dataset.taxKey]] = box.checked;
  const snapshot = {
    ...info, termsRevision:'1.3', signed:contract.signed, start:contract.start, manualServiceStart,
    years: contract.term, schools: state.schools, districtSite:state.districtSite,
    extras, hostingAnnual:true, legacyHostingSchedule:charges.legacyHostingSchedule, developmentAtStart:true,
    taxable, tax: $('invoiceTaxMode').value, amount:charges.total,
    cycle: paymentCycle(),
    method: isAuto() ? 'auto' : 'manual',
    due: (isAuto() ? debitDate : dueDate).value,
  };
  rememberPeriod(charges);
  DealBuilder.transfer(snapshot);
}
$('toContract').addEventListener('click', transferInvoice);

// Size the preview to the invoice, including drafts and wrapped payment details.
// The dialog caps the height and leaves any scrolling inside the document.
let previewSize;
function fitPreview(frame) {
  const paper = frame.contentDocument.querySelector('main');
  const resize = () => {
    const height = Math.ceil(paper.getBoundingClientRect().height);
    if (height && frame.isConnected) frame.style.height = height + 'px';
  };
  previewSize?.disconnect();
  previewSize = new ResizeObserver(resize);
  previewSize.observe(paper, { box: 'border-box' });
  resize();
}

// The same self-contained invoice is used for both actions. Printing the frame
// avoids printing the calculator and needs neither a popup nor a download.
function showInvoiceDocument(html, preview, problem) {
  const host = preview ? viewer : invoiceDialog;
  const issue = invoiceIssue;
  host.querySelector('.invoice-frame')?.remove();
  const frame = document.createElement('iframe');
  frame.title = t(isAuto() ? 'invNotice' : 'invPayable');
  frame.className = 'invoice-frame';
  if (preview) {
    $('viewerTitle').textContent = frame.title;
    $('viewerSave').disabled = !!problem;
    $('viewerWarning').hidden = !problem;
    $('viewerWarning').textContent = problem ? t('invDraft') + ' · ' + t(problem[0]) : '';
    $('viewerPrint').disabled = true;
  } else {
    frame.classList.add('invoice-print-frame');
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
  }
  frame.addEventListener('load', async () => {
    try {
      if (preview && frame.isConnected && viewer.open) fitPreview(frame);
      await frame.contentDocument.fonts.ready;
      if (!frame.isConnected || !host.open || problem || issue !== invoiceIssue) return;
      if (!preview) frame.contentWindow.addEventListener('afterprint', () => frame.remove(), { once: true });
      if (preview) $('viewerPrint').disabled = false;
      else frame.contentWindow.print();
    } catch {
      if (preview) viewer.close();
      invoiceWarning('invFailed');
    }
  }, { once: true });
  frame.srcdoc = html;
  host.append(frame);
  if (preview) viewer.showModal();
}
$('viewerSave').addEventListener('click', () => {
  const frame = viewer.querySelector('iframe');
  if (!frame || !invoiceIssue?.number) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([frame.srcdoc], {type: 'text/html;charset=utf-8'}));
  link.download = invoiceIssue.number + '-' + documentType() + '-' + language + '.html';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
});
$('viewerBack').addEventListener('click', () => viewer.close());
viewer.addEventListener('close', () => {
  previewSize?.disconnect();
  viewer.querySelector('iframe')?.remove();
});
$('viewerPrint').addEventListener('click', () => viewer.querySelector('iframe').contentWindow.print());

invoiceForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!invoiceDialog.open || !invoiceIssue?.number) return;
  const preview = event.submitter !== $('invoicePrint');
  const { number, issued } = invoiceIssue;
  clearInvoiceWarning();
  const state = pricingState();
  if (!state.valid) {
    invoiceDialog.close();
    pricingReady();
    return;
  }
  const client = $('invoiceClient').value.trim();
  const contract = billingContract();
  const charges = contract && invoiceCharges(state, contract);
  const problem = invoiceProblem(client, contract, charges);
  if (!preview && problem) return invoiceWarning(problem[0], problem[1], true);
  const auto = isAuto();
  const date = auto ? debitDate : dueDate;
  const payment = {
    auto, cycle: auto ? cycleLabel() : '',
    due: date.valueAsDate && date.validity.valid ? periodFormatter.format(date.valueAsDate) : '—',
    instructions: auto ? '' : $('invoiceRemit').value.trim(),
  };
  try {
    const data = { client, number, ...documentReferences(), issued, payment, draft: Boolean(problem) };
    const html = invoiceDocument(data, state, charges?.error ? null : charges);
    if (!problem) rememberPeriod(charges);
    showInvoiceDocument(html, preview, problem);
  } catch {
    invoiceWarning('invFailed');
  }
});
