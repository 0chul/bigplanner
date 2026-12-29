(() => {
  const form = document.querySelector('.intake-form');
  const select = form.querySelector('#second-language');
  const download = form.querySelector('a[download]');
  const original = download.getAttribute('href');
  const variants = JSON.parse(document.getElementById('intake-languages').textContent);
  const primary = variants[''];
  const labels = [...form.querySelectorAll('.intake-blank dt')];
  const panel = form.querySelector('[data-fs-share]');
  const source = form.querySelector('.intake-source');
  const print = form.querySelector('.intake-print');
  const languages = [...document.querySelectorAll('.site-header .languages a[hreflang]')];
  const swap = form.querySelector('.intake-swap');
  const examples = form.querySelector('.intake-examples');
  const repeat = form.querySelector('.intake-repeat');
  const light = form.querySelector('#repeat-check');
  const cooling = document.querySelector('.intake-example');
  const jump = form.querySelector('.intake-jump');
  const followup = document.querySelector('[data-intake-followup]');
  let file;

  function addTranslation(element, text, language) {
    const secondary = document.createElement('span');
    secondary.className = 'intake-translation';
    secondary.lang = language.lang;
    secondary.dir = language.dir;
    secondary.textContent = text;
    element.appendChild(secondary);
    return secondary;
  }

  function demoLink(language, url, attribute) {
    const link = document.createElement('a');
    link.setAttribute(attribute, '');
    link.href = url;
    link.hreflang = link.lang = language.lang;
    link.dir = language.dir;
    link.textContent = language.repeat.button;
    return link;
  }

  function updateCooling(other) {
    cooling?.querySelectorAll('.intake-translation').forEach(node => node.remove());
    followup?.querySelector('[data-cooling-link]')?.remove();
    if (!cooling || !other?.cooling) return;
    if (jump) addTranslation(jump, other.cooling.label, other);
    addTranslation(cooling.querySelector('h2'), other.cooling.title, other);
    addTranslation(cooling.querySelector('p'), other.cooling.note, other);
    cooling.querySelectorAll('dt').forEach((node, i) => {
      addTranslation(node, other.fields[i], other);
      addTranslation(node.nextElementSibling, other.cooling.values[i], other);
    });
    followup?.appendChild(demoLink(other, other.cooling.url, 'data-cooling-link'));
  }

  // Build the second description from the same fictional fixture as the first.
  // In right-to-left text the block letter and floor number stay independent.
  function describeLight(node, pattern, other, compare) {
    const line = addTranslation(node, '', other);
    const place = node.dataset.place;
    for (const part of pattern.split(/(\{[bfz]\})/)) {
      const i = ['{b}', '{f}', '{z}'].indexOf(part);
      if (i < 0) { line.append(part); continue; }
      const label = document.createElement(i === 2 ? 'span' : 'bdi');
      if (i < 2) label.dir = 'ltr';
      label.textContent = i === 2 ? other.lighting.zones[place[i]] : place[i];
      if (place[i] !== compare[i]) label.dataset.change = '';
      line.append(label);
    }
  }

  function translateRound() {
    const other = select.value && variants[select.value];
    const t = other?.lighting;
    if (!t) return;
    const find = selector => light.querySelector(selector);
    const round = find('[data-round]');
    round.querySelectorAll('.intake-translation').forEach(node => node.remove());
    const [prior, now] = round.querySelectorAll('dd[data-place]');
    if (!prior || !now || round.hidden) return;
    addTranslation(prior.previousElementSibling, t.prior, other);
    addTranslation(now.previousElementSibling, t.now, other);
    describeLight(prior, t.place, other, now.dataset.place);
    const ask = find('[data-clarify]');
    if (!ask.hidden) {
      addTranslation(now, t.vague, other);
      addTranslation(ask, t.ask, other);
    } else {
      describeLight(now, t.report, other, prior.dataset.place);
    }
    if (!find('[data-result]').hidden) {
      for (const el of round.querySelectorAll('[data-translation]')) {
        addTranslation(el, t[el.dataset.translation], other);
      }
    } else if (ask.hidden) {
      addTranslation(find('[data-choice="true"]'), t.same, other);
      addTranslation(find('[data-choice="false"]'), t.other, other);
    }
  }

  function updateLight(other) {
    if (!light) return;
    light.querySelector('[data-light-link]')?.remove();
    const link = light.querySelector('[data-exercise-url]');
    link.href = link.textContent = other ? other.url + '&exercise=light' : primary.url + '#repeat-check';
    link.hidden = true;
    light.querySelector('[data-exercise-status]').textContent = '';
    if (!other?.lighting) return;
    const t = other.lighting;
    for (const [selector, text] of [
      ['summary', t.title], ['.light-help', t.help], ['[data-total] p', t.score],
      ['[data-total] p + p', t.recap], ['[data-again]', t.reset],
    ]) addTranslation(light.querySelector(selector), text, other);
    const secondDemo = demoLink(other, t.url, 'data-light-link');
    secondDemo.dataset.guideDemo = 'repeat';
    light.querySelector('[data-copy-exercise]').before(secondDemo);
    translateRound();
  }
  light?.addEventListener('lightchange', translateRound);

  function updateDownload(other) {
    if (file) URL.revokeObjectURL(file);
    file = null;
    if (!other) {
      download.setAttribute('href', original);
      download.download = '';
      return;
    }
    const lines = [primary.title, other.title, '', primary.intro, other.intro, '', primary.notice, other.notice];
    primary.fields.forEach((field, i) => {
      lines.push('', field, other.fields[i], '_______________________________________________');
    });
    lines.push('', 'BigPlanner Partners', other.url, '');
    file = URL.createObjectURL(new Blob(['\uFEFF', lines.join('\r\n')], { type: 'text/plain;charset=utf-8' }));
    download.download = 'maintenance-request-' + primary.lang.toLowerCase() + '-' + select.value + '.txt';
    download.href = file;
  }

  function updateLanguageLinks(key, other) {
    // Switching to the other reader's language reverses the pair. A third
    // language replaces the primary one. Never forward arbitrary parameters.
    const first = primary.lang.toLowerCase();
    for (const link of languages) {
      const code = link.hreflang.toLowerCase();
      const example = ['#repeat-check', '#repeat-example'].includes(location.hash) ? location.hash : '';
      const practice = light?.open && location.hash.endsWith('&exercise=light') ? '&exercise=light' : '';
      link.hash = other ? 'with=' + (code === key ? first : key) + practice : example;
    }
    if (!swap || !examples) return;
    swap.hidden = examples.hidden = !other;
    if (!other) return;
    const target = languages.find(link => link.hreflang.toLowerCase() === key);
    swap.href = target.href;
    swap.hreflang = other.lang;
    swap.lang = other.lang;
    swap.querySelector('bdi').textContent = other.swap || target.textContent;
    const second = examples.querySelector('.intake-second-example');
    second.href = other.examplePath;
    second.hreflang = other.lang;
    second.lang = other.lang;
    second.dir = other.dir;
    second.textContent = other.example;
  }

  function render(key) {
    const other = key ? variants[key] : null;
    const current = other || primary;
    select.value = key;
    form.querySelectorAll('.intake-translation').forEach(node => node.remove());
    updateCooling(other);
    updateLight(other);
    repeat?.querySelector('[data-repeat-link]')?.remove();
    if (other) {
      addTranslation(form.querySelector('#fields-title'), other.heading, other);
      addTranslation(form.querySelector('.intake-info'), other.intro, other);
      addTranslation(form.querySelector('.intake-notice'), other.notice, other);
      labels.forEach((label, i) => addTranslation(label, other.fields[i], other));
      if (repeat && other.repeat) {
        repeat.querySelectorAll('[data-repeat]').forEach(node => {
          addTranslation(node, other.repeat[node.dataset.repeat], other);
        });
        repeat.querySelector('.links').appendChild(demoLink(other, other.repeat.url, 'data-repeat-link'));
      }
    }
    form.classList.toggle('is-paired', !!other);
    updateLanguageLinks(key, other);
    updateDownload(other);
    const address = source.querySelector('a');
    address.href = current.url;
    address.textContent = current.url;
    source.querySelector('img').src = current.image;
    panel.querySelector('[data-fs-share-url]').value = current.url;
    panel.querySelector('[data-fs-share-status]').textContent = '';
    const mail = panel.querySelector('a[href^="mailto:"]');
    mail.href = 'mailto:?subject=' + encodeURIComponent(primary.title) + '&body=' + encodeURIComponent(current.url);
  }

  function syncFromAddress() {
    const match = /^#with=([a-zA-Z-]+)(&exercise=light)?$/.exec(location.hash);
    const key = match ? match[1].toLowerCase() : '';
    const valid = key && Object.hasOwn(variants, key);
    const practice = valid && match[2] && light;
    if (practice) light.open = true;
    render(valid ? key : '');
    if (valid) (practice || form).scrollIntoView({ block: 'start' });
  }

  // Keep the language pair in the URL while moving to the worked example.
  jump?.addEventListener('click', event => {
    if (!select.value || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const heading = cooling.querySelector('h2');
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
  });

  select.addEventListener('change', () => {
    const url = new URL(location.href);
    const exercise = light?.open ? '&exercise=light' : '';
    url.hash = select.value ? 'with=' + select.value + exercise : (exercise ? 'repeat-check' : '');
    history.replaceState(history.state, '', url);
    render(select.value);
  });
  window.addEventListener('hashchange', syncFromAddress);
  print.addEventListener('click', () => window.print());
  print.hidden = false;
  select.closest('.intake-pair').hidden = false;
  syncFromAddress();
})();
