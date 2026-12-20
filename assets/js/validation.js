'use strict';

// Keep the editable text separate from the numbers used by pricing and saved estimates.
const numberInputs = [...document.querySelectorAll('#pricingSettings input[data-places]')];
const inputRules = new Map();
for (const el of numberInputs) {
  const places = Number(el.dataset.places);
  const pattern = '[0-9]+([.,][0-9]{1,' + places + '})?';
  el.pattern = pattern;
  inputRules.set(el.id, {
    syntax: new RegExp('^' + pattern + '$'),
    places,
    min: Number(el.dataset.min),
    max: Number(el.dataset.max ?? Infinity),
    hint: places === 3 ? 'indexFormat' : places === 1 ? 'capFormat' : 'amountFormat',
  });
}
function enrollment() {
  const district = DISTRICTS.find((d) => d.id === $('district').value);
  return district ? district.total : Number($('students').value);
}
// An unfinished decimal separator after a whole number should not make the totals flicker.
function decimalText(el) {
  return el.value.replace(/[.,]$/, '');
}
function readDecimal(id, raw = decimalText($(id))) {
  const rule = inputRules.get(id);
  if (typeof raw !== 'string' || !rule.syntax.test(raw)) return NaN;
  const value = Number(raw.replace(',', '.'));
  if (!Number.isFinite(value) || value < rule.min || value > rule.max) return NaN;
  if (rule.places === 2) {
    const multiplier = id === 'extraIntegrationRate' || id === 'extraStorageRate' ? 1 : 12;
    if (!Number.isSafeInteger(Math.round(value * 100) * multiplier)) return NaN;
  }
  return value;
}
function normalizeDecimal(raw) {
  return raw.replace(/^([.,])/, '0$1').replace(/^0+(?=[0-9])/, '');
}
function editableDecimal(id, raw, draft) {
  const value = normalizeDecimal(raw);
  if (Number.isFinite(readDecimal(id, value))) return true;
  if (!draft) return false;
  if (value === '') return true;
  if (/^[0-9]+[.,]$/.test(value) && Number.isFinite(readDecimal(id, value.slice(0, -1)))) return true;
  // A positive CPI-U index below one may start with 0, 0.0 or 0.00.
  return inputRules.get(id).min > 0 && /^0([.,]0{0,2})?$/.test(value);
}
let noticeTimer;
function clearInputNotice() {
  clearTimeout(noticeTimer);
  $('inputNotice').hidden = true;
  $('inputNotice').textContent = '';
}
function showInputNotice(el, restored = false) {
  const notice = $('inputNotice');
  clearInputNotice();
  notice.textContent = (restored ? t('valueRestored') + ' ' : '') + el.title;
  notice.hidden = false;
  noticeTimer = setTimeout(clearInputNotice, 4000);
}
function labelInputRules() {
  clearInputNotice();
  for (const el of numberInputs) el.title = t(inputRules.get(el.id).hint);
}
document.addEventListener('pricing:language', labelInputRules);

function protectPricingInput(el) {
  const rule = inputRules.get(el.id);
  const valid = (value) => Number.isFinite(readDecimal(el.id, value));
  let original = el.value,
    previous = el.value,
    edited = false,
    caret = 0;
  function proposed(text) {
    return el.value.slice(0, el.selectionStart) + text + el.value.slice(el.selectionEnd);
  }
  function reject(event) {
    event.preventDefault();
    showInputNotice(el);
  }
  el.addEventListener('focus', () => {
    clearInputNotice();
    if (valid(el.value)) {
      original = el.value;
      edited = false;
    }
    previous = el.value;
  });
  el.addEventListener('paste', (event) => {
    const text = event.clipboardData?.getData('text/plain');
    if (!text || !editableDecimal(el.id, proposed(text), false)) reject(event);
  });
  el.addEventListener('beforeinput', (event) => {
    previous = el.value;
    caret = el.selectionStart;
    if (!event.cancelable || !event.inputType?.startsWith('insert') || event.data == null) return;
    const draft = event.inputType === 'insertText' && event.data.length === 1;
    if (!editableDecimal(el.id, proposed(event.data), draft)) reject(event);
  });
  // Cover mobile keyboards, autocomplete, undo and drops even when beforeinput is missing.
  el.addEventListener(
    'input',
    (event) => {
      clearInputNotice();
      const draft = !['insertFromPaste', 'insertFromDrop', 'insertReplacementText'].includes(event.inputType);
      if (!editableDecimal(el.id, el.value, draft)) {
        el.value = previous;
        el.setSelectionRange(caret, caret);
        event.stopImmediatePropagation();
        showInputNotice(el);
        return;
      }
      const raw = el.value,
        next = normalizeDecimal(raw);
      if (raw !== next) {
        const pos = Math.max(0, el.selectionStart + next.length - raw.length);
        el.value = next;
        el.setSelectionRange(pos, pos);
      }
      previous = el.value;
      edited = true;
    },
    true
  );
  function commit(cancel = false) {
    let value = decimalText(el);
    const restore = cancel || !valid(value);
    if (restore) value = original;
    if (el.value !== value || el.validity.badInput || (restore && edited)) {
      el.value = value;
      el.dispatchEvent(new CustomEvent('input', { bubbles: true, detail:{restore} }));
    }
    if (restore && !cancel) showInputNotice(el, true);
    else clearInputNotice();
  }
  el.addEventListener('blur', (event) => {
    if (!valid(decimalText(el)) && ['saveCalculation', 'printBtn'].includes(event.relatedTarget?.id)) return;
    commit();
  });
  el.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'Escape' || event.key === 'Enter') {
      event.preventDefault();
      if (event.key === 'Escape') commit(true);
      el.blur();
    } else if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const scale = 10 ** rule.places;
      const n = readDecimal(el.id);
      if (!Number.isFinite(n)) return;
      const next = (Math.round(n * scale) + (event.key === 'ArrowUp' ? 1 : -1)) / scale;
      if (!valid(String(next))) return;
      el.value = next.toFixed(rule.places).replace('.', el.value.includes(',') ? ',' : '.');
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
}
for (const el of numberInputs) protectPricingInput(el);
