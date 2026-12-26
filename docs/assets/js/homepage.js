// The search form and compact navigation share one dismissible space below the bar.
(() => {
  const header = document.getElementById('maxlist-home-header');
  const toggles = header.querySelectorAll('button[aria-controls]');
  let current;

  function closePanel(restoreFocus = false) {
    if (!current) return;
    current.setAttribute('aria-expanded', 'false');
    header.removeAttribute('data-panel');
    if (restoreFocus) current.focus();
    current = null;
  }

  for (const toggle of toggles) {
    toggle.addEventListener('click', () => {
      const opening = current !== toggle;
      closePanel();
      if (!opening) return;
      current = toggle;
      current.setAttribute('aria-expanded', 'true');
      const id = current.getAttribute('aria-controls');
      header.dataset.panel = id;
      document.getElementById(id).querySelector('input, a').focus();
    });
  }

  // offline.js stops propagation on local anchors, so dismiss before it handles them.
  document.addEventListener('click', (event) => {
    if (!header.contains(event.target) || event.target.closest('a')) closePanel();
  }, true);
  document.addEventListener('focusin', (event) => {
    if (!header.contains(event.target)) closePanel();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closePanel(true);
  });
  matchMedia('(max-width: 960px)').addEventListener('change', () => closePanel());
})();
