'use strict';

// Tooltips live in their dialog's top layer and use viewport coordinates.
function dialogTips(dialog, {width = 310, center = false} = {}) {
  let active = null;
  let leaveTimer;
  function hide() {
    clearTimeout(leaveTimer);
    if (!active) return;
    active.tip.hidden = true;
    active = null;
  }
  function show(hint) {
    hide();
    active = hint;
    const {button, tip, sideAnchor} = hint;
    const bounds = dialog.getBoundingClientRect();
    const rect = button.getBoundingClientRect();
    const margin = 8;
    const above = rect.top - bounds.top - 2 * margin;
    const below = bounds.bottom - rect.bottom - 2 * margin;
    const edge = sideAnchor?.getBoundingClientRect().left;
    const sideRoom = edge - bounds.left - 3 * margin;
    const beside = sideRoom >= Math.min(400, width);
    const room = beside ? dialog.clientHeight - 2 * margin : Math.max(above, below, 40);
    tip.style.maxHeight = room + 'px';
    tip.style.width = Math.min(width, beside ? sideRoom : dialog.clientWidth - 2 * margin) + 'px';
    tip.hidden = false;
    if (sideAnchor) {
      // Measure the content without the decorative arrow or a previous scrollbar.
      tip.removeAttribute('data-side');
      tip.removeAttribute('data-scroll');
      tip.toggleAttribute('data-scroll', tip.scrollHeight > tip.clientHeight);
      tip.scrollTop = 0;
    }
    // Beside a comparison table keep the other help buttons and prices accessible.
    if (beside) {
      const midpoint = rect.top + rect.height / 2;
      const y = Math.max(bounds.top + margin, Math.min(midpoint - tip.offsetHeight / 2, bounds.bottom - tip.offsetHeight - margin));
      tip.style.left = edge - tip.offsetWidth - 2 * margin + 'px';
      tip.style.top = y + 'px';
      tip.style.setProperty('--tip-arrow-y', (midpoint - y) + 'px');
      tip.dataset.side = 'left';
      return;
    }
    const middle = rect.left + rect.width / 2;
    const ideal = center ? middle - tip.offsetWidth / 2 : rect.right - tip.offsetWidth;
    const x = Math.max(bounds.left + margin, Math.min(ideal, bounds.left + dialog.clientWidth - margin - tip.offsetWidth));
    const onTop = above >= tip.offsetHeight || above > below;
    tip.style.left = x + 'px';
    tip.style.top = (onTop ? rect.top - margin - tip.offsetHeight : rect.bottom + margin) + 'px';
    if (center) {
      tip.style.setProperty('--tip-arrow-x', (middle - x) + 'px');
      tip.dataset.side = onTop ? 'above' : 'below';
    }
  }
  function leave(hint) {
    if (active !== hint || hint.button.matches(':focus-visible')) return;
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(hide, 160);
  }
  function attach(button, tip, sideAnchor) {
    const hint = {button, tip, sideAnchor};
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') show(hint);
    });
    button.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse') leave(hint);
    });
    tip.addEventListener('pointerenter', () => clearTimeout(leaveTimer));
    tip.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse') leave(hint);
    });
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) show(hint);
    });
    button.addEventListener('click', event => {
      if (active === hint && (event.pointerType === 'touch' || event.detail === 0)) hide();
      else show(hint);
    });
    button.addEventListener('blur', () => {
      if (active === hint && !tip.matches(':hover')) hide();
    });
  }

  document.addEventListener('pointerdown', event => {
    if (active && !active.button.contains(event.target) && !active.tip.contains(event.target)) hide();
  });
  dialog.addEventListener('keydown', event => {
    if (active?.tip.hasAttribute('data-scroll') && event.target===active.button) {
      const step=active.tip.clientHeight-24;
      const delta={ArrowDown:32,ArrowUp:-32,PageDown:step,PageUp:-step}[event.key];
      if (delta) {
        event.preventDefault();
        active.tip.scrollTop+=delta;
        return;
      }
    }
    if (active && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      hide();
    }
  });
  // Element scroll events do not bubble. Let users scroll a long hint in place.
  dialog.addEventListener('scroll', event => {
    if (active && !active.tip.contains(event.target)) hide();
  }, true);
  for (const type of ['close', 'input', 'submit']) dialog.addEventListener(type, hide);
  window.addEventListener('resize', hide);
  return {attach, hide};
}
