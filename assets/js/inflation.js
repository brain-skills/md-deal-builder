'use strict';

const CPI_SERIES = 'CUUR0000SA0';
const CPI_EXAMPLE_MONTH = '2026-11';
const CPI_ENDPOINT = 'https://api.bls.gov/publicAPI/v1/timeseries/data/' + CPI_SERIES;
const CPI_QUOTA_KEY = 'megaDigitalSpace.pricing.bls.quota.v1';
const CPI_DAILY_LIMIT = 25;
const CPI_MANUAL_URL = 'https://data.bls.gov/timeseries/CUUR0000SA0';
const CPI_INPUT_IDS = ['cpiBase', 'cpiBaseMonth', 'cpiCurrent', 'cpiCap'];
const CPI_CHECK_IDS = ['cpiApply', 'cpiNoDecrease', 'cpiUseCap'];

let cpiSource = 'snapshot',
  cpiObservationMonth = null,
  cpiRenderedCalendarMonth = null,
  cpiFetchedAt = null,
  cpiLoadState = 'idle',
  cpiEditRevision = 0,
  cpiRestored = false;
let cpiFailure = '',
  cpiHttpStatus = 0,
  cpiQuotaMemory = null,
  cpiQuotaDb,
  cpiQuotaChannel,
  cpiQuotaTimer;
function cpiMonthNumber(value) {
  const match = /^(?!0000)(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
  return match ? Number(match[1]) * 12 + Number(match[2]) - 1 : NaN;
}
function cpiMonthName(value) {
  if (!Number.isFinite(cpiMonthNumber(value))) return '—';
  return new Intl.DateTimeFormat(language, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value + '-01T00:00:00Z'));
}

function cpiPercent(value) {
  const n = Math.abs(value) < 0.0000001 ? 0 : value;
  return (
    (n > 0 ? '+' : n < 0 ? '−' : '') +
    new Intl.NumberFormat(language, { maximumFractionDigits: 2 }).format(
      Math.abs(n)
    ) +
    '%'
  );
}
function calculateCpiAdjustment(config) {
  const { base, current, basePrice, students, enabled, noDecrease, useCap, cap, months } = config;
  if (
    ![base, current, basePrice, students, cap, months].every(Number.isFinite) ||
    base < 0.001 ||
    current < 0.001 ||
    base > 100000 ||
    current > 100000 ||
    basePrice < 0 ||
    students < 0 ||
    months < 0 ||
    (useCap && (cap < 0 || cap > 100))
  )
    return { valid: false };
  // Keep the ratio in thousandths of an index point until the final cent rounding.
  // For example, $15 × 320.320 / 320.000 is exactly $15.015, rounded to $15.02.
  const baseIndex = Math.round(base * 1000);
  const currentIndex = Math.round(current * 1000);
  const rawPercent = (currentIndex - baseIndex) * 100 / baseIndex;
  const annualComparison = months === 12 || months === 0;
  let numerator = noDecrease ? Math.max(currentIndex, baseIndex) : currentIndex;
  let denominator = baseIndex;
  if (useCap && annualComparison) {
    // The cap input accepts tenths of a percent, so 100% = 1,000 units.
    const ceiling = 1000 + Math.round(cap * 10);
    if (numerator * 1000 > denominator * ceiling) {
      numerator = ceiling;
      denominator = 1000;
    }
  }
  const appliedPercent = (numerator - denominator) * 100 / denominator;
  const baseCents = Math.round(basePrice * 100);
  const adjustedCents = Math.round(baseCents * numerator / denominator);
  const adjustedPrice = adjustedCents / 100;
  return {
    valid: true,
    rawPercent,
    appliedPercent,
    adjustedPrice,
    baseAnnual: baseCents * students / 100,
    adjustedAnnual: adjustedCents * students / 100,
    annualDelta: (adjustedCents - baseCents) * students / 100,
    effectivePrice: enabled ? adjustedPrice : basePrice,
    annualComparison,
  };
}
// The observation month belongs to the index, independently of the signing month.
function cpiComparisonMonth() {
  if (cpiSource === 'snapshot') return CPI_EXAMPLE_MONTH;
  return cpiObservationMonth || cpiLocalMonth();
}
function cpiConfig() {
  const useCap = $('cpiUseCap').checked;
  const currentMonth = cpiComparisonMonth();
  return {
    base: readDecimal('cpiBase'),
    current: readDecimal('cpiCurrent'),
    basePrice: price(),
    students: enrollment(),
    enabled: $('cpiApply').checked,
    noDecrease: $('cpiNoDecrease').checked,
    useCap,
    cap: useCap ? readDecimal('cpiCap') : 0,
    currentMonth,
    months: cpiMonthNumber(currentMonth) - cpiMonthNumber($('cpiBaseMonth').value),
  };
}

function cpiQuotaDay(date = new Date()) {
  return (
    date.getFullYear() +
    '-' +
    String(date.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(date.getDate()).padStart(2, '0')
  );
}
function readCpiQuota(now = new Date(), record = cpiQuotaMemory) {
  const day = cpiQuotaDay(now);
  const used = record?.day === day ? record.used : 0;
  const quota = { day, used: Number.isInteger(used) && used >= 0 && used <= CPI_DAILY_LIMIT ? used : 0 };
  // A server-specified wait can extend past the local calendar boundary.
  if (
    Number.isSafeInteger(record?.retryAt) &&
    record.retryAt > now &&
    Number.isFinite(new Date(record.retryAt).getTime())
  )
    quota.retryAt = record.retryAt;
  return quota;
}
function sameCpiQuota(a, b) {
  return a?.day === b.day && a.used === b.used && a.retryAt === b.retryAt;
}
async function initializeCpiQuota() {
  // Import only the old request counter. Never store an index or a form field here.
  let legacy = null;
  try {
    legacy = JSON.parse(localStorage.getItem(CPI_QUOTA_KEY));
  } catch {}
  try {
    cpiQuotaDb = await new Promise((resolve, reject) => {
      const open = indexedDB.open(CPI_QUOTA_KEY, 1);
      open.onupgradeneeded = () => open.result.createObjectStore('quota');
      open.onsuccess = () => resolve(open.result);
      open.onerror = open.onblocked = reject;
    });
    cpiQuotaDb.onversionchange = (event) => event.target.close();
    try {
      cpiQuotaChannel = new BroadcastChannel(CPI_QUOTA_KEY);
      cpiQuotaChannel.onmessage = syncCpiQuota;
    } catch {}
  } catch {
    cpiQuotaDb = null;
  }
  await changeCpiQuota((quota) => {
    const old = readCpiQuota(new Date(), legacy);
    quota.used = Math.max(quota.used, old.used);
    if (old.retryAt > (quota.retryAt || 0)) quota.retryAt = old.retryAt;
  });
  if (cpiQuotaDb) {
    try {
      localStorage.removeItem(CPI_QUOTA_KEY);
    } catch {}
  }
  renderCpiStatus();
}
async function changeCpiQuota(update) {
  if (cpiQuotaDb) {
    try {
      // A single read/write transaction also serializes reservations in different tabs.
      return await new Promise((resolve, reject) => {
        const tx = cpiQuotaDb.transaction('quota', 'readwrite');
        const store = tx.objectStore('quota');
        const request = store.get('bls');
        let quota, result, changed;
        request.onsuccess = () => {
          quota = readCpiQuota(new Date(), request.result ?? null);
          result = update?.(quota);
          changed = !sameCpiQuota(request.result, quota);
          if (changed) store.put(quota, 'bls');
        };
        tx.onabort = reject;
        tx.oncomplete = () => {
          cpiQuotaMemory = quota;
          resolve(result);
          if (changed && update) cpiQuotaChannel?.postMessage('changed');
        };
      });
    } catch {
      cpiQuotaDb?.close();
      cpiQuotaDb = null;
    }
  }
  cpiQuotaMemory = readCpiQuota();
  return update?.(cpiQuotaMemory);
}
async function syncCpiQuota() {
  const now = new Date(),
    prior = readCpiQuota(now);
  if (cpiRenderedCalendarMonth !== cpiLocalMonth(now)) render();
  if (sameCpiQuota(cpiQuotaMemory, prior)) scheduleCpiQuotaReset(now, prior);
  else {
    cpiQuotaMemory = prior;
    renderCpiStatus();
  }
  if (!cpiQuotaDb) return;
  await changeCpiQuota();
  if (!cpiQuotaDb || !sameCpiQuota(prior, cpiQuotaMemory)) renderCpiStatus();
}
async function reserveCpiRequest() {
  await cpiQuotaReady;
  return changeCpiQuota((quota) => {
    if (quota.used >= CPI_DAILY_LIMIT || quota.retryAt) return false;
    quota.used++;
    return quota.day;
  });
}
async function recordCpiLimit(response, requestDay, daily) {
  const retry = response.headers?.get('Retry-After')?.trim();
  const retryAt = /^\d+$/.test(retry) ? Date.now() + Number(retry) * 1000 : Date.parse(retry);
  if (Number.isFinite(new Date(retryAt).getTime()) && retryAt > Date.now()) {
    await changeCpiQuota((quota) => {
      quota.retryAt = Math.max(quota.retryAt || 0, retryAt);
    });
    return 'limit';
  }
  if (!daily) return 'rate';
  // A late response from yesterday must not exhaust today's allowance.
  await changeCpiQuota((quota) => {
    if (requestDay === quota.day) quota.used = CPI_DAILY_LIMIT;
  });
  return 'limit';
}
function renderCpiQuota(quota) {
  const remaining = CPI_DAILY_LIMIT - quota.used,
    badge = $('cpiQuota');
  $('cpiQuotaCount').textContent = remaining + ' / ' + CPI_DAILY_LIMIT;
  badge.dataset.low = String(remaining <= 5);
  badge.setAttribute('aria-label', t('cpiQuotaAria', { remaining, limit: CPI_DAILY_LIMIT }));
  badge.title =
    t('cpiQuotaTitle', { limit: CPI_DAILY_LIMIT }) + (cpiQuotaDb === null ? ' ' + t('cpiQuotaSession') : '');
  $('cpiRefresh').disabled =
    cpiQuotaDb === undefined || cpiLoadState === 'loading' || remaining === 0 || Boolean(quota.retryAt);
  return remaining;
}
function scheduleCpiQuotaReset(now, quota) {
  clearTimeout(cpiQuotaTimer);
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const deadline = Math.min(midnight.getTime(), quota.retryAt ?? Infinity);
  // Recheck the wall clock after sleep or a clock change, without polling BLS.
  cpiQuotaTimer = setTimeout(
    () => {
      const current = new Date();
      if (current >= deadline || cpiQuotaDay(current) !== quota.day) syncCpiQuota();
      else scheduleCpiQuotaReset(current, quota);
    },
    Math.min(deadline - now, 60000)
  );
}
function renderCpiStatus() {
  const now = new Date(),
    quota = readCpiQuota(now),
    remaining = renderCpiQuota(quota),
    el = $('cpiFetchStatus');
  scheduleCpiQuotaReset(now, quota);
  if (cpiFailure === 'limit' && remaining > 0 && !quota.retryAt && cpiLoadState !== 'loading') {
    cpiFailure = '';
    cpiLoadState = 'idle';
  }
  const limited = (remaining === 0 || Boolean(quota.retryAt)) && cpiLoadState !== 'loading';
  el.dataset.state = cpiLoadState === 'error' || limited ? 'error' : cpiSource === 'live' ? 'success' : '';
  let text,
    manualLink = false;
  if (cpiLoadState === 'loading') text = t('cpiLoading');
  else if (limited) {
    text =
      quota.retryAt && remaining > 0
        ? t('cpiRetryAfter', {
            time: new Date(quota.retryAt).toLocaleString(language),
          })
        : t('cpiLimitReached');
    manualLink = true;
  } else if (cpiLoadState === 'error') {
    const key =
      {
        earlier: 'earlierIndex',
        rate: 'cpiRateLimited',
        timeout: 'cpiTimedOut',
        network: 'cpiNetworkFailed',
        http: 'cpiHttpFailed',
        response: 'cpiResponseFailed',
      }[cpiFailure] || 'cpiFetchFailed';
    text = t(key, { status: cpiHttpStatus });
    manualLink = true;
  } else if (cpiLoadState === 'manualKept') text = t('cpiManualKept');
  else if (cpiSource === 'snapshot') text = t('cpiSourceSnapshot');
  else if (cpiSource === 'saved') text = t('cpiSourceSaved', { month: cpiMonthName(cpiComparisonMonth()) });
  else if (cpiSource === 'manual') text = t('cpiSourceManual', { month: cpiMonthName(cpiComparisonMonth()) });
  else
    text = t('cpiSourceLive', {
      month: cpiMonthName(cpiComparisonMonth()),
      date: new Intl.DateTimeFormat(language, {
        dateStyle: 'medium',
        timeZone: 'America/New_York',
      }).format(new Date(cpiFetchedAt)),
    });
  el.textContent = text;
  if (manualLink) {
    const link = document.createElement('a');
    link.href = CPI_MANUAL_URL;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = t('cpiOfficialLink');
    el.append(' ', link);
  }
}
function renderInflation(config, result, scopeError) {
  $('cpiCap').disabled = !$('cpiUseCap').checked;
  $('cpiCap').setAttribute('aria-label', t('cpiCapAria'));
  cpiRenderedCalendarMonth = cpiLocalMonth();
  renderCpiDates(config.currentMonth, cpiRenderedCalendarMonth);
  const invalid = !result.valid;
  const errors = [
    ['cpiBase', !Number.isFinite(config.base), 'indexFormat'],
    ['cpiCurrent', !Number.isFinite(config.current), 'indexFormat'],
    [
      'cpiBaseMonth',
      !Number.isFinite(config.months) || config.months < 0,
      config.months < 0 ? 'monthFormat' : 'cpiSigningMonthRequired',
    ],
    ['cpiCap', config.useCap && !Number.isFinite(config.cap), 'capFormat'],
  ];
  for (const [id, bad] of errors) $(id).setAttribute('aria-invalid', String(bad));
  $('cpiError').hidden = !invalid;
  $('cpiError').textContent = invalid ? t(errors.find(([, bad]) => bad)?.[2] || 'cpiInputError') : '';
  if (invalid) {
    for (const id of ['cpiChange', 'cpiAdjustedRate', 'cpiAnnualDelta']) $(id).textContent = '—';
    for (const id of ['cpiAppliedChange', 'cpiRateComparison', 'cpiAnnualComparison', 'cpiPeriodNote'])
      $(id).textContent = '';
  } else {
    $('cpiChange').textContent = cpiPercent(result.rawPercent);
    $('cpiAppliedChange').textContent = config.enabled
      ? t('cpiApplied', { value: cpiPercent(result.appliedPercent) })
      : t('cpiNotApplied');
    $('cpiAdjustedRate').textContent = rateMoney(result.adjustedPrice);
    $('cpiRateComparison').textContent = t('cpiBeforeAfter', {
      before: rateMoney(price()),
      after: rateMoney(result.adjustedPrice),
    });
    $('cpiAnnualDelta').textContent = scopeError ? '—' :
      (result.annualDelta > 0 ? '+' : result.annualDelta < 0 ? '−' : '') +
      money(Math.abs(result.annualDelta));
    $('cpiAnnualComparison').textContent = scopeError ? '' : t('cpiAnnualBeforeAfter', {
      before: money(result.baseAnnual),
      after: money(result.adjustedAnnual),
    });
    document.querySelector('[data-i18n="cpiRateLabel"]').textContent = t(
      result.annualComparison ? 'cpiRateLabel' : 'cpiComparisonRateLabel'
    );
    $('cpiPeriodNote').textContent =
      config.months === 0
        ? (config.base === config.current ? '' : t('cpiSamePeriod'))
        : t(config.months === 12 ? 'cpiAnnualPeriod' : 'cpiOtherPeriod', {
            months: String(config.months),
            base: cpiMonthName($('cpiBaseMonth').value),
            current: cpiMonthName(config.currentMonth),
          });
  }
  $('cpiGuideFormula').textContent = t('cpiFormula');
  renderCpiStatus();
}
function selectLatestCpi(payload) {
  if (payload?.status !== 'REQUEST_SUCCEEDED') throw Error('BLS request failed');
  const root = Array.isArray(payload.Results) ? payload.Results[0] : payload.Results,
    series = root?.series?.find((s) => s.seriesID === CPI_SERIES);
  if (!series || !Array.isArray(series.data)) throw Error('CPI-U series missing');
  const rows = series.data
    .filter(
      (row) =>
        /^M(0[1-9]|1[0-2])$/.test(row.period) &&
        /^(?!0000)\d{4}$/.test(String(row.year)) &&
        Number.isFinite(readDecimal('cpiCurrent', String(row.value)))
    )
    .map((row) => ({
      value: readDecimal('cpiCurrent', String(row.value)),
      month: String(row.year) + '-' + row.period.slice(1),
    }))
    .sort((a, b) => cpiMonthNumber(b.month) - cpiMonthNumber(a.month));
  if (!rows.length) throw Error('No monthly CPI-U values');
  return rows[0];
}
async function updateCpi(force = false) {
  if (cpiLoadState === 'loading') return;
  if (!force && (cpiRestored || cpiSource === 'manual' || cpiSource === 'live')) return;
  const revision = cpiEditRevision;
  cpiLoadState = 'loading';
  cpiFailure = '';
  cpiHttpStatus = 0;
  renderCpiStatus();
  let timer;
  try {
    const requestDay = await reserveCpiRequest();
    if (!requestDay) {
      cpiFailure = 'limit';
      cpiLoadState = 'error';
      return;
    }
    renderCpiStatus();
    const controller = new AbortController();
    timer = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(CPI_ENDPOINT, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => null);
    const message = Array.isArray(payload?.message)
      ? payload.message.join(' ')
      : String(payload?.message || '');
    const daily = /daily\s+(?:threshold|limit)|daily.*(?:reached|exceed)|(?:quota|limit).*\bday\b/i.test(
      message
    );
    if (daily || response.status === 429) {
      const cpiKind = await recordCpiLimit(response, requestDay, daily);
      throw Object.assign(new Error('BLS request limit'), { cpiKind });
    }
    if (!response.ok) {
      cpiHttpStatus = response.status;
      throw Object.assign(new Error('BLS HTTP ' + response.status), { cpiKind: 'http' });
    }
    let latest;
    try {
      latest = selectLatestCpi(payload);
    } catch {
      throw Object.assign(new Error('Invalid CPI-U response'), { cpiKind: 'response' });
    }
    const fetchedAt = new Date().toISOString();
    if (revision !== cpiEditRevision) {
      cpiLoadState = 'manualKept';
      return;
    }
    if (latest.month < $('cpiBaseMonth').value) {
      cpiFailure = 'earlier';
      cpiLoadState = 'error';
      return;
    }
    $('cpiCurrent').value = latest.value.toFixed(3);
    cpiObservationMonth = latest.month;
    cpiSource = 'live';
    cpiFetchedAt = fetchedAt;
    cpiLoadState = 'idle';
  } catch (error) {
    cpiFailure = error.cpiKind || (error.name === 'AbortError' ? 'timeout' : 'network');
    cpiLoadState = 'error';
  } finally {
    clearTimeout(timer);
    render();
  }
}
