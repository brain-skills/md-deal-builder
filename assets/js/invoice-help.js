'use strict';

// Buttons are siblings of labels so opening help cannot change a field's value.
const invoiceHelp = (() => {
  const hints = [];
  const tips = dialogTips(invoiceDialog);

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
    hints.push({button, tip, labelKey, tipKey});
    tips.attach(button, tip);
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
    tips.hide();
    for (const {button, tip, labelKey, tipKey} of hints) {
      const label = t(typeof labelKey === 'function' ? labelKey() : labelKey);
      button.setAttribute('aria-label', t('invHelp', {field: label}));
      tip.textContent = t(typeof tipKey === 'function' ? tipKey() : tipKey, {service: label});
      if ((tipKey === 'invPeriodTip' || tipKey === 'invFrequencyTip') && $('extraStorage').checked && !invoiceIssue?.legacyHostingSchedule)
        tip.textContent += ' ' + t('invHostingRule');
    }
  }
  document.addEventListener('pricing:language', refresh);
  return {refresh};
})();
