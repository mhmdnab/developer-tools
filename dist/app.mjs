import { compareLines, convertTime, transformJson } from './tools.mjs';
import { utilities } from './catalog.mjs';
import { mountDirectory } from './directory.mjs';
import { mountUtility } from './utility-view.mjs';

const $ = id => document.getElementById(id);
const routes = {
  json: {
    category: 'Data',
    title: 'JSON Formatter',
    description: 'Format, validate, or minify JSON without changing its values.',
    run: () => runJson('format')
  },
  diff: {
    category: 'Text',
    title: 'Text Diff',
    description: 'Compare two versions and see which lines were added or removed.',
    run: runDiff
  },
  time: {
    category: 'Dates',
    title: 'Timestamp Converter',
    description: 'Convert between Unix timestamps, UTC, and your local time.',
    run: runTime
  },
  ...utilities
};

const home = {
  category: 'moe.dev',
  title: 'Developer Tools',
  description: 'Format, convert, compare, and generate in your browser.'
};
const mountedUtilities = new Map();
const exampleJson = '{"project":"mhmdnab.dev","categories":["Data","Text","Encoding","CSS"],"browserOnly":true}';

function showRoute() {
  const requested = location.hash.slice(1);
  const key = Object.hasOwn(routes, requested) ? requested : 'all';
  const route = key === 'all' ? home : routes[key];
  if (Object.hasOwn(utilities, key) && !mountedUtilities.has(key)) {
    mountedUtilities.set(key, mountUtility(key, route, status));
  }
  $('workspace').dataset.active = key;
  const split = route.title.lastIndexOf(' ');
  $('title-prefix').textContent = route.title.slice(0, split);
  $('title-emphasis').textContent = route.title.slice(split + 1);
  $('description').textContent = route.description;
  $('category').textContent = route.category;
  document.querySelectorAll('[data-panel]').forEach(panel => {
    panel.hidden = panel.dataset.panel !== key;
  });
  $('workspace-nav').hidden = key === 'all';
  $('run-shortcut').hidden = key === 'all';
  $('selected-tool').textContent = route.title;
  document.title = route.title + ' · moe.dev';
}

function status(tool, message, error = false) {
  const target = $(tool + '-result');
  target.textContent = message;
  target.toggleAttribute('data-error', error);
}

function runJson(action) {
  const input = $('json-input').value;
  if (action !== 'validate') $('json-output').value = '';
  try {
    if (action === 'validate') {
      transformJson(input, 0);
      status('json', 'Valid JSON.');
      return;
    }
    const output = transformJson(input, action === 'minify' ? 0 : Number($('indent').value));
    $('json-output').value = output;
    status('json', 'Valid JSON · ' + output.length.toLocaleString() + ' characters in output.');
  } catch (error) {
    status('json', error.message, true);
  }
}

function runDiff() {
  const output = $('diff-output');
  output.replaceChildren();
  output.hidden = true;
  try {
    const rows = compareLines($('diff-before').value, $('diff-after').value);
    let added = 0;
    let removed = 0;
    const fragment = document.createDocumentFragment();
    for (const row of rows) {
      const element = document.createElement('div');
      element.className = 'diff-line ' + row.type;
      const sign = document.createElement('span');
      const line = document.createElement('span');
      if (row.type === 'add') added++;
      if (row.type === 'remove') removed++;
      sign.textContent = { add: '+', remove: '−', same: ' ' }[row.type];
      line.textContent = row.text || '\u00a0';
      element.append(sign, line);
      fragment.append(element);
    }
    output.append(fragment);
    output.hidden = rows.length === 0;
    status('diff', added || removed ? added + ' added · ' + removed + ' removed' : 'The texts are identical.');
  } catch (error) {
    status('diff', error.message, true);
  }
}

function runTime() {
  $('time-output').hidden = true;
  try {
    const result = convertTime($('time-input').value, $('time-unit').value);
    $('utc').textContent = result.utc;
    $('local-time').textContent = result.local;
    $('unix-seconds').textContent = result.unixSeconds;
    $('unix-ms').textContent = result.milliseconds;
    $('time-output').hidden = false;
    status('time', 'Converted.');
  } catch (error) {
    status('time', error.message, true);
  }
}

for (const action of ['format', 'minify', 'validate']) {
  $(action).addEventListener('click', () => runJson(action));
}
$('compare').addEventListener('click', runDiff);
$('convert').addEventListener('click', runTime);
$('now').addEventListener('click', () => {
  $('time-unit').value = 'iso';
  $('time-input').value = new Date().toISOString();
  runTime();
});

document.querySelector('[data-example="json"]').addEventListener('click', () => {
  $('json-input').value = exampleJson;
  runJson('format');
});
document.querySelector('[data-example="diff"]').addEventListener('click', () => {
  $('diff-before').value = 'name: dev-tools\nversion: 1.0\nprivate: true';
  $('diff-after').value = 'name: dev-tools\nversion: 1.1\nprivate: true\nlicense: MIT';
  runDiff();
});
for (const [tool, inputs] of Object.entries({
  json: ['json-input'],
  diff: ['diff-before', 'diff-after'],
  time: ['time-input', 'time-unit']
})) {
  for (const id of inputs) {
    $(id).addEventListener('input', () => {
      status(tool, '');
      if (tool === 'json') $('json-output').value = '';
      else $(tool + '-output').hidden = true;
    });
  }
}

document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-copy]');
  if (!button) return;
  const output = $(button.dataset.copy);
  const text = output.value ?? output.textContent;
  const key = $('workspace').dataset.active;
  if (!text) {
    status(key, 'There is no output to copy.');
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    status(key, 'Copied to clipboard.');
  } catch {
    status(key, 'Clipboard access is unavailable. Select the output and copy it manually.', true);
  }
});
document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  $('workspace-title').focus();
});
window.addEventListener('hashchange', () => {
  showRoute();
  window.scrollTo(0, 0);
  $('workspace-title').focus({ preventScroll: true });
});
document.addEventListener('keydown', event => {
  const key = $('workspace').dataset.active;
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    if (key === 'all') return;
    event.preventDefault();
    const run = mountedUtilities.get(key) || routes[key].run;
    run();
  }
  if (event.key === '/' && key === 'all' && !event.ctrlKey && !event.metaKey &&
      !event.target.closest('input, textarea, select, [contenteditable]')) {
    event.preventDefault();
    $('tool-search').focus();
  }
});

mountDirectory(routes, ['Data', 'Text', 'Encoding', 'Generators', 'Numbers', 'CSS', 'Dates']);
$('json-input').value = exampleJson;
runJson('format');
showRoute();
