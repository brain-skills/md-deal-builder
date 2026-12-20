'use strict';

/* Match the documentation's local-time day/night schedule before first paint. */
(() => {
  const key = 'md.deal.theme',
    modes = ['auto', 'light', 'dark'];
  let mode = 'auto';
  try {
    const saved = localStorage.getItem(key);
    if (modes.includes(saved)) mode = saved;
  } catch {}
  const isNight = (date = new Date()) => date.getHours() < 7 || date.getHours() >= 19;
  function apply(next = mode) {
    mode = modes.includes(next) ? next : 'auto';
    document.documentElement.dataset.theme = mode === 'auto' ? (isNight() ? 'dark' : 'light') : mode;
    document.documentElement.dataset.themeMode = mode;
  }
  apply();
  window.MdsPricingTheme = {
    key,
    apply,
    isNight,
    get mode() {
      return mode;
    },
  };
})();
