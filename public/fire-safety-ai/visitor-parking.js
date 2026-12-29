(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const {words, notes} = JSON.parse(el('notice-text').textContent);
  const locale = document.documentElement.lang;
  const primary = words[locale];
  const second = el('second');
  const feedback = el('result');
  let revision = 0;
  function update() {
    revision++;
    feedback.textContent = el('memo-result').textContent = '';
    const i = Number(el('scenario').value);
    const rule = Number(el('rule').value);
    // The registration route is irrelevant when a barrier or an existing booking needs a check.
    el('rule-block').hidden = i !== 0;
    el('rule').disabled = i !== 0;
    const reply = item => i === 0 ? item.guidance[rule] + ' ' + item.reply[0] : item.reply[i];
    el('reply').textContent = reply(primary);
    el('memo').textContent = notes[i];
    const lang = el('pair').value;
    second.hidden = !lang;
    second.lang = lang || locale;
    second.querySelector('h3').textContent = lang ? words[lang].notice : '';
    second.querySelector('p').textContent = lang ? reply(words[lang]) : '';
  }
  async function copy(target, text) {
    const at = revision;
    try {
      await navigator.clipboard.writeText(text);
      if (at === revision) target.textContent = feedback.dataset.ok;
    } catch {
      if (at === revision) target.textContent = feedback.dataset.error;
    }
  }
  document.querySelector('fieldset').addEventListener('change', update);
  el('copy').onclick = () => copy(feedback, document.querySelector('.sign').innerText.trim());
  el('copy-staff').onclick = () => copy(el('memo-result'), el('scenario').selectedOptions[0].text + '\n' + el('memo').textContent);
  el('print').onclick = () => window.print();
  document.querySelectorAll('button, fieldset').forEach(node => node.disabled = false);
  window.addEventListener('pageshow', update);
  update();
})();
