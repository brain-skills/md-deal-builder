'use strict';

// Sales tax is added to the customer's price. Never include it in license rates or revenue.
const salesTax = (() => {
  const annual = $('annualTax');
  const invoice = $('invoiceTax');
  const keys = ['taxLicense', ...services.map(item => item.toggle.id), 'extraDistrictApi'];
  const mode = $('taxMode');
  const boxes = annual.querySelector('.tax-items');
  for (const key of keys) {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.defaultChecked = true;
    box.dataset.taxKey = key;
    box.autocomplete = 'off';
    const text = document.createElement('span');
    text.dataset.i18n = key;
    label.append(box, text);
    boxes.append(label);
  }
  const controls = annual.querySelector('.tax-controls').cloneNode(true);
  controls.querySelector('select').id = 'invoiceTaxMode';
  invoice.append(controls, annual.querySelector('.tax-note').cloneNode());
  const fields = root => [...root.querySelectorAll('[data-tax-key]')];
  const inputs = fields(annual);
  const copies = fields(invoice);
  const invoiceMode = $('invoiceTaxMode');
  function syncInvoice() {
    invoiceMode.value = mode.value;
    copies.forEach((box, i) => { box.checked = inputs[i].checked; });
  }
  function reset() {
    mode.value = 'pending';
    inputs.forEach(box => { box.checked = true; });
    for (const root of [annual, invoice]) root.querySelector('details').open = false;
    syncInvoice();
  }
  reset();
  annual.addEventListener('change', () => {
    syncInvoice();
    render();
  });
  invoice.addEventListener('input', () => {
    mode.value = invoiceMode.value;
    inputs.forEach((box, i) => { box.checked = copies[i].checked; });
    render();
    // The input event then bubbles to invoiceForm, updating its period totals.
  });
  function calculate(subtotal, licenses, selected, addons) {
    const status = mode.value;
    const rate = ['6','7','8'].includes(status) ? Number(status) : 0;
    const pending = status === 'pending';
    const items = new Map([['taxLicense', licenses]]);
    selected.forEach(({key}, i) => items.set(key, addons[i]));
    const included = inputs.filter(box => box.checked && items.has(box.dataset.taxKey));
    const taxable = rate ? included.reduce((sum, box) => sum + items.get(box.dataset.taxKey), 0) : 0;
    // Work in cents. Apply the combined rate once to the period's taxable subtotal.
    const tax = Math.floor(taxable / 100) * rate + Math.round((taxable % 100) * rate / 100);
    const total = subtotal + tax;
    const error = rate && !included.length ? 'taxLineError'
      : !Number.isSafeInteger(total) ? 'invAmountError' : '';
    const note = pending ? 'taxReview' : rate ? 'taxCheck' : status === 'direct' ? 'taxPermit' : 'taxProof';
    const label = rate ? t('taxBasis', {rate, base: money(taxable / 100)}) : t('taxCharged');
    const charged = included.filter(box=>items.get(box.dataset.taxKey)>0);
    const scope = rate && charged.length && charged.length < [...items.values()].filter(cents=>cents>0).length
      ? t('taxItems') + ' · ' + charged.map(box => t(box.dataset.taxKey)).join(', ') : '';
    return {subtotal, tax, total, taxable, rate, pending, note, label, error, scope};
  }
  function breakdown(result) {
    const preTax = t('taxSubtotal') + ' ' + dollarsAndCents.format(result.subtotal / 100);
    if (result.pending) return [t('taxReview')];
    return [preTax, result.label + ' · ' + dollarsAndCents.format(result.tax / 100),
      result.rate ? result.scope : t(result.note)].filter(Boolean);
  }
  function display(state) {
    const result = calculate(state.annualCents, state.rateCents * state.config.students,
      state.selected, state.selected.map(item => item.annualCents));
    for (const root of [annual, invoice]) {
      root.querySelector('details').hidden = !result.rate;
      fields(root).forEach(box => {
        box.parentElement.hidden = box.dataset.taxKey !== 'taxLicense' &&
          !state.selected.some(item => item.key === box.dataset.taxKey);
      });
      root.querySelector('.tax-note').textContent = t(state.valid && result.error ? result.error : result.note);
    }
    const lines = annual.querySelector('dl');
    lines.replaceChildren();
    function row(label, cents) {
      const line = document.createElement('div');
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = state.valid ? money(cents / 100) : '—';
      line.append(dt, dd);
      lines.append(line);
    }
    if (!result.pending) {
      row(t('taxSubtotal'), result.subtotal);
      row(state.valid ? result.label : t('taxCharged'), result.error ? NaN : result.tax);
    }
    row(t(result.pending ? 'taxAnnualNet' : result.rate ? 'taxAnnual' : 'taxAnnualZero'), result.error ? NaN : result.total);
  }
  function capture() {
    // Keep the original deal key for documents issued before district setup was available.
    const saved=inputs.filter(box=>box.dataset.taxKey!=='extraDistrictApi' || hostingBudget.requiresSetup);
    return {mode:mode.value, taxable:Object.fromEntries(saved.map(box=>[box.dataset.taxKey, box.checked]))};
  }
  function restore(state) {
    if (!state || !Array.from(mode.options).some(option=>option.value===state.mode)) return;
    mode.value=state.mode;
    for (const box of inputs) box.checked=state.taxable?.[box.dataset.taxKey] !== false;
    syncInvoice();
  }
  return { calculate, breakdown, display, reset, syncInvoice, capture, restore };
})();
