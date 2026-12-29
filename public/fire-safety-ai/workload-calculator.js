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
  const teamHours = form.elements.namedItem('teamHours');
  const balanceLabels = comparison?.querySelector('.scenario-balance')?.dataset;
  const meeting = comparison?.querySelector('[data-meeting-copy]');
  const fullTime = new Intl.NumberFormat(numberLocales, { maximumFractionDigits: 3 });
  const smallNumber = new Intl.NumberFormat(numberLocales, { maximumSignificantDigits: 2 });
  const inputNumber = new Intl.NumberFormat(numberLocales, { useGrouping: false });
  const site = document.querySelector('[data-site-live]');
  const siteInputs = site ? [...site.querySelectorAll('input')] : [];
  const siteCopy = site?.querySelector('[data-site-copy]');
  const siteHours = new Intl.NumberFormat(numberLocales, { maximumFractionDigits: 2 });
  const manual = new Set();
  let revision = 0;

  function showScenario(prefix, total, minutes, review, staffHours, available) {
    // Work with unrounded inputs, especially when comparing small shares of a full-time schedule.
    const tenthsOfMinutes = total * Math.round(minutes * 10);
    const duration = tenthsOfMinutes / 600;
    const row = { total, hours: duration, review: total * review / 100, fte: duration / staffHours };
    for (const [key, value] of Object.entries(row)) {
      const precision = key === 'fte' ? 0.001 : 0.1;
      const fmt = value > 0 && value < precision ? smallNumber : key === 'fte' ? fullTime : formatter;
      comparison.querySelector('[data-scenario="' + prefix + '-' + key + '"]').textContent =
        Number.isFinite(value) ? fmt.format(value) : '—';
    }
    if (!balanceLabels) return;
    // Compare integer tenths of a minute so an exact match cannot look like a shortfall.
    const cell = comparison.querySelector('[data-balance="' + prefix + '"]');
    showBalance(cell, Math.round(available * 10) * 60 - tenthsOfMinutes, formatter);
  }

  function showBalance(cell, difference, format) {
    if (!Number.isFinite(difference)) {
      cell.dataset.state = 'invalid';
      cell.textContent = '—';
    } else if (difference === 0) {
      cell.dataset.state = 'even';
      cell.textContent = balanceLabels.even;
    } else {
      const size = Math.abs(difference) / 600;
      const number = document.createElement('bdi');
      number.textContent = (size < 0.1 ? smallNumber : format).format(size);
      cell.dataset.state = difference > 0 ? 'remaining' : 'short';
      const suffix = balanceLabels[cell.dataset.state];
      const unit = document.documentElement.lang === 'en' && number.textContent === '1'
        ? suffix.replace('hours ', 'hour ') : suffix;
      cell.replaceChildren(number, ' ' + unit);
    }
  }

  function renderSite(usual, peak, minutes, eligible, staffHours) {
    const [inspections, perInspection, repairs, perRepair, budget] = siteInputs.map(readInput);
    // All sums and comparisons use integer tenths of a minute. The allowance in
    // the enquiry-only comparison is independent and is never added to this budget.
    const jobs = (inspections * Math.round(perInspection * 10) + repairs * Math.round(perRepair * 10)) * 60;
    const capacity = Math.round(budget * 10) * 60;
    const perEnquiry = Math.round(minutes * 10);
    const cell = key => site.querySelector('[data-site="' + key + '"]');
    const valid = [usual, peak, jobs, capacity, perEnquiry, staffHours].every(Number.isFinite);
    site.querySelector('#site-invalid').hidden = valid;
    siteCopy.disabled = !valid;
    for (const [prefix, count] of [['typical', usual], ['peak', peak]]) {
      const enquiry = count * perEnquiry;
      const total = jobs + enquiry;
      const values = { enquiry: enquiry / 600, jobs: jobs / 600, total: total / 600,
        fte: total / (Math.round(staffHours * 10) * 60) };
      for (const [key, n] of Object.entries(values)) {
        const format = n > 0 && n < 0.01 ? smallNumber : key === 'fte' ? fullTime : siteHours;
        cell(prefix + '-' + key).textContent = valid ? format.format(n) : '—';
      }
      showBalance(cell(prefix + '-balance'), valid ? capacity - total : NaN, siteHours);
    }
    const insight = site.querySelector('[data-gap]');
    insight.hidden = !valid;
    if (!valid) {
      insight.textContent = '';
      return;
    }
    const gap = jobs + peak * perEnquiry - capacity;
    const reviewCount100 = peak * eligible;
    if (gap <= 0) insight.textContent = insight.dataset.covered;
    else if (gap * 100 > reviewCount100 * perEnquiry) insight.textContent = insight.dataset.exceeds;
    else {
      // A threshold for a pilot, never a claim of actual savings.
      const seconds = gap * 600 / reviewCount100;
      const value = (seconds < 0.1 ? smallNumber : formatter).format(seconds);
      const message = insight.dataset.gap.replace('{seconds}', value);
      insight.textContent = value === '1' ? message.replace('1 seconds', '1 second') : message;
    }
  }

  function renderComparison([requests, minutes, days, eligible], staffHours, valid) {
    revision++;
    for (const button of [meeting, siteCopy].filter(Boolean)) {
      button.parentElement.querySelector('[role="status"]').textContent = '';
      const backup = button.parentElement.querySelector('textarea');
      backup.hidden = true;
      backup.value = '';
    }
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
    const available = teamHours ? readInput(teamHours) : 0;
    const teamValid = Number.isFinite(available);
    comparison.querySelector('#scenario-invalid').hidden = peakValid && teamValid;
    const usual = valid ? requests * days : NaN;
    const peak = usual + (onBusyDay - requests) * peakDays;
    showScenario('typical', usual, minutes, eligible, staffHours, available);
    showScenario('peak', peak, minutes, eligible, staffHours, available);
    if (site) renderSite(usual, peak, minutes, eligible, staffHours);
    meeting.disabled = !valid || !peakValid || !teamValid || !Number.isFinite(staffHours);
  }

  function meetingSummary(panel) {
    const title = document.querySelector('#calculator-title').textContent;
    const includeSite = panel === site;
    const budgetFields = includeSite ? siteInputs : [teamHours];
    const assumptions = [...inputs, hours, busyDays, busyCount, ...budgetFields].filter(Boolean).map(input =>
      input.labels[0].querySelector('span').textContent + ' · ' + input.value.trim());
    const columns = Array.from(panel.querySelectorAll('thead tr > :not(:first-child)'), (head, i) => {
      const entries = Array.from(panel.querySelectorAll('tbody tr'), row =>
        row.cells[0].textContent + ' · ' + row.cells[i + 1].textContent);
      return [head.textContent, ...entries].join('\n');
    });
    const canonical = document.querySelector('link[rel="canonical"]').href;
    if (includeSite) {
      const demo = document.querySelector('.staffing-demo');
      return [title, assumptions.join('\n'), ...columns, site.querySelector('[data-gap]').textContent,
        document.querySelector('.staffing-note').textContent, 'BigPlanner Partners · ' + canonical + '#maintenance-staffing',
        demo.textContent + ' · ' + new URL(demo.pathname + demo.hash, canonical).href].join('\n\n');
    }
    const contacts = Array.from(comparison.querySelectorAll('a[href$="#proposal-request"], a[href$="#cost-inquiry"]'),
      link => link.textContent + ' · ' + new URL(link.pathname + link.hash, canonical).href);
    const notes = Array.from(comparison.querySelectorAll('.scenario-note'), el => el.textContent);
    return [title, assumptions.join('\n'), ...columns, ...notes,
      comparison.querySelector('.scenario-next p').textContent, 'BigPlanner Partners · ' + canonical + '#busy-days',
      ...contacts].join('\n\n');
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
    if (teamHours) {
      teamHours.disabled = false;
      teamHours.addEventListener('input', render);
    }
    for (const input of [busyDays, busyCount]) {
      input.disabled = false;
      input.addEventListener('input', () => {
        manual.add(input);
        render();
      });
    }
    bindCopy(meeting, comparison);
    if (site) bindCopy(siteCopy, site);
  }
  function bindCopy(button, panel) {
    button.hidden = false;
    button.addEventListener('click', async () => {
      if (button.disabled) return;
      const text = meetingSummary(panel);
      const version = revision;
      const backup = button.parentElement.querySelector('textarea');
      const status = button.parentElement.querySelector('[role="status"]');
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
  if (site) {
    for (const input of siteInputs) input.addEventListener('input', render);
    document.querySelector('[data-site-static]').hidden = true;
    site.hidden = false;
  }
})();
