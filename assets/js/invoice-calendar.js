'use strict';

// Keep ISO dates and validation on the invoice form. Only Done commits the draft.
(() => {
  const picker = $('invoiceCalendar');
  const month = $('calendarMonth');
  const year = $('calendarYear');
  const grid = $('calendarDays');
  const previous = $('calendarPrev');
  const next = $('calendarNext');
  const apply = $('calendarApply');
  const today = $('calendarToday');
  let source, draft, earliest, latest, view;
  const pad = (value) => String(value).padStart(2, '0');
  const inRange = (day) => day >= earliest && day <= latest;
  const monthKey = (date) => dateKey(date).slice(0, 7);

  function place() {
    if (!picker.open) return;
    const rect = source.getBoundingClientRect();
    const height = picker.offsetHeight;
    const below = innerHeight - rect.bottom;
    const top = below >= height + 14 || below >= rect.top ? rect.bottom + 6 : rect.top - height - 6;
    picker.style.left = Math.max(8, Math.min(rect.left, innerWidth - picker.offsetWidth - 8)) + 'px';
    picker.style.top = Math.max(8, Math.min(top, innerHeight - height - 8)) + 'px';
  }
  function renderMonth(focusDay) {
    const key = monthKey(view);
    const first = earliest.slice(0, 7), last = latest.slice(0, 7);
    year.value = view.getUTCFullYear();
    month.value = key.slice(5);
    for (const option of month.options) {
      const candidate = key.slice(0, 5) + option.value;
      option.disabled = candidate < first || candidate > last;
    }
    previous.disabled = key <= first;
    next.disabled = key >= last;
    const current = cpiQuotaDay();
    today.disabled = !inRange(current);
    apply.disabled = !inRange(draft) || !draft.startsWith(key);
    const days = document.createDocumentFragment();
    const mondayFirst = language === 'ru';
    const shortDay = new Intl.DateTimeFormat(language, { weekday: 'short', timeZone: 'UTC' });
    for (let i = 0; i < 7; i++) {
      const label = document.createElement('span');
      const text = shortDay.format(Date.UTC(2023, 0, 1 + i + Number(mondayFirst)));
      label.textContent = text[0].toUpperCase() + text.slice(1);
      days.append(label);
    }
    const count = monthBoundary(key + '-01', 1);
    count.setUTCDate(0);
    const longDate = new Intl.DateTimeFormat(language, { dateStyle: 'full', timeZone: 'UTC' });
    for (let i = 1; i <= count.getUTCDate(); i++) {
      const day = key + '-' + pad(i);
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.day = day;
      button.textContent = i;
      if (i === 1) button.style.gridColumnStart = (view.getUTCDay() + (mondayFirst ? 6 : 0)) % 7 + 1;
      button.disabled = !inRange(day);
      button.setAttribute('aria-label', longDate.format(contractBoundary(day, 0)));
      button.setAttribute('aria-pressed', String(day === draft));
      if (day === current) button.setAttribute('aria-current', 'date');
      button.tabIndex = -1;
      days.append(button);
    }
    grid.replaceChildren(days);
    const active = grid.querySelector('[data-day="' + (focusDay || draft) + '"]') ||
      grid.querySelector('button[aria-current]:enabled') || grid.querySelector('button:enabled');
    active.tabIndex = 0;
    place();
    if (focusDay) active.focus({ preventScroll: true });
  }
  function showMonth(key, focusDay) {
    const first = earliest.slice(0, 7), last = latest.slice(0, 7);
    view = contractBoundary((key < first ? first : key > last ? last : key) + '-01', 0);
    renderMonth(focusDay);
  }
  function open(input) {
    source = input;
    earliest = source.min;
    latest = source.max;
    if (source === billingThrough && billingFrom.validity.valid) earliest = billingFrom.value;
    draft = inRange(source.value) ? source.value : '';
    const initial = draft || (inRange(cpiQuotaDay()) ? cpiQuotaDay() : earliest);
    $('calendarCaption').textContent = source.labels[0].querySelector('span').textContent;
    for (const [id, label] of [
      ['calendarClose', 'invCalendarClose'], ['calendarMonth', 'invMonthLabel'],
      ['calendarYear', 'invYearLabel'], ['calendarPrev', 'signingPrevious'], ['calendarNext', 'signingNext'],
    ]) $(id).setAttribute('aria-label', t(label));
    year.min = Number(earliest.slice(0, 4));
    year.max = Number(latest.slice(0, 4));
    const formatter = new Intl.DateTimeFormat(language, { month: 'long', timeZone: 'UTC' });
    month.replaceChildren();
    for (let i = 0; i < 12; i++) {
      const name = formatter.format(Date.UTC(2024, i, 1));
      month.add(new Option(name[0].toUpperCase() + name.slice(1), pad(i + 1)));
    }
    source.setAttribute('aria-expanded', 'true');
    showMonth(initial.slice(0, 7));
    picker.showModal();
    place();
    grid.querySelector('[tabindex="0"]').focus({ preventScroll: true });
  }
  for (const input of invoiceForm.querySelectorAll('input[type="date"]')) {
    input.setAttribute('aria-haspopup', 'dialog');
    input.setAttribute('aria-controls', picker.id);
    input.setAttribute('aria-expanded', 'false');
    // Show the localized date on focus. Only expose native date segments for keyboard edits.
    input.addEventListener('blur', () => input.classList.remove('date-editing'));
    for (const type of ['click', 'keydown']) {
      input.addEventListener(type, (event) => {
        if (type === 'keydown' && !['Enter', ' ', 'ArrowDown'].includes(event.key)) {
          if (/^(\d|Tab|ArrowLeft|ArrowRight|ArrowUp|Home|End|Backspace|Delete)$/.test(event.key))
            input.classList.add('date-editing');
          return;
        }
        event.preventDefault();
        open(input);
      });
    }
  }
  function move(delta) {
    view.setUTCMonth(view.getUTCMonth() + delta);
    renderMonth();
  }
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  month.addEventListener('change', () => showMonth(monthKey(view).slice(0, 5) + month.value));
  year.addEventListener('change', () => {
    const value = year.validity.valid && year.value ? Number(year.value) : view.getUTCFullYear();
    showMonth(String(value).padStart(4, '0') + '-' + month.value);
  });
  today.addEventListener('click', () => {
    draft = cpiQuotaDay();
    showMonth(draft.slice(0, 7), draft);
  });
  grid.addEventListener('click', (event) => {
    if (!event.target.dataset.day) return;
    draft = event.target.dataset.day;
    renderMonth(draft);
  });
  grid.addEventListener('keydown', (event) => {
    const delta = { ArrowUp: -7, ArrowDown: 7, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!delta) return;
    event.preventDefault();
    const date = contractBoundary(event.target.dataset.day, 0);
    date.setUTCDate(date.getUTCDate() + delta);
    if (inRange(dateKey(date))) showMonth(monthKey(date), dateKey(date));
  });
  apply.addEventListener('click', () => {
    if (!inRange(draft) || !draft.startsWith(monthKey(view))) return;
    if (source.value !== draft) {
      source.value = draft;
      source.dispatchEvent(new Event('input', { bubbles: true }));
      source.dispatchEvent(new Event('change', { bubbles: true }));
    }
    picker.close();
  });
  $('calendarClose').addEventListener('click', () => picker.close());
  picker.addEventListener('close', () => {
    source.setAttribute('aria-expanded', 'false');
    if (picker.matches(':focus-within') || document.activeElement === document.body)
      source.focus({ preventScroll: true });
  });
  window.addEventListener('resize', place);
})();
