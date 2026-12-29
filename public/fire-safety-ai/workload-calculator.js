(() => {
  const form = document.querySelector('[data-workload-form]');
  if (!form) return;

  const fields = form.querySelector('[data-workload-fields]');
  const inputs = ['requests', 'minutes', 'days', 'eligible'].map(name => form.elements.namedItem(name));
  const outputs = ['baseline', 'review', 'requests'].map(name => document.querySelector(`[data-workload-result="${name}"]`));
  const progress = document.querySelector('[data-workload-share]');
  const invalid = document.querySelector('[data-workload-invalid]');
  const reset = document.querySelector('[data-workload-reset]');
  if (!fields || !progress || !invalid || !reset || [...inputs, ...outputs].some(element => !element)) return;

  const locale = form.dataset.numberLocale;
  // Some Chromium builds omit Icelandic. German uses the same numeric separators.
  const numberLocales = locale === 'is-IS' ? [locale, 'de-DE'] : locale;
  const formatter = new Intl.NumberFormat(numberLocales, { maximumFractionDigits: 1 });
  // The compact embed keeps its original four fields. The full page also
  // compares the entire workload with one person's available monthly hours.
  const hours = form.elements.namedItem('staffHours');
  const capacity = document.querySelector('[data-capacity-percent]');
  const capacityInvalid = document.querySelector('#capacity-invalid');
  const percent = new Intl.NumberFormat(numberLocales, { style: 'percent', maximumFractionDigits: 1 });
  const smallPercent = new Intl.NumberFormat(numberLocales, { style: 'percent', maximumSignificantDigits: 2 });
  const comparison = document.querySelector('#busy-days');
  const busyDays = form.elements.namedItem('busyDays');
  const busyCount = form.elements.namedItem('busyCount');
  const meeting = comparison?.querySelector('[data-meeting-copy]');
  const fullTime = new Intl.NumberFormat(numberLocales, { maximumFractionDigits: 3 });
  const smallNumber = new Intl.NumberFormat(numberLocales, { maximumSignificantDigits: 2 });
  const inputNumber = new Intl.NumberFormat(numberLocales, { useGrouping: false });
  const manual = new Set();
  let revision = 0;

  function showScenario(prefix, total, minutes, review, staffHours) {
    // Work with unrounded inputs, especially when comparing small shares of a full-time schedule.
    const duration = total * Math.round(minutes * 10) / 600;
    const row = { total, hours: duration, review: total * review / 100, fte: duration / staffHours };
    for (const [key, value] of Object.entries(row)) {
      const precision = key === 'fte' ? 0.001 : 0.1;
      const fmt = value > 0 && value < precision ? smallNumber : key === 'fte' ? fullTime : formatter;
      comparison.querySelector('[data-scenario="' + prefix + '-' + key + '"]').textContent =
        Number.isFinite(value) ? fmt.format(value) : '—';
    }
  }

  function renderComparison([requests, minutes, days, eligible], staffHours, valid) {
    revision++;
    comparison.querySelector('.scenario-copy [role="status"]').textContent = '';
    const backup = comparison.querySelector('textarea');
    backup.hidden = true;
    backup.value = '';
    // Keep initial examples usable for small sites. Never overwrite a manually edited assumption.
    if (Number.isFinite(days)) {
      busyDays.dataset.workloadMax = String(days);
      if (!manual.has(busyDays)) busyDays.value = inputNumber.format(Math.min(5, days));
    }
    if (Number.isFinite(requests)) {
      busyCount.dataset.workloadMin = String(requests);
      if (!manual.has(busyCount)) busyCount.value = inputNumber.format(Math.min(100000, requests * 2));
    }
    for (const input of [busyDays, busyCount]) {
      const { workloadMin, workloadMax } = input.dataset;
      comparison.querySelector('#' + input.name + '-range bdi').textContent =
        formatter.format(Number(workloadMin)) + '–' + formatter.format(Number(workloadMax));
    }
    const peakDays = readInput(busyDays);
    const onBusyDay = readInput(busyCount);
    const peakValid = Number.isFinite(peakDays) && Number.isFinite(onBusyDay);
    comparison.querySelector('#scenario-invalid').hidden = peakValid;
    const usual = valid ? requests * days : NaN;
    const peak = usual + (onBusyDay - requests) * peakDays;
    showScenario('typical', usual, minutes, eligible, staffHours);
    showScenario('peak', peak, minutes, eligible, staffHours);
    meeting.disabled = !valid || !peakValid || !Number.isFinite(staffHours);
  }

  function meetingSummary() {
    const title = document.querySelector('#calculator-title').textContent;
    const assumptions = [...inputs, hours, busyDays, busyCount].map(input =>
      input.labels[0].querySelector('span').textContent + ' · ' + input.value.trim());
    const columns = Array.from(comparison.querySelectorAll('thead th'), (head, i) => {
      const entries = Array.from(comparison.querySelectorAll('tbody tr'), row =>
        row.cells[0].textContent + ' · ' + row.cells[i + 1].textContent);
      return [head.textContent, ...entries].join('\n');
    });
    const pdf = comparison.querySelector('a[href$="#proposal-request"]');
    const canonical = document.querySelector('link[rel="canonical"]').href;
    const address = new URL(pdf.pathname + pdf.hash, canonical);
    return [title, assumptions.join('\n'), ...columns, comparison.querySelector('.scenario-note').textContent,
      comparison.querySelector('.scenario-next p').textContent, 'BigPlanner Partners · ' + canonical + '#busy-days',
      pdf.textContent + ' · ' + address.href].join('\n\n');
  }

  function readInput(input) {
    const text = input.value.trim().normalize('NFKC')
      .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
      .replace(/[,٫]/g, '.');
    const pattern = input.inputMode === 'decimal' ? /^-?(?:\d+(?:\.\d)?|\.\d)$/ : /^-?\d+$/;
    const value = pattern.test(text) ? Number(text) : NaN;
    const valid = value >= Number(input.dataset.workloadMin || 0) && value <= Number(input.dataset.workloadMax);
    if (valid) input.removeAttribute('aria-invalid');
    else input.setAttribute('aria-invalid', 'true');
    return valid ? value || 0 : NaN;
  }

  function render() {
    const values = inputs.map(readInput);
    const valid = values.every(Number.isFinite);
    invalid.hidden = valid;
    const totalTenthsOfMinutes = values[0] * Math.round(values[1] * 10) * values[2];
    if (hours && capacity && capacityInvalid) {
      const staffHours = readInput(hours);
      capacityInvalid.hidden = Number.isFinite(staffHours);
      const fraction = totalTenthsOfMinutes / (Math.round(staffHours * 10) * 60);
      const format = fraction > 0 && fraction < 0.001 ? smallPercent : percent;
      capacity.textContent = valid && Number.isFinite(fraction) ? format.format(fraction) : '—';
      if (comparison) renderComparison(values, staffHours, valid);
    }
    if (!valid) {
      outputs.forEach(output => { output.textContent = '—'; });
      progress.value = 0;
      return;
    }

    const [requests, , days, eligible] = values;
    const results = [totalTenthsOfMinutes / 600, totalTenthsOfMinutes * eligible / 60_000, requests * days * eligible / 100];
    outputs.forEach((output, index) => { output.textContent = formatter.format(results[index]); });
    progress.value = eligible;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    render();
  });
  form.addEventListener('input', render);
  if (hours) {
    hours.disabled = false;
    hours.addEventListener('input', render);
  }
  if (comparison) {
    for (const input of [busyDays, busyCount]) {
      input.disabled = false;
      input.addEventListener('input', () => {
        manual.add(input);
        render();
      });
    }
    meeting.hidden = false;
    meeting.addEventListener('click', async () => {
      if (meeting.disabled) return;
      const text = meetingSummary();
      const version = revision;
      const backup = comparison.querySelector('textarea');
      const status = comparison.querySelector('.scenario-copy [role="status"]');
      try {
        await navigator.clipboard.writeText(text);
        if (version === revision) {
          backup.hidden = true;
          status.textContent = meeting.dataset.done;
        }
      } catch {
        if (version !== revision) return;
        backup.value = text;
        backup.hidden = false;
        status.textContent = '';
        backup.focus();
        backup.select();
      }
    });
  }
  reset.addEventListener('click', () => {
    manual.clear();
    form.reset();
    render();
  });
  fields.disabled = false;
  render();
})();
