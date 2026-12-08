import test from 'node:test';
import assert from 'node:assert/strict';
import { compareLines, convertTime, transformJson } from '../dist/tools.mjs';

test('JSON preserves large numbers, duplicate keys, string escapes, and empty containers', () => {
  const source = '{"n":900719925474099312345,"n":-0,"s":"x \\u0020 \\" y","a":[[],{}]}';
  assert.equal(transformJson(transformJson(source, 4), 0), source);
  assert.match(transformJson(source, 2), /\n  "n": 900719925474099312345/);
  assert.throws(() => transformJson('{"bad":}'), SyntaxError);
});

test('line diff distinguishes changes, matches, and trailing newline', () => {
  assert.deepEqual(compareLines('one\r\nold', 'one\nnew\n'), [
    { type: 'same', text: 'one' },
    { type: 'remove', text: 'old' },
    { type: 'add', text: 'new' },
    { type: 'add', text: '' }
  ]);
  assert.deepEqual(compareLines('', ''), []);
});

test('timestamps handle timezone offsets and negative fractional epochs', () => {
  assert.equal(convertTime('2026-12-08T10:30:00+02:00', 'iso').utc, '2026-12-08T08:30:00.000Z');
  assert.equal(convertTime('0', 'milliseconds').utc, '1970-01-01T00:00:00.000Z');
  assert.equal(convertTime('-0.001', 'seconds').milliseconds, '-1');
  assert.equal(convertTime('-1001', 'milliseconds').unixSeconds, '-1.001');
  assert.throws(() => convertTime('2026-02-29T10:30:00Z', 'iso'), /valid calendar/);
  assert.throws(() => convertTime('2026-12-08T10:30:00', 'iso'), /timezone/);
  assert.throws(() => convertTime('8640000000000001', 'milliseconds'), /supported range/);
});
