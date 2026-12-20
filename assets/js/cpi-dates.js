'use strict';

function cpiLocalMonth(now = new Date()) {
  return cpiQuotaDay(now).slice(0, 7);
}

function validSigningMonth(value) {
  return Number.isFinite(cpiMonthNumber(value)) && value <= cpiLocalMonth();
}

const renderCpiDates = (() => {
  const trigger = $('cpiBaseMonth'),
    badge = $('cpiCurrentMonth'),
    picker = $('signingPicker'),
    month = $('signingMonth'),
    year = $('signingYear'),
    previous = $('signingPrevious'),
    next = $('signingNext');
  let locale;
  const pad = (n) => String(n).padStart(2, '0');

  function translate() {
    locale = language;
    picker.classList.remove('compact');
    const fmt = new Intl.DateTimeFormat(language, { month: 'long' });
    month.replaceChildren();
    for (let i = 0; i < 12; i++) {
      const name = fmt.format(new Date(2000, i, 1));
      month.add(new Option(name[0].toUpperCase() + name.slice(1), pad(i + 1)));
    }
    for (const control of [month, year, previous, next]) {
      control.setAttribute('aria-label', t(control.id));
    }
  }
  function display(value) {
    return month.options[Number(value.slice(5)) - 1].text + ' ' + value.slice(0, 4);
  }
  function position() {
    if (!picker.open) return;
    const edge = 8,
      gap = 4;
    const rect = trigger.getBoundingClientRect();
    picker.style.width = rect.width + 'px';
    picker.style.left = rect.left + 'px';
    const compact = rect.width < 224;
    if (picker.classList.contains('compact') !== compact) {
      picker.classList.toggle('compact', compact);
      for (const option of month.options) option.label = compact ? option.text.slice(0, 3) : option.text;
    }
    const below = rect.bottom + gap;
    const above = rect.top - gap - picker.offsetHeight;
    const maxTop = document.documentElement.clientHeight - picker.offsetHeight - edge;
    picker.style.top =
      Math.max(edge, Math.min(below <= maxTop || above < edge ? below : above, maxTop)) + 'px';
  }
  function syncPicker(today) {
    const lastYear = today.slice(0, 4);
    if (year.options[0]?.value !== lastYear) {
      const years = document.createDocumentFragment();
      for (let i = Number(lastYear); i >= 1; i--) {
        const value = String(i).padStart(4, '0');
        years.append(new Option(value, value));
      }
      year.replaceChildren(years);
    }
    year.value = trigger.value.slice(0, 4);
    month.value = trigger.value.slice(5);
    for (const option of month.options) option.disabled = year.value + '-' + option.value > today;
    previous.disabled = trigger.value === '0001-01';
    next.disabled = trigger.value >= today;
  }
  function renderDates(indexMonth, today) {
    if (locale !== language) translate();
    badge.dateTime = indexMonth;
    badge.textContent = display(indexMonth);
    $('cpiSigningValue').textContent = display(trigger.value);
    if (picker.open) {
      syncPicker(today);
      position();
    }
  }
  function choose(value) {
    if (!validSigningMonth(value) || value === trigger.value) return;
    trigger.value = value;
    trigger.dispatchEvent(new Event('input', { bubbles: true }));
    trigger.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function move(delta) {
    const n = cpiMonthNumber(trigger.value) + delta;
    choose(String(Math.floor(n / 12)).padStart(4, '0') + '-' + pad((n % 12) + 1));
  }
  function open() {
    syncPicker(cpiLocalMonth());
    trigger.setAttribute('aria-expanded', 'true');
    picker.showModal();
    position();
  }
  trigger.addEventListener('click', open);
  trigger.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    open();
  });
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  month.addEventListener('change', () => choose(year.value + '-' + month.value));
  year.addEventListener('change', () => {
    const value = year.value + '-' + month.value;
    const today = cpiLocalMonth();
    choose(value > today ? today : value);
  });
  picker.addEventListener('click', (event) => {
    if (event.target !== picker) return;
    const { left, right, top, bottom } = picker.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
      picker.close();
  });
  picker.addEventListener('close', () => trigger.setAttribute('aria-expanded', 'false'));
  new ResizeObserver(position).observe(trigger);
  window.addEventListener('resize', position);
  window.addEventListener('scroll', position, { passive: true });
  return renderDates;
})();
