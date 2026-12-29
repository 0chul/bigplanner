(() => {
  const find = id => document.getElementById(id);
  const fields = [...document.querySelectorAll('.choices select')];
  const rows = [...document.querySelectorAll('#note dd')];
  const actions = [...document.querySelectorAll('.follow li')];
  const notice = document.querySelector('.notice');
  const repeat = find('repeat');
  const caption = find('sample-caption');
  const languages = document.querySelector('header details');
  if (languages) {
    document.addEventListener('click', event => {
      if (!languages.contains(event.target)) languages.open = false;
    });
    languages.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        languages.open = false;
        languages.querySelector('summary').focus();
      }
    });
  }
  const rtl = document.documentElement.dir === 'rtl';
  let version = 0;

  function update() {
    version++;
    notice.textContent = '';
    fields.forEach((field, i) => {
      const selected = field.selectedOptions[0];
      rows[i].textContent = selected.textContent;
      if (rtl) field.dir = rows[i].dir = selected.dir || 'rtl';
    });
    // Availability, permission and the engineering slot are independent.
    const [, guest, access, slot] = fields.map(field => field.selectedIndex);
    const scheduled = guest > 0 && slot > 0;
    const flags = [!access, !guest, !slot, scheduled && guest !== slot,
      scheduled && guest === slot && access > 0, repeat.checked];
    actions.forEach((line, i) => { line.hidden = !flags[i]; });
  }

  function choose(values, repeated) {
    fields.forEach((field, i) => { field.selectedIndex = values[i]; });
    repeat.checked = repeated;
    update();
  }

  function noteText() {
    const lines = rows.map(row => {
      const value = rtl && row.dir === 'ltr' ? '\u2066' + row.textContent + '\u2069' : row.textContent;
      return row.previousElementSibling.textContent + ' — ' + value;
    });
    const title = find('note-title').textContent + (caption.hidden ? '' : ' · ' + caption.textContent);
    return [title, ...lines, document.querySelector('.follow h3').textContent,
      ...actions.filter(line => !line.hidden).map(line => '• ' + line.textContent),
      document.querySelector('#note .hint').textContent,
      ...[...document.querySelectorAll('.blanks p')].map(p => p.textContent + ' __________'),
    ].join('\n');
  }

  find('sample').addEventListener('click', () => {
    caption.hidden = false;
    choose([0, 4, 0, 3, 0], true);
    find('note-title').focus();
  });
  find('reset').addEventListener('click', () => {
    caption.hidden = true;
    choose([0, 0, 0, 0, 0], false);
    fields[0].focus();
  });
  find('copy').addEventListener('click', async () => {
    const current = version;
    try {
      await navigator.clipboard.writeText(noteText());
      if (current === version) notice.textContent = notice.dataset.ok;
    } catch {
      if (current === version) notice.textContent = notice.dataset.fail;
    }
  });
  find('print').addEventListener('click', () => window.print());
  for (const control of [...fields, repeat]) control.addEventListener('change', update);
  find('note-title').tabIndex = -1;
  document.querySelector('.choices fieldset').disabled = false;
  document.querySelectorAll('button').forEach(button => { button.disabled = false; });
  window.addEventListener('pageshow', update);
  update();
})();
