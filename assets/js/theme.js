'use strict';

(() => {
  const theme = window.MdsPricingTheme,
    control = document.getElementById('themeSwitch'),
    button = document.getElementById('themeButton'),
    menu = document.getElementById('themeMenu');
  const options = [...menu.querySelectorAll('[data-theme-choice]')];
  const icons = { auto: controlIcons.auto, light: controlIcons.light, dark: controlIcons.dark };
  const text = tr(
    { theme: 'Сменить тему', auto: 'Авто (День/ночь)', light: 'Светлая', dark: 'Тёмная' },
    { theme: 'Change theme', auto: 'Auto (day/night)', light: 'Light', dark: 'Dark' }
  );
  function refresh() {
    button.innerHTML = icons[theme.mode];
    button.title = text.theme + ': ' + text[theme.mode];
    button.setAttribute('aria-label', button.title);
    menu.setAttribute('aria-label', text.theme);
    options.forEach((option) => {
      option.setAttribute('aria-checked', String(option.dataset.themeChoice === theme.mode));
      option.querySelector('[data-theme-label]').textContent = text[option.dataset.themeChoice];
    });
  }
  function close(focus = false) {
    menu.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    if (focus) button.focus();
  }
  function open() {
    menu.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    options.find((option) => option.dataset.themeChoice === theme.mode).focus();
  }
  button.addEventListener('click', () => (menu.hidden ? open() : close()));
  button.addEventListener('keydown', (event) => {
    if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      open();
    } else if (event.key === 'Escape') close();
  });
  options.forEach((option) =>
    option.addEventListener('click', () => {
      theme.apply(option.dataset.themeChoice);
      try {
        localStorage.setItem(theme.key, theme.mode);
      } catch {}
      refresh();
      close(true);
    })
  );
  menu.addEventListener('keydown', (event) => {
    const index = options.indexOf(document.activeElement);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? options.length - 1
            : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
      options[next].focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (!control.contains(event.target)) close();
  });
  control.addEventListener('focusout', (event) => {
    if (!control.contains(event.relatedTarget)) close();
  });
  document.addEventListener('pricing:close-menus', () => close());
  document.addEventListener('pricing:language', refresh);
  window.addEventListener('storage', (event) => {
    if (event.key === theme.key) {
      theme.apply(event.newValue);
      refresh();
    }
  });
  let timer;
  function schedule() {
    clearTimeout(timer);
    theme.apply();
    const now = new Date(),
      next = new Date(now);
    if (now.getHours() < 7) next.setHours(7, 0, 0, 0);
    else if (now.getHours() < 19) next.setHours(19, 0, 0, 0);
    else {
      next.setDate(next.getDate() + 1);
      next.setHours(7, 0, 0, 0);
    }
    timer = setTimeout(schedule, next - now + 50);
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) schedule();
  });
  window.addEventListener('pageshow', schedule);
  refresh();
  schedule();
})();
