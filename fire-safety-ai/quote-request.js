// Keep edits on the page. Only an opted-in visit to our web form carries draft choices.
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
  const carry = get('q-carry');
  const destinations = document.querySelectorAll('#q-call, #q-demo');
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
  // Transfer only normalized numbers and option indices, never text, URL parameters
  // or personal details. The receiving form checks the route and consumes it once.
  const key = 'bp:facility-quote:v1';
  const koreanDemoKey = 'bp:facility-quote:ko-demo:v1';
  function clearTransfer() {
    if (!carry) return;
    carry.checked = false;
    try {
      sessionStorage.removeItem(key);
      sessionStorage.removeItem(koreanDemoKey);
      carry.parentElement.hidden = false;
    } catch {
      carry.parentElement.hidden = true;
    }
  }
  for (const next of destinations) next.addEventListener('click', event => {
    if (!carry?.checked || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || next.origin !== location.origin) return;
    if (!update()) {
      event.preventDefault();
      fields.find(field => field.getAttribute('aria-invalid') === 'true')?.focus();
      return;
    }
    const [sites, monthly] = fields.map(field => digits(field.value) === '' ? null : Number(digits(field.value)));
    try {
      const targetKey = locale === 'ko' && next.id === 'q-demo' ? koreanDemoKey : key;
      sessionStorage.setItem(targetKey, JSON.stringify({
        created: Date.now(), locale, sites, monthly, tasks: tasks.map(el => el.checked), log: log.selectedIndex,
      }));
    } catch {
      // If tab storage is unavailable, keep the form link and allow manual copy.
      event.preventDefault();
      carry.checked = false;
      carry.parentElement.hidden = true;
      status.textContent = copy.dataset.manual;
      doc.focus();
    }
  });
  window.addEventListener('pageshow', clearTransfer);
  clearTransfer();
  get('q-reset').addEventListener('click', () => {
    clearTransfer();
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
