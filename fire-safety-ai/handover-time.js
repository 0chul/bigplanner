// Times are whole seconds. Count only comparable cases, never all site traffic.
export function compareHandover(times, cases) {
  if (times.length !== 4 || !times.every(n => Number.isSafeInteger(n) && n >= 0) ||
      !Number.isSafeInteger(cases) || cases < 1) return null;
  const current = times[0] + times[1];
  const assisted = times[2] + times[3];
  const per = assisted - current;
  const month = per * cases;
  if (![current, assisted, month].every(Number.isSafeInteger)) return null;
  return { current, assisted, per, month };
}

function mount(root) {
  const t = JSON.parse(root.dataset.labels);
  const locale = document.documentElement.lang;
  const time = unit => new Intl.NumberFormat(locale, {style: 'unit', unit, maximumFractionDigits: 2});
  const seconds = time('second');
  const minutes = time('minute');
  const row = (a, b) => `<fieldset>
    <legend></legend>
    <div class="ht-row">
      <label><span></span><input type="number" required min="0" step="1" inputmode="numeric" value="${a}"></label>
      <label><span></span><input type="number" required min="0" step="1" inputmode="numeric" value="${b}"></label>
      <bdi></bdi>
    </div>
    <div class="ht-line" aria-hidden="true"><i></i><i></i></div>
  </fieldset>`;
  root.innerHTML = `${row(80, 40)}${row(50, 60)}
    <div class="ht-controls">
      <label><span></span><input type="number" required min="1" step="1" inputmode="numeric" value="324"></label>
      <button type="button"></button>
    </div>
    <div role="status" aria-atomic="true"></div>`;
  const fields = [...root.querySelectorAll('input')];
  const rows = [...root.querySelectorAll('fieldset')];
  const output = root.querySelector('[role=status]');
  const reset = root.querySelector('button');
  reset.textContent = t.reset;
  rows.forEach((block, i) => {
    block.querySelector('legend').textContent = i ? t.assisted : t.current;
  });
  root.querySelectorAll('span').forEach((label, i) => {
    label.textContent = [t.intake, t.check, t.intake, t.check, t.cases][i];
  });

  function render() {
    const values = fields.map(field => field.valueAsNumber);
    const result = compareHandover(values.slice(0, 4), values[4]);
    fields.forEach(field => field.setAttribute('aria-invalid', String(!field.validity.valid)));
    rows.forEach((block, i) => {
      const total = result && (i ? result.assisted : result.current);
      block.querySelector('bdi').textContent = result ? seconds.format(total) : '—';
      block.querySelectorAll('i').forEach((bar, j) => {
        const share = result ? values[2 * i + j] / Math.max(1, result.current, result.assisted) : 0;
        bar.style.width = (100 * share) + '%';
      });
    });
    if (!result) {
      output.textContent = t.error;
      return;
    }
    const {per, month} = result;
    const summary = document.createElement('strong');
    summary.textContent = per < 0 ? t.less : per > 0 ? t.more : t.equal;
    output.replaceChildren(summary);
    for (const [caption, amount] of [[t.per, per], [t.month, month]]) {
      const part = document.createElement('span');
      const value = document.createElement('bdi');
      value.textContent = caption === t.month && Math.abs(amount) >= 60 ?
        minutes.format(Math.abs(amount) / 60) : seconds.format(Math.abs(amount));
      part.append(caption + ' ', value);
      output.append(part);
    }
  }
  root.addEventListener('input', render);
  reset.addEventListener('click', () => {
    fields.forEach(field => { field.value = field.defaultValue; });
    render();
  });
  render();
  root.hidden = false;
}

if (typeof document !== 'undefined') {
  const drill = document.querySelector('[data-handover-time]');
  if (drill) mount(drill);
}
