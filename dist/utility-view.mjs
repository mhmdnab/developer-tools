import { mountCsvPreview } from './csv-preview.mjs';

export function mountUtility(key, tool, showStatus) {
  const panel = document.getElementById('utility-template').content.firstElementChild.cloneNode(true);
  panel.dataset.panel = key;
  panel.setAttribute('aria-label', tool.title);
  const form = panel.querySelector('form');
  const inputFrame = panel.querySelector('[data-input]');
  const input = inputFrame.querySelector('textarea');
  const outputFrame = panel.querySelector('[data-output]');
  const output = outputFrame.querySelector('textarea');
  const copy = panel.querySelector('[data-copy]');
  const example = panel.querySelector('[data-example]');
  panel.querySelector('.result').id = key + '-result';
  input.id = key + '-input';
  input.name = 'input';
  input.maxLength = 250_000;
  inputFrame.querySelector('label').htmlFor = input.id;
  output.id = key + '-output';
  outputFrame.querySelector('label').htmlFor = output.id;
  copy.dataset.copy = output.id;
  const generateOnly = tool.example === undefined;
  inputFrame.hidden = generateOnly;
  example.hidden = generateOnly;
  panel.querySelector('.editor-grid').classList.toggle('single-editor', generateOnly);
  panel.querySelector('[type="submit"]').textContent = tool.button || 'Run';
  let revision = 0;

  const actions = panel.querySelector('.actions');
  for (const [name, field] of Object.entries(tool.fields ?? {})) {
    const label = document.createElement('label');
    label.className = 'utility-field';
    const caption = document.createElement('span');
    caption.textContent = field.label;
    let control;
    if (field.options) {
      control = document.createElement('select');
      for (const [value, text] of field.options) control.append(new Option(text, value));
    } else if (field.min !== undefined) {
      control = document.createElement('input');
      control.type = 'number';
      control.defaultValue = field.value;
      control.min = field.min;
      control.max = field.max;
      control.step = field.step;
      control.required = true;
    } else {
      control = document.createElement('input');
      control.type = 'text';
      control.placeholder = field.placeholder;
      control.maxLength = 240;
      control.autocomplete = 'off';
      control.spellcheck = false;
      control.setAttribute('autocapitalize', 'off');
    }
    control.name = name;
    label.append(caption, control);
    actions.append(label);
  }
  const csvPreview = key === 'json-csv' ? mountCsvPreview(form, input, output) : null;

  function clear() {
    revision++;
    output.value = '';
    csvPreview?.reset();
    showStatus(key, '');
  }

  form.addEventListener('input', clear);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    clear();
    const pending = revision;
    try {
      const values = Object.fromEntries(new FormData(form));
      const value = await tool.run(input.value, values);
      if (pending !== revision) return;
      output.value = value;
      csvPreview?.show(value);
      showStatus(key, value === '' ? 'Output is empty.' : 'Done.');
    } catch (error) {
      if (pending === revision) showStatus(key, error.message || 'This input could not be processed.', true);
    }
  });

  example.addEventListener('click', () => {
    form.reset();
    input.value = tool.example;
    form.requestSubmit();
  });

  document.getElementById('utility-panels').append(panel);
  return () => form.requestSubmit();
}
