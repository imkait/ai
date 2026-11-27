document.addEventListener('DOMContentLoaded', () => {
  const tabs = [...document.querySelectorAll('.dataset-tabs [role="tab"]')];
  const query = document.getElementById('dataset-query');
  const panels = Object.fromEntries([...document.querySelectorAll('.dataset-panel')].map((panel) => [panel.id.replace('panel-', ''), panel]));
  let selected = 'coco';

  function filter() {
    const term = query.value.trim().toLocaleLowerCase();
    for (const [name, panel] of Object.entries(panels)) {
      let visible = 0;
      const rows = panel.querySelectorAll('tbody tr');
      rows.forEach((row) => {
        row.hidden = !row.dataset.search.includes(term);
        if (!row.hidden) visible += 1;
      });
      panel.querySelector('.dataset-panel-head p').textContent = `顯示 ${visible} / ${rows.length} 類`;
      panel.querySelector('.dataset-empty').hidden = visible !== 0;
    }
  }

  function select(name, focus = false) {
    selected = name;
    tabs.forEach((tab) => {
      const active = tab.dataset.dataset === name;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
    });
    for (const [key, panel] of Object.entries(panels)) panel.hidden = key !== name;
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab.dataset.dataset));
    tab.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      select(tabs[next].dataset.dataset, true);
    });
  });
  query.addEventListener('input', filter);
  select(selected);
});
