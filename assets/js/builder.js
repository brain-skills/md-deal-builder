'use strict';

// Only one workspace is active. Its print rules also apply to Ctrl+P.
const DealBuilder = (() => {
  const root = document.documentElement;
  const steps = [...document.querySelectorAll('.deal-route button')];
  const routes = ['estimate', 'terms', 'document'];
  const headings = ['.pricing-header h1', '#editor h1', '#document-page h1'];
  const storageKey = 'md.deal.view';
  const current = () => root.dataset.view;
  let lastScroll = 0;

  function matchesEstimate(state = pricingState()) {
    const basis = DealContract.basis;
    if (!basis) return DealContract.active && !$('district').value;
    if (!state.valid || basis.districtId !== $('district').value) return false;
    // A new estimate can have identical prices but a different set of billing documents.
    const number = basis.reservedNumber || basis.number;
    if (invoiceIssue && number && invoiceIssue.number !== number) return false;
    if (invoiceIssue && basis.from && !matchesBillingSnapshot(basis)) return false;
    if (invoiceIssue && basis.years &&
        (Number(basis.years)!==invoiceTermYears() ||
         (!basis.districtId && basis.district!==$('invoiceClient').value.trim()))) return false;
    if (invoiceIssue && basis.signed &&
        (basis.signed !== contractSigned.value || basis.start !== contractStart.value)) return false;
    if (!basis.districtId && (!$('schoolCount').validity.valid || !$('studentCount').validity.valid)) return false;
    if (!basis.dealKey) {
      // Earlier drafts only stored the district, counts and rates.
      return basis.schools === state.schools && basis.students === state.config.students &&
        Math.round(basis.rate * 100) === state.base;
    }
    return basis.dealKey === dealKey(state);
  }
  function updateLink(state) {
    const matches = matchesEstimate(state);
    steps[2].disabled = !matches;
  }

  function display(requested) {
    const view = !matchesEstimate() ? 'estimate' :
      requested === 'document' && !DealContract.saved ? 'terms' : requested;
    const estimate = view === 'estimate';
    const preview = view === 'document';
    if (current() === 'estimate' && !estimate) lastScroll = scrollY;
    root.dataset.view = view;
    for (const style of document.querySelectorAll('head [data-contract]'))
      style.media = estimate ? 'not all' : 'all';
    for (const style of document.querySelectorAll('head [data-calc]'))
      style.media = estimate ? 'all' : 'not all';
    $('calculator-page').hidden = !estimate;
    $('contract-page').hidden = estimate;
    for (const button of steps) {
      if (button.dataset.view === view) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
    updateLink();
    if (!estimate) DealContract.show(preview);
    const heading = document.querySelector(headings[routes.indexOf(view)]);
    document.title = heading.textContent + (preview ? ' · ' + DealContract.reference : '') + ' · Deal Builder';
    try { sessionStorage.setItem(storageKey,view); } catch {}
    window.scrollTo(0, estimate ? lastScroll : 0);
    if (!estimate) {
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    }
  }

  function go(view) {
    if (current() === view) return;
    history.pushState({view}, '', '#' + view);
    display(view);
  }

  for (const button of steps) button.addEventListener('click', () => {
    const view = button.dataset.view;
    if (view !== 'estimate' && current() === 'estimate' && !matchesEstimate()) return openInvoice();
    if (view === 'document' && current() !== view) {
      if (DealContract.saved) return go('document');
      if (current() === 'estimate') {
        go('terms');
      }
      $('fields').requestSubmit();
      return;
    }
    go(view);
  });
  $('restart').onclick = () => $('fresh').click();
  // Rebuild the same step with a consistent locale, including document templates.
  for (const button of $('languageSwitch').querySelectorAll('button')) {
    button.addEventListener('click',()=>{
      if (button.lang===language) return;
      if (current()==='estimate') {
        // A date mismatch can be translated without losing either CPI observation.
        const state = pricingState();
        if ((state.scopeError || state.invalid.length) && !pricingReady()) return;
        const invalid=usageBudget.firstError();
        if (invalid) return usageBudget.open(invalid);
      }
      try {
        saveTabCalculator();
        if (!DealContract.saveLanguageState()) throw new Error('draft');
        saveInvoiceState();
        localStorage.setItem(dealLanguageKey,button.lang);
      } catch {
        alert(tr('Не удалось сохранить данные сделки. Язык не изменён.',
          'Could not save the deal. The language has not changed.'));
        return;
      }
      location.reload();
    });
  }
  // Section anchors scroll inside the agreement, without adding extra wizard steps.
  document.querySelector('#document-page nav').addEventListener('click', e => {
    const link = e.target.closest('a');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    $(link.hash.slice(1))?.scrollIntoView({block:'start'});
  });
  window.addEventListener('popstate', e => {
    for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
    display(routes.includes(e.state?.view) ? e.state.view : 'estimate');
  });
  let initial = location.hash.slice(1);
  if (!routes.includes(initial)) {
    try { initial = sessionStorage.getItem(storageKey); } catch {}
  }
  display(routes.includes(initial) ? initial : 'estimate');
  document.addEventListener('pricing:render', event => updateLink(event.detail));
  invoiceDialog.addEventListener('close', () => updateLink());
  history.replaceState({view:current()}, '', location.href);

  return {
    go,
    transfer(snapshot) {
      if (!DealContract.importEstimate(snapshot)) return;
      invoiceDialog.close();
      go('terms');
    },
    restart() {
      resetEstimate();
      $('district').value = '';
      $('district').dispatchEvent(new Event('change', {bubbles:true}));
      for (const id of pricingRangeIds) {
        $(id).value = $(id).defaultValue;
        $(id).dispatchEvent(new Event('input'));
      }
      for (const {toggle,input} of services) {
        input.value = input.defaultValue;
        toggle.checked = toggle.defaultChecked;
        input.dispatchEvent(new Event('input'));
        toggle.dispatchEvent(new Event('change'));
      }
      usageBudget.reset();
      hostingBudget.reset();
      if ($('usage').open) $('usage').close();
      for (const id of CPI_CHECK_IDS) $(id).checked = $(id).defaultChecked;
      for (const id of ['cpiBase', 'cpiCurrent', 'cpiCap']) $(id).value = $(id).defaultValue;
      cpiEditRevision++;
      cpiSource = 'snapshot';
      cpiFetchedAt = cpiObservationMonth = null;
      cpiLoadState = 'idle';
      $('cpiBaseMonth').value = validSigningMonth(CPI_EXAMPLE_MONTH) ? CPI_EXAMPLE_MONTH : cpiLocalMonth();
      $('cpiBaseMonth').dispatchEvent(new Event('input'));
      selectPricingTab('scope');
      lastScroll = 0;
      display('estimate');
      history.replaceState({view:'estimate'}, '', '#estimate');
    }
  };
})();

// Keep the exact count inputs and their sliders on the same bounded values.
for (const [id,slider] of [['schoolCount','schools'],['studentCount','students']]) {
  const count = $(id), range = $(slider);
  count.required = true;
  count.value = range.value;
  range.addEventListener('input', () => {
    count.setCustomValidity('');
    count.value = range.value;
  },true);
  count.addEventListener('input', () => {
    count.setCustomValidity('');
    if (count.validity.valid) {
      range.value = count.value;
      range.dispatchEvent(new Event('input',{bubbles:true}));
    } else {
      const limit=nf.format(Number(count.max));
      count.setCustomValidity(tr('Введите целое число от 1 до '+limit+'.','Enter a whole number from 1 to '+limit+'.'));
      render();
    }
  });
  count.addEventListener('change', () => {
    if (!count.validity.valid) count.reportValidity();
  });
  count.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      count.value = range.value;
      range.dispatchEvent(new Event('input'));
      count.blur();
    }
  });
}

// A saved agreement can change tabs without creating an edit. Restore that
// tab on reload just as we do when switching the interface language.
window.addEventListener('pagehide', () => {
  if (document.documentElement.dataset.view === 'terms') DealContract.saveLanguageState();
});
