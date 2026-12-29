// All scope data remains local. Only an explicit copy, file, print or email action uses the brief.
(() => {
  const get = id => document.getElementById(id);
  const doc = get('brief');
  const unknown = document.querySelector('main').dataset.unknown;
  const fields = [get('q-sites'), get('q-monthly')];
  const editor = document.querySelector('.editor');
  const tasks = [...editor.querySelectorAll('input[type=checkbox]')];
  const log = get('q-log');
  const locale = document.documentElement.lang;
  const status = get('q-status');
  const copy = get('q-copy');
  const addr = document.querySelector('.contact bdi').textContent;
  const addressButton = get('q-address');
  if (addressButton && typeof navigator.clipboard?.writeText === 'function') {
    addressButton.hidden = false;
    addressButton.addEventListener('click', async () => {
      const result = get('q-address-status');
      result.textContent = '';
      try {
        await navigator.clipboard.writeText(addr);
        result.textContent = addressButton.dataset.done;
      } catch {
        window.getSelection()?.selectAllChildren(document.querySelector('.contact bdi'));
      }
    });
  }
  const controls = [copy,get('q-save'),get('q-print'),get('q-email')];
  const languages = document.querySelector('header details');
  document.addEventListener('click', event => {
    if (!languages.contains(event.target)) languages.open = false;
  });
  languages.addEventListener('keydown', event => {
    if (event.key === 'Escape' && languages.open) {
      languages.open = false;
      languages.querySelector('summary').focus();
    }
  });
  const digits = s => s.trim().replace(/[０-９]/g, d => d.charCodeAt(0)-0xff10)
    .replace(/[٠-٩]/g, d => d.charCodeAt(0)-0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0)-0x6f0);
  const numbers = new Intl.NumberFormat(locale, {useGrouping:false});
  const names = typeof Intl.ListFormat === 'function' && new Intl.ListFormat(locale);

  function update() {
    let invalid = false;
    for (const field of fields) {
      const raw = digits(field.value);
      const n = Number(raw);
      const wrong = raw !== '' && (!/^[0-9]+$/.test(raw) || n < +field.dataset.min || n > +field.dataset.max);
      field.setAttribute('aria-invalid', String(wrong));
      invalid ||= wrong;
      get('result-'+field.id.slice(2)).textContent = !raw || wrong ? unknown : numbers.format(n);
    }
    const selected = tasks.filter(el => el.checked).map(el => el.value);
    get('result-tasks').textContent = selected.length ? names ? names.format(selected) : selected.join(' · ') : unknown;
    get('result-records').textContent = log.value;
    get('q-invalid').hidden = !invalid;
    controls.forEach(el => { el.disabled = invalid; });
    status.textContent = '';
    return !invalid;
  }

  function body() {
    const rows = [...doc.querySelectorAll('dl div')].map(row =>
      row.querySelector('dt').textContent + ' — ' + row.querySelector('dd').textContent);
    const items = [...doc.querySelectorAll('li')].map(li => '• ' + li.textContent);
    return [doc.querySelector('p').textContent, rows.join('\n'), get('brief').querySelector('h3').textContent
      + '\n' + items.join('\n'), doc.lastElementChild.textContent].join('\n\n');
  }
  function fileText() {
    return get('subject').textContent + '\n\n' + body();
  }
  copy.addEventListener('click', async () => {
    if (!update()) return;
    try {
      await navigator.clipboard.writeText(fileText());
      status.textContent = copy.dataset.copied;
    } catch {
      const selection = window.getSelection();
      selection?.selectAllChildren(doc);
      status.textContent = copy.dataset.manual;
    }
  });
  get('q-save').addEventListener('click', () => {
    if (!update()) return;
    const file = new Blob(['\uFEFF',fileText().replace(/\n/g,'\r\n')],{type:'text/plain;charset=utf-8'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'facilities-rfq-'+locale.toLowerCase()+'.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href),30000);
  });
  get('q-email').addEventListener('click', () => {
    if (update()) location.href = 'mailto:' + addr + '?subject=' +
      encodeURIComponent(get('subject').textContent) + '&body=' + encodeURIComponent(body().replace(/\n/g,'\r\n'));
  });
  get('q-print').addEventListener('click', () => { if (update()) window.print(); });
  get('q-reset').addEventListener('click', () => {
    fields.forEach(f => { f.value = ''; });
    tasks.forEach(el => { el.checked = el.defaultChecked; });
    log.selectedIndex = 0;
    update();
    fields[0].focus();
  });
  editor.addEventListener('input', update);
  editor.addEventListener('change', update);
  window.addEventListener('pageshow', update);
  update();
  editor.hidden = get('q-tools').hidden = get('q-email').hidden = false;
})();
