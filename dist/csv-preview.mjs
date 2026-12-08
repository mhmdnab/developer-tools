import { parseCsv } from './utilities.mjs';

export function mountCsvPreview(form, input, output) {
  const views = document.createElement('div');
  views.className = 'csv-views';
  views.hidden = true;
  views.setAttribute('role', 'group');
  views.setAttribute('aria-label', 'CSV output view');

  const tableButton = document.createElement('button');
  tableButton.type = 'button';
  tableButton.textContent = 'Table preview';
  const rawButton = document.createElement('button');
  rawButton.type = 'button';
  rawButton.textContent = 'Raw CSV';
  const count = document.createElement('span');
  count.className = 'csv-count';
  views.append(tableButton, rawButton, count);

  const suggestion = document.createElement('button');
  suggestion.type = 'button';
  suggestion.className = 'csv-suggestion quiet';
  suggestion.hidden = true;

  const preview = document.createElement('div');
  preview.className = 'csv-table';
  preview.setAttribute('role', 'region');
  preview.setAttribute('aria-label', 'CSV table preview');
  preview.tabIndex = 0;
  preview.hidden = true;
  output.classList.add('csv-raw');
  output.before(views, suggestion, preview);

  function showTable(active) {
    preview.hidden = !active;
    output.hidden = active;
    tableButton.setAttribute('aria-pressed', String(active));
    rawButton.setAttribute('aria-pressed', String(!active));
  }

  tableButton.addEventListener('click', () => showTable(true));
  rawButton.addEventListener('click', () => showTable(false));
  suggestion.addEventListener('click', () => {
    form.elements.namedItem('path').value = 'data';
    form.elements.namedItem('columns').value = 'flat';
    form.requestSubmit();
  });

  function reset() {
    views.hidden = true;
    suggestion.hidden = true;
    preview.replaceChildren();
    showTable(false);
  }

  function show(csv) {
    if (!csv) return;
    const [headers, ...rows] = parseCsv(csv);
    const maxRows = 20;
    const maxColumns = 50;
    const table = document.createElement('table');
    const titleRow = table.createTHead().insertRow();
    for (const header of headers.slice(0, maxColumns)) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = header;
      cell.title = header;
      titleRow.append(cell);
    }
    const body = table.createTBody();
    for (const row of rows.slice(0, maxRows)) {
      const destination = body.insertRow();
      for (const value of row.slice(0, maxColumns)) {
        const cell = destination.insertCell();
        cell.textContent = value;
        cell.title = value;
      }
    }
    const dimensions = (number, label) => number.toLocaleString() + ' ' + label + (number === 1 ? '' : 's');
    count.textContent = dimensions(rows.length, 'row') + ' · ' + dimensions(headers.length, 'column');
    if (rows.length > maxRows || headers.length > maxColumns) {
      count.textContent += ' · Preview limited';
    }
    preview.replaceChildren(table);
    views.hidden = false;
    showTable(true);

    if (!form.elements.namedItem('path').value.trim()) {
      const { data } = JSON.parse(input.value);
      const isList = Array.isArray(data) && data.length &&
        data.every(row => row && typeof row === 'object' && !Array.isArray(row));
      if (isList) {
        suggestion.textContent = 'Use data rows (' + data.length.toLocaleString() + ')';
        suggestion.hidden = false;
      }
    }
  }

  return { reset, show };
}
