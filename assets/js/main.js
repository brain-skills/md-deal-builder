'use strict';

let priorIndex;
$('cpiCurrent').addEventListener('focus', () => {
  if (Number.isFinite(readDecimal('cpiCurrent')))
    priorIndex = {cpiSource,cpiObservationMonth,cpiFetchedAt};
});
for (const id of [...CPI_INPUT_IDS, ...CPI_CHECK_IDS])
  $(id).addEventListener('input', (event) => {
    if (id === 'cpiCurrent') {
      cpiEditRevision++;
      if (event.detail?.restore && priorIndex) {
        ({cpiSource,cpiObservationMonth,cpiFetchedAt} = priorIndex);
      } else {
        cpiSource = 'manual';
        cpiObservationMonth = cpiLocalMonth();
        cpiFetchedAt = null;
      }
      if (cpiLoadState !== 'loading') cpiLoadState = 'idle';
    }
    render();
  });
$('cpiRefresh').addEventListener('click', () => updateCpi(true));
$('saveCalculation').addEventListener('click', openInvoice);
let estimateId = '';
try {
  const state = JSON.parse(document.body.dataset.pricingState || '{}');
  if (restorePricingState(state)) {
    estimateId = state.savedAt || 'estimate';
  }
} catch {}
const tabCalculatorKey='md.deal.calculator.v1';
function saveTabCalculator() {
  if (estimateId) return;
  sessionStorage.setItem(tabCalculatorKey,JSON.stringify({
    pricing:capturePricingState(), tax:salesTax.capture(), source:cpiSource
  }));
}
// Saved estimates retain their own values independently of this browser's defaults.
if (!estimateId) {
  const overrides=rememberPricingInputs();
  usageBudget.restore(undefined,false,overrides);
  // The contract is tab-local. Restore its calculator independently of other tabs.
  try {
    const saved = JSON.parse(sessionStorage.getItem(tabCalculatorKey));
    const linked=[issueKey,'md.deal.draft.v1','md.deal.edit.v1'].some(id=>sessionStorage.getItem(id));
    if (saved && restorePricingState(saved.pricing,linked)) {
      salesTax.restore(saved.tax);
      // A tab may be mid-edit with the signing month later than the last observation.
      // Keep both dates so a reload cannot silently relabel the older index.
      const { cpiBaseMonth, cpiCurrentMonth } = saved.pricing.values;
      if (cpiBaseMonth > cpiCurrentMonth && validSigningMonth(cpiBaseMonth) && validSigningMonth(cpiCurrentMonth)) {
        $('cpiBaseMonth').value = cpiBaseMonth;
        cpiObservationMonth = cpiCurrentMonth;
      }
      if (saved.source === 'live' && cpiFetchedAt && validSigningMonth(cpiObservationMonth))
        cpiSource = 'live';
      else if (['manual','snapshot'].includes(saved.source)) cpiSource = saved.source;
      cpiRestored = false;
    }
  } catch {}
  window.addEventListener('pagehide', () => {
    try { saveTabCalculator(); } catch {}
  });
}
restorePricingTab(estimateId);
window.PricingInflation = {
  calculateCpiAdjustment,
  selectLatestCpi,
  makePricingSnapshot,
  capturePricingState,
  restorePricingState,
  updateCpi,
};

initializeLabels();
const cpiQuotaReady = initializeCpiQuota();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncCpiQuota();
});
window.addEventListener('pageshow', syncCpiQuota);
window.addEventListener('focus', syncCpiQuota);
