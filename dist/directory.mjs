export function mountDirectory(routes, categories) {
  const search = document.getElementById('tool-search');
  const filters = document.getElementById('category-filters');
  const groups = document.getElementById('tool-groups');
  const count = document.getElementById('tool-count');
  const empty = document.getElementById('no-tools');
  let selected = 'All';

  for (const category of ['All', ...categories]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = category;
    button.dataset.category = category;
    button.addEventListener('click', () => {
      selected = category;
      render();
    });
    filters.append(button);
  }

  function render() {
    const query = search.value.trim().toLowerCase().split(/\s+/);
    const sections = document.createDocumentFragment();
    let total = 0;

    for (const category of categories) {
      if (selected !== 'All' && selected !== category) continue;
      const entries = Object.entries(routes).filter(([, tool]) =>
        tool.category === category && query.every(word =>
          [tool.title, tool.description, tool.category].join(' ').toLowerCase().includes(word)));
      if (!entries.length) continue;
      total += entries.length;

      const section = document.createElement('section');
      section.className = 'tool-group';
      const title = document.createElement('h2');
      title.textContent = category;
      const list = document.createElement('ul');
      list.className = 'tool-grid';

      for (const [key, tool] of entries) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = '#' + key;
        const label = document.createElement('span');
        label.className = 'tool-title';
        label.textContent = tool.title;
        const details = document.createElement('span');
        details.className = 'tool-description';
        details.textContent = tool.description;
        link.append(label, details);
        item.append(link);
        list.append(item);
      }
      section.append(title, list);
      sections.append(section);
    }

    for (const button of filters.children) {
      button.setAttribute('aria-pressed', String(button.dataset.category === selected));
    }
    groups.replaceChildren(sections);
    count.textContent = total + (total === 1 ? ' tool' : ' tools');
    empty.hidden = total !== 0;
  }

  search.addEventListener('input', render);
  render();
}
