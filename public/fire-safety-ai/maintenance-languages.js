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
  let file;

  function addTranslation(element, text, language) {
    const secondary = document.createElement('span');
    secondary.className = 'intake-translation';
    secondary.lang = language.lang;
    secondary.dir = language.dir;
    secondary.textContent = text;
    element.appendChild(secondary);
  }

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
      link.hash = other ? 'with=' + (code === key ? first : key) : '';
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
        const link = document.createElement('a');
        link.dataset.repeatLink = '';
        link.href = other.repeat.url;
        link.hreflang = link.lang = other.lang;
        link.dir = other.dir;
        link.textContent = other.repeat.button;
        repeat.querySelector('.links').appendChild(link);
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
    const hash = location.hash;
    const key = hash.startsWith('#with=') ? hash.slice(6).toLowerCase() : '';
    const valid = key && Object.hasOwn(variants, key);
    render(valid ? key : '');
    if (valid) form.scrollIntoView({ block: 'start' });
  }

  select.addEventListener('change', () => {
    render(select.value);
    const url = new URL(location.href);
    url.hash = select.value ? 'with=' + select.value : '';
    history.replaceState(history.state, '', url);
  });
  window.addEventListener('hashchange', syncFromAddress);
  print.addEventListener('click', () => window.print());
  print.hidden = false;
  select.closest('.intake-pair').hidden = false;
  syncFromAddress();
})();
