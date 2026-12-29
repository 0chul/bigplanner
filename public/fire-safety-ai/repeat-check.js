// The exercise uses only the fictional cases embedded in this page.
(() => {
  const check = document.getElementById('repeat-check');
  if (!check) return;
  const find = selector => check.querySelector(selector);
  const reports = [...check.querySelectorAll('template[data-match]')];
  const log = find('dl');
  const choices = find('.light-choices');
  const clarify = find('[data-clarify]');
  const result = find('[data-result]');
  const total = find('[data-total]');
  const step = find('[data-step]');
  const round = find('[data-round]');
  const progress = find('progress');
  let index = 0;
  let correct = 0;
  // The paired-language view follows this round. No answers leave the page.
  const updatePair = () => check.dispatchEvent(new Event('lightchange'));

  function showCase() {
    log.classList.remove('answered');
    log.replaceChildren(reports[index].content.cloneNode(true));
    find('[data-number]').textContent = (index + 1) + ' / ' + reports.length;
    progress.value = index + 1;
    result.hidden = total.hidden = true;
    round.hidden = false;
    const missing = log.querySelector('[data-missing]');
    choices.hidden = !!(missing && clarify);
    if (clarify) {
      clarify.hidden = !missing;
      if (missing) missing.textContent = clarify.dataset.vague;
    }
    updatePair();
  }

  // A vague report is not enough to judge a repeat. Reveal only the fictional
  // caller's reply before asking for a decision. The question is never scored.
  clarify?.addEventListener('click', () => {
    if (round.hidden || clarify.hidden) return;
    log.replaceChildren(reports[index].content.cloneNode(true));
    clarify.hidden = true;
    choices.hidden = false;
    updatePair();
    log.focus();
  });

  for (const button of check.querySelectorAll('[data-choice]')) {
    button.addEventListener('click', () => {
      if (choices.hidden || round.hidden) return;
      const expected = reports[index].dataset.match;
      const ok = button.dataset.choice === expected;
      if (ok) correct++;
      const verdict = find('[data-eval]');
      const note = find('[data-why]');
      verdict.textContent = ok ? verdict.dataset.right : verdict.dataset.wrong;
      verdict.dataset.translation = ok ? 'yes' : 'no';
      note.textContent = expected === 'true' ? note.dataset.same : note.dataset.other;
      note.dataset.translation = expected === 'true' ? 'whySame' : 'whyOther';
      step.textContent = index + 1 === reports.length ? step.dataset.finish : step.dataset.next;
      step.dataset.translation = index + 1 === reports.length ? 'finish' : 'next';
      log.classList.add('answered');
      choices.hidden = true;
      result.hidden = false;
      updatePair();
      result.querySelector('p').focus();
    });
  }

  step.addEventListener('click', () => {
    if (result.hidden || round.hidden) return;
    if (++index < reports.length) {
      showCase();
      log.focus();
    } else {
      find('[data-points]').textContent = correct + ' / ' + reports.length;
      round.hidden = true;
      total.hidden = false;
      updatePair();
      total.querySelector('p').focus();
    }
  });

  find('[data-again]').addEventListener('click', () => {
    index = correct = 0;
    showCase();
    log.focus();
  });

  // Share only the exercise and language pair. Omit answers, scores and referrals.
  const copy = find('[data-copy-exercise]');
  if (copy) {
    const link = find('[data-exercise-url]');
    const status = find('[data-exercise-status]');
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(link.textContent);
        status.textContent = status.dataset.ok;
        link.hidden = true;
      } catch {
        link.hidden = false;
        link.focus();
      }
    });
  }

  function openLinkedExample() {
    if (!['#repeat-check', '#repeat-example'].includes(location.hash)) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      target.open = true;
      target.scrollIntoView({ block: 'start' });
    }
  }

  showCase();
  find('[data-play]').hidden = false;
  window.addEventListener('hashchange', openLinkedExample);
  openLinkedExample();
})();
