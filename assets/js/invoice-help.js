'use strict';

// Buttons are siblings of labels so opening help cannot change a field's value.
const invoiceHelp = (() => {
  const hints = [];
  let active = null;
  let leaveTimer;
  function hide() {
    clearTimeout(leaveTimer);
    if (!active) return;
    active.tip.hidden = true;
    active = null;
  }
  function show(hint) {
    hide();
    active = hint;
    const { button, tip } = hint;
    const bounds = invoiceDialog.getBoundingClientRect();
    const rect = button.getBoundingClientRect();
    const margin = 8;
    const above = rect.top - bounds.top - 2 * margin;
    const below = bounds.bottom - rect.bottom - 2 * margin;
    tip.style.maxHeight = Math.max(above, below, 40) + 'px';
    tip.style.width = Math.min(310, invoiceDialog.clientWidth - 2 * margin) + 'px';
    tip.hidden = false;
    const x = Math.max(bounds.left + margin, rect.right - tip.offsetWidth);
    const y = above >= tip.offsetHeight || above > below
      ? rect.top - margin - tip.offsetHeight : rect.bottom + margin;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }
  function leave(hint) {
    if (active !== hint || hint.button.matches(':focus-visible')) return;
    leaveTimer = setTimeout(hide, 160);
  }

  function attach(field, labelKey, tipKey, caption = field.labels[0], controls = [field]) {
    const anchor = document.createElement(caption.parentElement.tagName === 'LEGEND' ? 'span' : 'div');
    anchor.classList.add('invoice-hint-anchor', ...caption.classList);
    caption.replaceWith(anchor);
    anchor.append(caption);
    const button = document.createElement('button');
    const tip = document.createElement('span');
    button.id = field.id + 'Help';
    button.type = 'button';
    button.className = 'invoice-help';
    button.innerHTML = controlIcons.info;
    const icon = button.querySelector('svg');
    icon.setAttribute('viewBox', '2 2 20 20');
    icon.setAttribute('aria-hidden', 'true');
    tip.id = field.id + 'Tip';
    tip.className = 'invoice-tip';
    tip.setAttribute('role', 'tooltip');
    tip.hidden = true;
    for (const node of [button, ...controls]) node.setAttribute('aria-describedby', tip.id);
    anchor.append(button);
    invoiceDialog.append(tip);
    const hint = {button, tip, labelKey, tipKey};
    hints.push(hint);
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') show(hint);
    });
    button.addEventListener('pointerleave', () => leave(hint));
    tip.addEventListener('pointerenter', () => clearTimeout(leaveTimer));
    tip.addEventListener('pointerleave', () => leave(hint));
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) show(hint);
    });
    button.addEventListener('click', event => {
      if (active === hint && (event.pointerType === 'touch' || event.detail === 0)) hide();
      else show(hint);
    });
    button.addEventListener('blur', () => {
      if (active === hint && !tip.matches(':hover')) hide();
    });
  }

  attach($('invoiceClient'), 'invClient', () => $('invoiceClient').readOnly ? 'invDistrictTip' : 'invClientTip');
  attach($('invoiceNumber'), () => isAuto() ? 'invNoticeNumber' : 'invNumber', () => isAuto() ? 'invNoticeTip' : 'invNumberTip');
  attach($('autoFrequency'), 'invAutoFrequency', 'invFrequencyTip');
  attach($('invoiceRef'), 'invReference', 'invReferenceTip');
  attach(contractSigned, 'invSignedLabel', 'invSignedTip');
  attach(contractStart, 'invStart', 'invStartTip');
  attach(contractLength, 'invTerm', 'invTermTip');
  attach(customLength, 'invCustomTerm', 'invYearsTip');
  attach($('billingQuestion'), 'invPeriodQuestion', 'invPeriodTip', $('billingQuestion'), [invoiceForm.querySelector('.billing-options')]);
  attach(billingDates, () => isAuto() ? 'invAutoRange' : 'invRangeLabel', 'invDatesTip');
  attach(billingFrom, 'invFrom', 'invFromTip');
  attach(billingThrough, 'invThrough', 'invThroughTip');
  attach($('paymentFields'), 'invMethod', 'invMethodTip', $('paymentFields').querySelector('legend > span'),
    [$('invoiceManual'), $('invoiceAuto')]);
  attach(dueDate, 'invDue', 'invDueTip');
  attach(debitDate, 'invDebit', 'invDebitTip');
  attach($('invoiceRemit'), 'invRemit', 'invRemitTip');
  attach(authorized, 'invAuthorize', 'invAuthTip', $('invoiceCycle'));
  attach($('invoiceTaxMode'), 'taxLabel', 'invTaxTip');
  for (const box of $('invoiceTax').querySelectorAll('[data-tax-key]')) {
    const key = box.dataset.taxKey;
    box.id = 'invoiceTax-' + key;
    attach(box, key, key === 'taxLicense' ? 'invTaxLicenseTip' : 'invTaxServiceTip');
  }

  function refresh() {
    hide();
    for (const {button, tip, labelKey, tipKey} of hints) {
      const label = t(typeof labelKey === 'function' ? labelKey() : labelKey);
      button.setAttribute('aria-label', t('invHelp', {field: label}));
      tip.textContent = t(typeof tipKey === 'function' ? tipKey() : tipKey, {service: label});
      if ((tipKey === 'invPeriodTip' || tipKey === 'invFrequencyTip') && $('extraStorage').checked && !invoiceIssue?.legacyHostingSchedule)
        tip.textContent += ' ' + t('invHostingRule');
    }
  }
  document.addEventListener('pointerdown', event => {
    if (active && !active.button.contains(event.target) && !active.tip.contains(event.target)) hide();
  });
  invoiceDialog.addEventListener('keydown', event => {
    if (active && event.key === 'Escape') {
      event.preventDefault();
      hide();
    }
  });
  for (const type of ['close', 'scroll', 'input', 'submit']) invoiceDialog.addEventListener(type, hide);
  window.addEventListener('resize', hide);
  document.addEventListener('pricing:language', refresh);
  return {refresh};
})();
