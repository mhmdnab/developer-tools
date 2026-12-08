import {
  changeCase, convertBase, convertColor, convertCssUnits, countText, csvToJson,
  decodeBase64, decodeHtml, editLines, encodeBase64, encodeHtml, hashText,
  inspectUrl, jsonToCsv, makePassword, slugify, uuidBatch
} from './utilities.mjs';

const select = (label, options) => ({ label, options });
const number = (label, value, min, max, step = 1) => ({ label, value, min, max, step });
const bases = [['2', 'Binary (2)'], ['8', 'Octal (8)'], ['10', 'Decimal (10)'], ['16', 'Hexadecimal (16)']];

export const utilities = {
  base64: {
    title: 'Base64 Encoder', category: 'Encoding', description: 'Encode UTF-8 text or decode Base64 and Base64URL.',
    example: 'Hello, 世界!', fields: { mode: select('Operation', [['encode', 'Encode Base64'], ['url', 'Encode Base64URL'], ['decode', 'Decode']]) },
    run: (text, { mode }) => mode === 'decode' ? decodeBase64(text) : encodeBase64(text, mode === 'url')
  },
  url: {
    title: 'URL Encoder', category: 'Encoding', description: 'Encode or decode percent escapes in a URL component.',
    example: 'moe.dev tools + examples', fields: { mode: select('Operation', [['encode', 'Encode component'], ['decode', 'Decode component'], ['form', 'Decode form value (+ as space)']]) },
    run: (text, { mode }) => mode === 'encode' ? encodeURIComponent(text) : decodeURIComponent(mode === 'form' ? text.replace(/\+/g, ' ') : text)
  },
  'url-inspector': {
    title: 'URL Inspector', category: 'Encoding', description: 'See the pieces of a URL and inspect repeated query parameters.',
    example: 'https://tools.mhmdnab.dev/?tag=web&tag=css#json', run: inspectUrl
  },
  html: {
    title: 'HTML Entities', category: 'Encoding', description: 'Escape HTML punctuation or decode common and numeric entities.',
    example: '<a href="/tools?lang=en&theme=dark">Tools</a>',
    fields: { mode: select('Operation', [['encode', 'Escape'], ['decode', 'Decode']]) },
    run: (text, { mode }) => mode === 'encode' ? encodeHtml(text) : decodeHtml(text)
  },
  'csv-json': {
    title: 'CSV to JSON', category: 'Data', description: 'Turn a CSV with headers into a JSON array, keeping cell values as text.',
    example: 'name,notes\nMoe,"Uses JS, CSS and HTML"\nLina,"Said ""hello"""', run: csvToJson
  },
  'json-csv': {
    title: 'JSON to CSV', category: 'Data', description: 'Convert one object or a list of objects. Use a row path to export a nested list.',
    example: '[{"name":"Moe","tool":"JSON"},{"name":"Lina","tool":"Text Diff"}]',
    fields: {
      path: { label: 'Row path (optional)', placeholder: 'e.g. data' },
      columns: select('Columns', [['nested', 'Keep nested values'], ['flat', 'Flatten nested objects']])
    },
    run: (text, { path, columns }) => jsonToCsv(text, path, columns === 'flat')
  },
  uuid: {
    title: 'UUID Generator', category: 'Generators', description: 'Generate random version 4 UUIDs, one per line.',
    button: 'Generate UUIDs', fields: { count: number('Number of UUIDs', 5, 1, 100) },
    run: (_text, { count }) => uuidBatch(Number(count))
  },
  password: {
    title: 'Password Generator', category: 'Generators', description: 'Generate a password with your browser’s secure random number generator.',
    button: 'Generate password', fields: { length: number('Length', 20, 8, 128), symbols: select('Symbols', [['yes', 'Include symbols'], ['no', 'Letters and numbers only']]) },
    run: (_text, { length, symbols }) => makePassword(Number(length), symbols === 'yes')
  },
  hash: {
    title: 'Text Hash', category: 'Data', description: 'Compute a SHA-256, SHA-384 or SHA-512 digest of UTF-8 text.',
    example: 'hello', fields: { mode: select('Hash algorithm', [['SHA-256', 'SHA-256'], ['SHA-384', 'SHA-384'], ['SHA-512', 'SHA-512']]) },
    run: (text, { mode }) => hashText(text, mode)
  },
  slug: {
    title: 'Slug Generator', category: 'Text', description: 'Turn a title into a lowercase slug with hyphens.',
    example: 'Café & Developer Tools!', run: slugify
  },
  case: {
    title: 'Case Converter', category: 'Text', description: 'Switch between common identifier styles or change letter case.',
    example: 'API response title', fields: { mode: select('Case style', [['camel', 'camelCase'], ['pascal', 'PascalCase'], ['snake', 'snake_case'], ['kebab', 'kebab-case'], ['title', 'Title Case'], ['lower', 'lowercase'], ['upper', 'UPPERCASE']]) },
    run: (text, { mode }) => changeCase(text, mode)
  },
  count: {
    title: 'Text Counter', category: 'Text', description: 'Count words, visible characters, lines and UTF-8 bytes.',
    example: 'Hello, world! 👋\nمرحبا بالعالم', run: countText
  },
  lines: {
    title: 'Line Utilities', category: 'Text', description: 'Sort, deduplicate, trim or remove blank lines from a list.',
    example: 'apple\norange\napple\nbanana', fields: { mode: select('Operation', [['unique', 'Remove duplicates'], ['sort', 'Sort A–Z'], ['trim', 'Trim each line'], ['empty', 'Remove blank lines']]) },
    run: (text, { mode }) => editLines(text, mode)
  },
  base: {
    title: 'Number Base Converter', category: 'Numbers', description: 'Convert whole numbers between binary, octal, decimal and hexadecimal.',
    example: '255', fields: { from: select('From base', [bases[2], ...bases.slice(0, 2), bases[3]]), to: select('To base', [bases[3], ...bases.slice(0, 3)]) },
    run: (text, { from, to }) => convertBase(text, Number(from), Number(to))
  },
  color: {
    title: 'Color Converter', category: 'CSS', description: 'Convert HEX and RGB colors, including transparency.',
    example: '#0891b2', run: convertColor
  },
  'css-units': {
    title: 'CSS Unit Converter', category: 'CSS', description: 'Convert px and rem using your document’s root font size.',
    example: '24', fields: { direction: select('Conversion', [['rem', 'px to rem'], ['px', 'rem to px']]), root: number('Root font size in px', 16, 0.01, 1000, 'any') },
    run: (text, { direction, root }) => convertCssUnits(text, direction, root)
  }
};
