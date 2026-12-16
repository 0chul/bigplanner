// Static product and video pages keep their campaign links as a fallback.
// Load the existing same-origin request page only when a visitor asks for it.
(() => {
  if (!window.HTMLDialogElement) return;
  const links = document.querySelectorAll('a[data-tour-request], a.button[href*="/request/"], a.button[href$="#demo-request"]');
  if (!links.length) return;

  const style = document.createElement('style');
  style.textContent = `
    html:has(.fs-request-dialog[open]) { overflow: hidden; }
    .fs-request-dialog { width: min(504px, 100% - 28px); max-width: none; padding: 0; border: 0; margin: auto; border-radius: 20px; background: white; }
    .fs-request-dialog::backdrop { background: rgb(15 23 37 / 56%); backdrop-filter: blur(4px); }
    .fs-request-dialog iframe { width: 100%; max-height: calc(100dvh - 32px); border: 0; display: block; }
    .fs-request-dialog iframe:not([data-ready]) { position: absolute; visibility: hidden; }
    .fs-request-dialog > a { display: block; padding: 28px; color: #2056c7; text-align: center; }
    .fs-request-dialog:has([data-ready]) > a { display: none; }
  `;
  document.head.append(style);
  const dialog = document.createElement('dialog');
  dialog.className = 'fs-request-dialog';
  const fallback = document.createElement('a');
  dialog.append(fallback);
  document.body.append(dialog);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });

  for (const link of links) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
          link.origin !== location.origin) return;
      event.preventDefault();
      document.querySelector('video')?.pause();
      link.focus({ preventScroll: true });
      const label = link.textContent.trim();
      dialog.setAttribute('aria-label', label);
      fallback.href = link.href;
      fallback.textContent = label + ' …';
      let frame = dialog.querySelector('iframe');
      if (frame?.src !== link.href) {
        frame?.remove();
        frame = document.createElement('iframe');
        frame.title = label;
        frame.dataset.demoRequest = '';
        frame.src = link.href;
        dialog.append(frame);
      }
      dialog.showModal();
      if (frame.hasAttribute('data-ready')) frame.contentDocument.querySelector('[data-step-focus]')?.focus();
    });
  }
})();
