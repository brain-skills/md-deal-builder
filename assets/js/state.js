'use strict';

const pricingRangeIds = ['priceRange', 'schools', 'students'];
const signingMonthKey = 'md.deal.cpi.signingMonth.v1';

// Version 1 stored students per school. Only the estimator used that unit.
function legacyEnrollment(schools, perSchool) {
  const count = Number(schools ?? 1), size = Number(perSchool ?? 1000);
  if (Number.isInteger(count) && count>=1 && count<=300 &&
      Number.isInteger(size) && size>=50 && size<=4000) return String(count*size);
  return $('students').defaultValue;
}

// Older manual estimates allowed larger totals. Directory enrollment is separate.
function clampSavedEnrollment(value) {
  const max = $('students').max;
  return Number.isSafeInteger(Number(value)) && Number(value) > Number(max) ? max : value;
}

function rememberPricingInputs() {
  const overrides = [];
  function remember(input, group) {
    const checkbox = input.type === 'checkbox';
    const select = input.type === 'select-one';
    const decimal = inputRules.has(input.id);
    const calculatedRate = input.id==='extraAiRate' || input.id==='extraSupportRate';
    const prefix = 'md.deal.' + group;
    const key = prefix + (calculatedRate ? '.v3.' : input.id==='students' ? '.v2.' : '.v1.') + input.id;
    try {
      let saved = localStorage.getItem(key);
      if (input.id==='students') {
        const total = clampSavedEnrollment(saved ?? legacyEnrollment(
          localStorage.getItem(prefix+'.v1.schools'), localStorage.getItem(prefix+'.v1.students')));
        if (total !== saved) localStorage.setItem(key,total);
        saved=total;
      }
      // v3 stores explicit overrides or "auto", even when a user enters an old default.
      if (calculatedRate) {
        if (Number.isFinite(readDecimal(input.id,saved))) overrides.push(input);
        if (saved===null) saved=localStorage.getItem(prefix+'.v2.'+input.id) ?? localStorage.getItem(prefix+'.v1.'+input.id);
      }
      if (checkbox) {
        if (saved === 'true' || saved === 'false') input.checked = saved === 'true';
      } else if (select) {
        if ([...input.options].some((option) => option.value === saved)) input.value = saved;
      } else if (decimal) {
        if (Number.isFinite(readDecimal(input.id, saved))) input.value = saved;
      } else if (saved !== null) {
        input.value = saved;
        // A range input normalizes invalid, out-of-bounds and off-step values.
        if (input.value !== saved) input.value = input.defaultValue;
      }
    } catch {}
    const event = checkbox || select ? 'change' : 'input';
    let priorOverride;
    if (calculatedRate) {
      input.addEventListener('rate:auto',()=>{
        try { localStorage.setItem(key,'auto'); } catch {}
      });
      input.addEventListener('focus',()=>{
        try { priorOverride=localStorage.getItem(key) ?? 'auto'; } catch {}
      });
    }
    input.addEventListener(event, (change) => {
      // Keep the last complete amount while the user clears or edits a field.
      if (decimal && !Number.isFinite(readDecimal(input.id, input.value))) return;
      try {
        const value=checkbox ? String(input.checked) : input.value;
        localStorage.setItem(key, change.detail?.restore && priorOverride ? priorOverride : value);
      } catch {}
    });
  }
  remember($('district'), 'selection');
  for (const id of pricingRangeIds) remember($(id), 'ranges');
  for (const { toggle, input, yearly } of services) {
    remember(toggle, 'addons');
    if (yearly) hostingBudget.load();
    else remember(input, 'addons');
  }
  const signing = $('cpiBaseMonth');
  if (!validSigningMonth(signing.value)) signing.value = cpiLocalMonth();
  try {
    // A previously saved comparison month is never a contract signing date.
    localStorage.removeItem('md.deal.cpi.currentMonth.v1');
    localStorage.removeItem('md.deal.cpi.cache.v1');
    const saved = localStorage.getItem(signingMonthKey);
    if (validSigningMonth(saved)) signing.value = saved;
  } catch {}
  signing.addEventListener('input', () => {
    if (cpiRestored || !validSigningMonth(signing.value)) return;
    try {
      localStorage.setItem(signingMonthKey, signing.value);
    } catch {}
  });
  return overrides;
}

function capturePricingState() {
  const values = {
    district: $('district').value,
    priceRange: $('priceRange').value,
    schools: $('schools').value,
    students: $('students').value,
    cpiCurrentMonth: cpiComparisonMonth(),
  };
  for (const id of CPI_INPUT_IDS) values[id] = inputRules.has(id) ? storedNumber($(id)) : $(id).value;
  const checks = {};
  for (const id of CPI_CHECK_IDS) checks[id] = $(id).checked;
  return {
    schema: 2,
    tab,
    values,
    checks,
    settings: captureRateSettings(),
    cpiFetchedAt,
    savedAt: new Date().toISOString(),
  };
}
function restorePricingState(state, preserveRates=true) {
  if (!state || ![1,2].includes(state.schema) || !state.values) return false;
  for (const id of pricingRangeIds) {
    const el = $(id);
    const saved = id==='students' && state.schema===1
      ? legacyEnrollment(state.values.schools,state.values.students) : state.values[id];
    const value = Number(id==='students' ? clampSavedEnrollment(saved) : saved);
    if (
      state.values[id] !== undefined &&
      Number.isFinite(value) &&
      value >= Number(el.min) &&
      value <= Number(el.max)
    )
      el.value = String(value);
  }
  for (const [field,range] of [['schoolCount','schools'],['studentCount','students']]) {
    $(field).setCustomValidity('');
    $(field).value = $(range).value;
  }
  if (
    typeof state.values.district === 'string' &&
    (state.values.district === '' || DISTRICTS.some((d) => d.id === state.values.district))
  )
    $('district').value = state.values.district;
  const { cpiBaseMonth, cpiCurrentMonth } = state.values;
  if (cpiMonthNumber(cpiBaseMonth) <= cpiMonthNumber(cpiCurrentMonth)) {
    $('cpiBaseMonth').value = cpiBaseMonth;
    cpiObservationMonth = cpiCurrentMonth;
  }
  for (const id of ['cpiBase', 'cpiCurrent', 'cpiCap']) {
    const raw = state.values[id];
    if (typeof raw === 'string' && Number.isFinite(readDecimal(id, raw))) $(id).value = raw;
  }
  for (const id of CPI_CHECK_IDS)
    if (typeof state.checks?.[id] === 'boolean') $(id).checked = state.checks[id];
  if (state.tab === 'group' || state.tab === 'school') tab = state.tab;
  cpiFetchedAt = Number.isFinite(Date.parse(state.cpiFetchedAt)) ? state.cpiFetchedAt : null;
  cpiSource = 'saved';
  cpiRestored = true;
  syncTabs();
  restoreRateSettings(state.settings,preserveRates);
  return true;
}
function makePricingSnapshot(source, state) {
  const doc = new DOMParser().parseFromString(source, 'text/html');
  doc.body.dataset.pricingState = JSON.stringify(state);
  return '<!doctype html>\n' + doc.documentElement.outerHTML;
}
