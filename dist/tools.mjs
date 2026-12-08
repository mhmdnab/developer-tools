const inputLimit = 250_000;
const tokenPattern = /"(?:[^"\\]|\\[\s\S])*"|[{}\[\],:]|[^\s{}\[\],:"]+/g;

export function transformJson(input, indent = 2) {
  if (input.length > inputLimit) throw new Error('Use JSON under 250,000 characters.');
  if (![0, 2, 4].includes(indent)) throw new Error('Invalid indentation.');
  JSON.parse(input);
  const tokens = input.match(tokenPattern);
  if (indent === 0) return tokens.join('');

  let output = '';
  let depth = 0;
  const newline = () => '\n' + ' '.repeat(depth * indent);
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const previous = tokens[i - 1];
    const following = tokens[i + 1];
    if (token === '{' || token === '[') {
      depth++;
      output += token;
      if (following !== '}' && following !== ']') output += newline();
    } else if (token === '}' || token === ']') {
      depth--;
      if (previous !== '{' && previous !== '[') output += newline();
      output += token;
    } else if (token === ',') {
      output += ',' + newline();
    } else if (token === ':') {
      output += ': ';
    } else {
      output += token;
    }
    if (depth > 200 || output.length > 4_000_000) {
      throw new Error('The formatted output is too large. Try minifying this JSON.');
    }
  }
  return output;
}

export function compareLines(before, after) {
  const lines = text => text === '' ? [] : text.replace(/\r\n?/g, '\n').split('\n');
  if (before.length + after.length > inputLimit) throw new Error('Use less than 250,000 characters total.');
  const left = lines(before);
  const right = lines(after);
  if (left.length > 1000 || right.length > 1000) throw new Error('Use at most 1,000 lines per side.');

  const lengths = Array.from({ length: left.length + 1 }, () => new Uint16Array(right.length + 1));
  for (let x = left.length - 1; x >= 0; x--) {
    for (let y = right.length - 1; y >= 0; y--) {
      lengths[x][y] = left[x] === right[y]
        ? 1 + lengths[x + 1][y + 1]
        : Math.max(lengths[x + 1][y], lengths[x][y + 1]);
    }
  }

  const result = [];
  let x = 0;
  let y = 0;
  while (x < left.length || y < right.length) {
    if (x < left.length && y < right.length && left[x] === right[y]) {
      result.push({ type: 'same', text: left[x++] });
      y++;
    } else if (x < left.length && (y === right.length || lengths[x + 1][y] >= lengths[x][y + 1])) {
      result.push({ type: 'remove', text: left[x++] });
    } else {
      result.push({ type: 'add', text: right[y++] });
    }
  }
  return result;
}

function readIso(value) {
  const parts = /^([+-]\d{6}|\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!parts) throw new Error('Use ISO 8601 with a timezone, such as 2026-12-08T12:00:00Z.');
  const [, year, month, day, hour, minute, second, fraction = '', offset] = parts;
  const wallTime = new Date(0);
  wallTime.setUTCFullYear(Number(year), Number(month) - 1, Number(day));
  wallTime.setUTCHours(Number(hour), Number(minute), Number(second), Number(fraction.padEnd(3, '0')));
  const matches = [
    [wallTime.getUTCFullYear(), year], [wallTime.getUTCMonth() + 1, month],
    [wallTime.getUTCDate(), day], [wallTime.getUTCHours(), hour],
    [wallTime.getUTCMinutes(), minute], [wallTime.getUTCSeconds(), second]
  ].every(([actual, requested]) => actual === Number(requested));
  if (!matches) throw new Error('Enter a valid calendar date and time.');
  if (offset === 'Z') return wallTime.getTime();
  const hours = Number(offset.slice(1, 3));
  const minutes = Number(offset.slice(4));
  if (hours > 23 || minutes > 59) throw new Error('Enter a valid timezone offset.');
  return wallTime.getTime() - (offset[0] === '+' ? 1 : -1) * (hours * 60 + minutes) * 60_000;
}

export function convertTime(input, unit) {
  const value = input.trim();
  let milliseconds;
  if (unit === 'iso') {
    milliseconds = readIso(value);
  } else if (unit === 'milliseconds') {
    if (!/^[+-]?\d{1,17}$/.test(value)) throw new Error('Enter a whole number of milliseconds.');
    milliseconds = Number(value);
  } else if (unit === 'seconds') {
    const parts = /^([+-]?)(\d{1,14})(?:\.(\d{1,3}))?$/.exec(value);
    if (!parts) throw new Error('Enter seconds with up to three decimal places.');
    const [, sign, whole, fraction = ''] = parts;
    const exact = BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, '0'));
    milliseconds = Number(sign === '-' ? -exact : exact);
  } else {
    throw new Error('Choose a supported timestamp format.');
  }

  const date = new Date(milliseconds);
  if (!Number.isFinite(date.getTime())) throw new Error('This date is outside the supported range.');
  milliseconds = date.getTime();
  const magnitude = Math.abs(milliseconds);
  const fraction = String(magnitude % 1000).padStart(3, '0').replace(/0+$/, '');
  const unixSeconds = (milliseconds < 0 ? '-' : '') + Math.floor(magnitude / 1000) + (fraction ? '.' + fraction : '');
  return {
    utc: date.toISOString(),
    local: date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'long' }),
    unixSeconds,
    milliseconds: String(milliseconds)
  };
}
