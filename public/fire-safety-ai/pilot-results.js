(() => {
  const sheet = document.getElementById('pilot-results');
  const lang = document.documentElement.lang;
  const t = window.facilitiesPilotLabels?.[lang];
  if (!sheet || !t) return;

  const parent = sheet.parentElement;
  const headings = parent.querySelectorAll('.measures strong, .metrics h3');
  if (headings.length !== 2) return;

  function add(target, tag, content, css) {
    const element = document.createElement(tag);
    if (css) element.className = css;
    if (content) element.textContent = content;
    target.appendChild(element);
    return element;
  }

  const pct = new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 1 });
  const signed = new Intl.NumberFormat(lang, { signDisplay: 'exceptZero', maximumFractionDigits: 1 });
  const small = new Intl.NumberFormat(lang, { signDisplay: 'exceptZero', maximumSignificantDigits: 2 });
  const fields = [];
  function read(input) {
    const digits = input.value.trim().normalize('NFKC')
      .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660)
      .replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0);
    if (digits === '') return null;
    return /^[0-9]{1,6}$/.test(digits) ? Number(digits) : NaN;
  }

  function action(target, label, handler) {
    const button = add(target, 'button', label);
    button.type = 'button';
    button.addEventListener('click', handler);
    return button;
  }

  const shortcut = document.querySelector('.hero a[href="#compare-costs"]');
  if (shortcut) {
    const link = document.createElement('a');
    link.href = '#pilot-results';
    link.textContent = t.title;
    link.className = shortcut.className;
    shortcut.before(link);
  }
  sheet.setAttribute('role', 'region');
  sheet.setAttribute('aria-labelledby', 'pilot-title');
  sheet.tabIndex = -1;
  const qr = new Image();
  qr.src = 'pilot-results.svg';
  qr.alt = '';
  qr.className = 'pr-qr';
  sheet.append(qr);
  add(sheet, 'div', 'BigPlanner Partners', 'pr-brand');
  add(sheet, 'h3', t.title).id = 'pilot-title';
  add(sheet, 'p', t.intro, 'pr-intro');
  const buttons = add(sheet, 'div', '', 'pr-buttons');
  const example = add(sheet, 'p', t.demo, 'pr-demo');
  example.setAttribute('role', 'status');
  example.hidden = true;

  function period(grid, name, metric, id) {
    const box = add(grid, 'div', '', 'pr-period');
    add(box, 'div', name, 'pr-period-name');
    const pair = add(box, 'div', '', 'pr-pair');
    function count(text) {
      const label = add(pair, 'label');
      add(label, 'span', text);
      const input = add(label, 'input');
      input.type = 'text';
      input.inputMode = 'numeric';
      input.dir = 'ltr';
      input.autocomplete = 'off';
      input.setAttribute('aria-label', [metric, name, text].join(' · '));
      input.setAttribute('aria-describedby', id);
      fields.push(input);
      return input;
    }
    const met = count(t.met);
    const total = count(t.total);
    const result = add(box, 'div', '', 'pr-rate');
    result.id = id;
    const bar = add(add(box, 'div', '', 'pr-track'), 'div');
    bar.setAttribute('aria-hidden', 'true');

    return () => {
      const n = read(met);
      const d = read(total);
      const tooMany = n !== null && d !== null && n > d;
      const invalid = Number.isNaN(n) || Number.isNaN(d) || tooMany;
      met.setAttribute('aria-invalid', String(Number.isNaN(n) || tooMany));
      total.setAttribute('aria-invalid', String(Number.isNaN(d) || tooMany));
      const valid = !invalid && n !== null && d > 0;
      result.classList.toggle('pr-warning', invalid);
      result.classList.toggle('pr-value', valid);
      if (invalid) result.textContent = t.error;
      else if (n === null || d === null) result.textContent = n === d ? '—' : t.incomplete;
      else if (!d) result.textContent = t.empty;
      else result.textContent = pct.format(n / d);
      bar.style.width = (valid ? 100 * n / d : 0) + '%';
      return valid ? { n, d } : null;
    };
  }

  const metrics = Array.from(headings, (heading, i) => {
    const metric = heading.textContent.trim();
    const row = add(sheet, 'div', '', 'pr-metric');
    const title = add(row, 'div', '', 'pr-caption');
    add(title, 'span', '0' + (i + 1));
    add(title, 'h4', metric);
    const description = heading.parentElement.textContent.trim().slice(metric.length).trim();
    add(row, 'p', description, 'pr-definition');
    const grid = add(row, 'div', '', 'pr-grid');
    const before = period(grid, t.before, metric, 'pr-before-' + i);
    const during = period(grid, t.during, metric, 'pr-during-' + i);
    const comparison = add(grid, 'div', '', 'pr-delta');
    add(comparison, 'span', t.change);
    const change = add(comparison, 'bdi');
    change.setAttribute('aria-live', 'polite');
    change.dir = 'ltr';
    return () => {
      const a = before();
      const b = during();
      if (!a || !b) {
        change.textContent = '—';
        return;
      }
      // Subtract the original fractions. Avoid rounding either period first.
      const points = (b.n * a.d - a.n * b.d) * 100 / (a.d * b.d);
      change.textContent = (Math.abs(points) < 0.1 ? small : signed).format(points) + ' ' + t.pp;
    };
  });

  function hasValues() {
    return fields.some(input => input.value !== '');
  }
  function refresh() {
    if (!hasValues()) example.hidden = true;
    metrics.forEach(update => update());
  }
  function populate(values, message) {
    if (hasValues() && !window.confirm(message)) return;
    fields.forEach((input, i) => { input.value = values[i] ?? ''; });
    example.hidden = !values.length;
    refresh();
    fields[0].focus({ preventScroll: true });
  }
  action(buttons, t.sample, () => populate([12, 16, 18, 20, 6, 8, 7, 10], t.confirm));
  action(buttons, t.reset, () => populate([], t.clearConfirm));
  add(sheet, 'p', t.note, 'pr-note');

  // Print only the worksheet on request. Normal guide printing remains separate.
  const footer = add(sheet, 'div', '', 'pr-buttons');
  action(footer, t.print, () => {
    const bad = fields.find(input => input.getAttribute('aria-invalid') === 'true');
    if (bad) {
      bad.focus();
      return;
    }
    const report = sheet.cloneNode(true);
    report.id = 'pilot-printout';
    report.removeAttribute('aria-labelledby');
    report.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    report.querySelectorAll('input').forEach((input, i) => {
      const cell = document.createElement('strong');
      cell.textContent = read(fields[i]) ?? '\u00a0';
      input.replaceWith(cell);
    });
    report.querySelectorAll('.pr-buttons, .pr-intro').forEach(node => node.remove());
    const dates = document.createElement('div');
    dates.className = 'pr-dates';
    for (const label of [t.before, t.during]) {
      const block = add(dates, 'div');
      add(block, 'strong', label);
      add(block, 'div', '____ / ____ / ____   —   ____ / ____ / ____').dir = 'ltr';
    }
    report.querySelector('h3').after(dates);
    report.querySelectorAll('.pr-rate, .pr-delta bdi').forEach(node => {
      if (node.textContent === '—' && !hasValues()) node.textContent = '______ ' + (node.matches('bdi') ? t.pp : '%');
    });
    const review = sheet.nextElementSibling;
    if (review?.matches('p')) add(report, 'p', review.textContent, 'pr-review');
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      const source = add(report, 'a', '', 'pr-source');
      source.href = canonical.href + '#pilot-results';
      source.append(report.querySelector('.pr-qr'));
      const caption = add(source, 'div');
      add(caption, 'strong', document.querySelector('h1').textContent);
      add(caption, 'div', source.href).dir = 'ltr';
    }
    document.getElementById('pilot-printout')?.remove();
    document.body.append(report);
    window.print();
  });
  window.addEventListener('afterprint', () => document.getElementById('pilot-printout')?.remove());

  // The guide may already carry an inbound campaign. Keep its original source.
  const demo = document.querySelector('a.button[href*="#demo-request"], a.button[href*="/request/"]');
  if (demo) {
    const anchor = add(footer, 'a', demo.textContent);
    const destination = new URL(demo.href);
    if (destination.searchParams.get('utm_source') === 'adoption_guide') {
      destination.searchParams.set('utm_content', 'pilot_results_' + lang.toLowerCase());
    }
    destination.searchParams.set('topic', 'cooling');
    anchor.href = destination.href;
  }
  sheet.addEventListener('input', refresh);
  refresh();
  // Replace the static definitions on screen with the same text next to each input.
  parent.querySelector('.measures, .metrics').after(sheet);
  sheet.hidden = false;
  if (location.hash === '#pilot-results') sheet.scrollIntoView();
})();
