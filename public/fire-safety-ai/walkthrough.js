(() => {
  const tour = document.querySelector('#product-demo.tour');
  if (!tour) return;
  const list = tour.querySelector('[role="tablist"]');
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  const request = tour.querySelector('[data-tour-request]');
  const share = tour.querySelector('[data-tour-share]');
  const rtl = document.documentElement.dir === 'rtl';

  function select(index) {
    const active = tabs[index];
    for (const [i, tab] of tabs.entries()) {
      tab.tabIndex = index === i ? 0 : -1;
      tab.setAttribute('aria-selected', String(index === i));
      panels[i].hidden = index !== i;
    }
    const url = new URL(request.href);
    if (url.searchParams.get('utm_source') === 'product_demo') {
      url.searchParams.set('utm_content', document.documentElement.lang.toLowerCase() + '_' + active.dataset.example);
      request.href = url.href;
    } else if ((url.searchParams.get('utm_source') === 'opendirs' || request.hasAttribute('data-campaign-topic')) &&
               ['cooling', 'parking', 'schedule'].includes(active.dataset.example)) {
      // The original campaign owns utm_content. Only the selected example changes.
      url.searchParams.set('topic', active.dataset.example);
      request.href = url.href;
    }
    // Only share the publisher's canonical URL and a known example. Never
    // forward the visitor's query string, fragment or assignment state.
    if (share && ['cooling', 'parking', 'schedule'].includes(active.dataset.example)) {
      const link = share.dataset.tourShare + '#sample-' + active.dataset.example;
      const field = share.querySelector('[data-fs-share-url]');
      field.value = link;
      share.querySelector('[data-fs-share-status]').textContent = '';
      const subject = tour.querySelector('h2').textContent + ' · ' + active.textContent.trim();
      share.querySelector('a[href^="mailto:"]').href = 'mailto:?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(link);
      share.hidden = false;
    }
  }

  function selectFromUrl() {
    const match = tabs.findIndex(tab => location.hash === '#sample-' + tab.dataset.example);
    if (match >= 0) select(match);
  }

  for (const [i, tab] of tabs.entries()) {
    const panel = panels[i];
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    panel.querySelector('.tour-fallback').hidden = true;
    tab.addEventListener('click', () => {
      select(i);
      history.replaceState(history.state, '', '#sample-' + tab.dataset.example);
    });
    tab.addEventListener('keydown', event => {
      const keys = { ArrowRight: i + (rtl ? -1 : 1), ArrowLeft: i + (rtl ? 1 : -1), Home: 0, End: tabs.length - 1 };
      if (!Object.hasOwn(keys, event.key)) return;
      event.preventDefault();
      const target = tabs[(keys[event.key] + tabs.length) % tabs.length];
      target.focus();
      target.click();
    });
    const assign = panel.querySelector('.tour-assign');
    if (!assign) continue;
    assign.hidden = false;
    assign.addEventListener('click', () => {
      if (assign.getAttribute('aria-disabled') === 'true') return;
      const status = panel.querySelector('[role="status"]');
      const state = status.querySelector('.tour-state');
      state.textContent = assign.dataset.assigned;
      state.hidden = true;
      status.querySelector('p').hidden = true;
      status.querySelector('p:last-child').hidden = false;
      assign.textContent = assign.dataset.assigned;
      assign.setAttribute('aria-disabled', 'true');
    });
  }
  select(0);
  selectFromUrl();
  list.hidden = false;
  window.addEventListener('hashchange', selectFromUrl);
})();
