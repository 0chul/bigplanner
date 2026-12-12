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
  reset.addEventListener('click', () => {
    form.reset();
    render();
  });
  fields.disabled = false;
  render();
})();
