export function encodeBase64(text, urlSafe = false) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let start = 0; start < bytes.length; start += 8192) {
    binary += String.fromCharCode(...bytes.subarray(start, start + 8192));
  }
  const encoded = btoa(binary);
  return urlSafe ? encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : encoded;
}

export function decodeBase64(text) {
  const normalized = text.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(normalized);
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
    .decode(Uint8Array.from(binary, char => char.charCodeAt(0)));
}

export function inspectUrl(text) {
  const url = new URL(text.trim());
  const result = {
    scheme: url.protocol.slice(0, -1),
    origin: url.origin,
    host: url.hostname,
    port: url.port || null,
    path: url.pathname,
    query: Array.from(url.searchParams, ([name, value]) => ({ name, value })),
    fragment: url.hash.slice(1)
  };
  return JSON.stringify(result, null, 2);
}

const htmlNames = { '&': 'amp', '<': 'lt', '>': 'gt', '"': 'quot', "'": '#39' };
const htmlValues = new Map(Object.entries(htmlNames).map(([value, name]) => [name, value]));
htmlValues.set('apos', "'");

export function encodeHtml(text) {
  return text.replace(/[&<>"']/g, char => '&' + htmlNames[char] + ';');
}

export function decodeHtml(text) {
  return text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|amp|lt|gt|quot|apos);/g, (original, name) => {
    if (htmlValues.has(name)) return htmlValues.get(name);
    const point = name.startsWith('#x') ? Number.parseInt(name.slice(2), 16) : Number(name.slice(1));
    return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff)
      ? String.fromCodePoint(point) : original;
  });
}

export function parseCsv(input) {
  const text = input.replace(/^\uFEFF/, '');
  if (!text) return [];
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  let closed = false;

  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quoted) {
      if (char !== '"') field += char;
      else if (text[index + 1] === '"') {
        field += '"';
        index++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (char === ',' || char === '\r' || char === '\n') {
      row.push(field);
      field = '';
      closed = false;
      if (char !== ',') {
        rows.push(row);
        row = [];
        if (char === '\r' && text[index + 1] === '\n') index++;
      }
    } else if (closed) {
      throw new Error('Expected a comma or line break after a quoted field.');
    } else if (char === '"') {
      if (field) throw new Error('A quote in an unquoted field must be escaped.');
      quoted = true;
    } else {
      field += char;
    }
  }
  if (quoted) throw new Error('A quoted CSV field was left open.');
  if (row.length || field || closed) rows.push([...row, field]);
  return rows;
}

export function csvToJson(text) {
  const [headers, ...rows] = parseCsv(text);
  if (!headers) return '[]';
  if (headers.some(header => !header.trim()) || new Set(headers).size !== headers.length) {
    throw new Error('The header row needs a unique, non-empty name for each column.');
  }
  if (rows.length * headers.length > 250_000 || rows.length * headers.join('').length > 3_000_000) {
    throw new Error('The converted table is too large. Try fewer rows at a time.');
  }
  const data = rows.map((row, index) => {
    if (row.length !== headers.length) throw new Error('Data row ' + (index + 1) + ' has the wrong number of columns.');
    return Object.fromEntries(headers.map((header, column) => [header, row[column]]));
  });
  return JSON.stringify(data, null, 2);
}

function flattenCsvRow(row) {
  const columns = Object.create(null);
  const visit = (object, prefix) => {
    for (const [key, value] of Object.entries(object)) {
      const column = prefix + key;
      if (value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length) {
        visit(value, column + '.');
      } else {
        if (Object.hasOwn(columns, column)) {
          throw new Error('Two fields share the same flattened column name. Choose Keep nested values.');
        }
        columns[column] = value;
      }
    }
  };
  visit(row, '');
  return columns;
}

export function jsonToCsv(text, path = '', flatten = false) {
  let source = JSON.parse(text, (_key, value) => {
    if (typeof value === 'number' && (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))) {
      throw new Error('Write integers outside JavaScript’s safe range as JSON strings to preserve them.');
    }
    return value;
  });
  if (path.trim()) {
    for (const key of path.trim().split('.')) {
      if (!key || !source || typeof source !== 'object' || !Object.hasOwn(source, key)) {
        throw new Error('No rows found at that path. Check the property names and try again.');
      }
      source = source[key];
    }
  }
  const records = Array.isArray(source) ? source : [source];
  if (records.some(row => !row || typeof row !== 'object' || Array.isArray(row))) {
    throw new Error('Use a JSON object, an array of objects, or a path to either.');
  }
  const rows = flatten ? records.map(flattenCsvRow) : records;
  const headers = [...new Set(rows.flatMap(Object.keys))];
  if (!headers.length) return '';
  if (headers.length * rows.length > 250_000) throw new Error('The converted table is too large. Try fewer rows at a time.');
  const quote = value => {
    const cell = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
    return /[",\r\n]/.test(cell) ? '"' + cell.replace(/"/g, '""') + '"' : cell;
  };
  return [
    headers.map(quote).join(','),
    ...rows.map(row => {
      const line = headers.map(key => quote(Object.hasOwn(row, key) ? row[key] : '')).join(',');
      return line || '""';
    })
  ].join('\n');
}

export function uuidBatch(count) {
  return Array.from({ length: count }, () => crypto.randomUUID()).join('\n');
}

export function makePassword(length, includeSymbols) {
  const groups = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnopqrstuvwxyz', '23456789'];
  if (includeSymbols) groups.push('!@#$%^&*+-_=?');
  const alphabet = groups.join('');
  const random = new Uint32Array(1);
  const select = size => {
    const limit = 2 ** 32 - (2 ** 32 % size);
    do { crypto.getRandomValues(random); } while (random[0] >= limit);
    return random[0] % size;
  };
  const result = groups.map(group => group[select(group.length)]);
  while (result.length < length) result.push(alphabet[select(alphabet.length)]);
  for (let i = result.length - 1; i > 0; i--) {
    const j = select(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result.join('');
}

export async function hashText(text, algorithm) {
  const buffer = await crypto.subtle.digest(algorithm, new TextEncoder().encode(text));
  return [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export function slugify(text) {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
}

export function changeCase(text, mode) {
  if (mode === 'upper') return text.toUpperCase();
  if (mode === 'lower') return text.toLowerCase();
  const words = (text.normalize('NFC')
    .replace(/(\p{Ll}|\d)(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu) ?? []).map(word => word.toLowerCase());
  const capitalize = word => word.replace(/^\p{L}/u, letter => letter.toUpperCase());
  if (mode === 'camel') return words.map((word, i) => i ? capitalize(word) : word).join('');
  if (mode === 'pascal') return words.map(capitalize).join('');
  if (mode === 'title') return words.map(capitalize).join(' ');
  return words.join(mode === 'snake' ? '_' : '-');
}

export function countText(text) {
  let words = 0;
  let characters = 0;
  for (const segment of new Intl.Segmenter(undefined, { granularity: 'word' }).segment(text)) {
    if (segment.isWordLike) words++;
  }
  for (const _ of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)) characters++;
  const lines = text ? text.split(/\r\n|\r|\n/).length : 0;
  const measure = (count, unit) => count + ' ' + unit + (count === 1 ? '' : 's');
  return [measure(words, 'word'), measure(characters, 'character'), measure(lines, 'line'),
    measure(new TextEncoder().encode(text).length, 'UTF-8 byte')].join('\n');
}

export function editLines(text, mode) {
  const lines = text.split(/\r\n|\r|\n/);
  switch (mode) {
    case 'unique': return [...new Set(lines)].join('\n');
    case 'sort': return [...lines].sort((a, b) => a.localeCompare(b)).join('\n');
    case 'trim': return lines.map(line => line.trim()).join('\n');
    case 'empty': return lines.filter(line => line.trim()).join('\n');
    default: throw new Error('Choose a line operation.');
  }
}

export function convertBase(text, from, to) {
  const match = /^([+-]?)([0-9a-f]+)$/i.exec(text.trim());
  if (!match || match[2].length > 2048) throw new Error('Enter a whole number of up to 2,048 digits.');
  const [, sign, digits] = match;
  let value = 0n;
  for (const digit of digits.toLowerCase()) {
    const next = Number.parseInt(digit, 16);
    if (next >= from) throw new Error('A digit does not belong to the selected base.');
    value = value * BigInt(from) + BigInt(next);
  }
  return (sign === '-' ? -value : value).toString(to);
}

export function convertColor(input) {
  const value = input.trim();
  const hex = /^#([\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.exec(value);
  let channels;
  let opacity;
  if (hex) {
    const digits = hex[1].length <= 4 ? [...hex[1]].map(char => char + char).join('') : hex[1];
    channels = digits.match(/../g).map(pair => Number.parseInt(pair, 16));
  } else {
    const parts = value.split(',').map(part => part.trim());
    if (parts.length < 3 || parts.length > 4 ||
      parts.slice(0, 3).some(part => !/^\d{1,3}$/.test(part) || Number(part) > 255) ||
      (parts.length === 4 && (!/^(?:[01](?:\.\d+)?|\.\d+)$/.test(parts[3]) || Number(parts[3]) > 1))) {
      throw new Error('Use #RGB, #RGBA, #RRGGBB, #RRGGBBAA, or red, green, blue[, alpha].');
    }
    channels = parts.slice(0, 3).map(Number);
    if (parts.length === 4) {
      opacity = Number(parts[3]);
      channels.push(Math.round(opacity * 255));
    }
  }
  const [red, green, blue, alpha] = channels;
  const hexValue = '#' + channels.map(channel => channel.toString(16).padStart(2, '0')).join('');
  const rgb = [red, green, blue].join(' ');
  const suffix = alpha === undefined ? '' : ' / ' + (opacity ?? Number((alpha / 255).toFixed(4)));
  return hexValue + '\nrgb(' + rgb + suffix + ')';
}

export function convertCssUnits(text, direction, rootSize) {
  if (!text.trim() || !rootSize.trim()) throw new Error('Enter a value and a root font size.');
  const value = Number(text);
  const root = Number(rootSize);
  if (!Number.isFinite(value) || !Number.isFinite(root) || root <= 0) {
    throw new Error('Use finite numbers and a positive root font size.');
  }
  const toRem = direction === 'rem';
  const converted = toRem ? value / root : value * root;
  if (!Number.isFinite(converted)) throw new Error('Result is outside the supported range.');
  return Number(converted.toPrecision(12)) + (toRem ? 'rem' : 'px');
}
