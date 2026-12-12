(() => {
  const panel = document.querySelector('.quote-comparison');
  if (!panel) return;

  const copy = panel.dataset;
  const formatter = new Intl.NumberFormat(document.documentElement.lang, { maximumFractionDigits: 3 });
  const decimal = formatter.formatToParts(1.1).find(part => part.type === 'decimal').value;
  const separator = document.documentElement.lang === 'ar' ? '[.٫]' : decimal === ',' ? ',' : '[.]';
  const amountPattern = new RegExp('^([0-9]{1,11})(?:' + separator + '([0-9]{1,3}))?$');

  // Integer thousandths keep the sum and spread exact, even for three-decimal currencies.
  function amount(field) {
    const value = field.value.trim().normalize('NFKC')
      .replace(/[٠-٩]/g, digit => digit.charCodeAt(0) - 0x660)
      .replace(/[۰-۹]/g, digit => digit.charCodeAt(0) - 0x6f0);
    const match = amountPattern.exec(value);
    const invalid = value !== '' && !match;
    field.setAttribute('aria-invalid', String(invalid));
    field.setCustomValidity(invalid ? copy.invalid : '');
    if (!value) return null;
    return match ? Number(match[1]) * 1000 + Number((match[2] || '').padEnd(3, '0')) : NaN;
  }

  function append(parent, tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    parent.append(node);
    return node;
  }

  function createField(row, label, id) {
    const caption = append(row, 'label', label);
    const field = append(caption, 'input');
    field.id = id;
    field.dir = 'ltr';
    field.inputMode = 'decimal';
    field.spellcheck = false;
    field.autocomplete = 'off';
    field.setAttribute('aria-describedby', 'quote-format');
    return field;
  }

  append(panel, 'p', copy.format, 'quote-hint').id = 'quote-format';
  const grid = append(panel, 'div', '', 'quote-grid');
  const options = [1, 2, 3].map(index => {
    const row = append(grid, 'fieldset');
    append(row, 'legend', copy.option + ' ' + formatter.format(index));
    const setup = createField(row, copy.oneTime, 'quote-setup-' + index);
    const monthly = createField(row, copy.monthly, 'quote-monthly-' + index);
    const result = append(row, 'div', '', 'quote-result');
    const caption = append(result, 'span', copy.total);
    const total = append(result, 'output');
    caption.id = 'quote-caption-' + index;
    total.setAttribute('aria-labelledby', caption.id);
    total.setAttribute('for', setup.id + ' ' + monthly.id);
    return { setup, monthly, total };
  });
  const summary = append(panel, 'div', '', 'quote-gap');
  summary.setAttribute('role', 'status');
  summary.setAttribute('aria-atomic', 'true');
  append(summary, 'span', copy.gap);
  const difference = append(summary, 'bdi');
  const actions = append(panel, 'div', '', 'quote-actions');
  append(actions, 'span', copy.notice);
  const clear = append(actions, 'button', copy.reset);
  clear.type = 'button';

  function update() {
    const totals = [];
    let incomplete = false;
    for (const { setup, monthly, total } of options) {
      const once = amount(setup);
      const recurring = amount(monthly);
      const invalid = Number.isNaN(once) || Number.isNaN(recurring);
      const ready = !invalid && once !== null && recurring !== null;
      total.classList.toggle('complete', ready);
      if (ready) {
        const value = once + 12 * recurring;
        totals.push(value);
        total.value = formatter.format(value / 1000);
      } else {
        if (once !== null || recurring !== null) incomplete = true;
        total.value = invalid ? copy.invalid : copy.missing;
      }
    }
    summary.hidden = incomplete || totals.length < 2;
    difference.textContent = summary.hidden ? '' : formatter.format((Math.max(...totals) - Math.min(...totals)) / 1000);
  }

  panel.addEventListener('input', update);
  clear.addEventListener('click', () => {
    for (const { setup, monthly } of options) {
      setup.value = '';
      monthly.value = '';
    }
    update();
    options[0].setup.focus();
  });
  window.addEventListener('pageshow', update);
  update();
  panel.hidden = false;
})();
