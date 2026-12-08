import test from 'node:test';
import assert from 'node:assert/strict';
import {
  changeCase, convertBase, convertColor, convertCssUnits, countText, csvToJson,
  decodeBase64, decodeHtml, editLines, encodeBase64, encodeHtml, hashText,
  inspectUrl, jsonToCsv, makePassword, slugify, uuidBatch
} from '../dist/utilities.mjs';

test('Base64 round trips Unicode and supports URL-safe text', () => {
  const original = '\uFEFFCafé 👋 世界';
  assert.equal(decodeBase64(encodeBase64(original)), original);
  const urlSafe = encodeBase64(original, true);
  assert.doesNotMatch(urlSafe, /[+/=]/);
  assert.equal(decodeBase64(urlSafe), original);
  assert.throws(() => decodeBase64('/w=='));
});

test('URL inspection keeps duplicate and empty query parameters', () => {
  const result = JSON.parse(inspectUrl('https://moe.dev/a?lang=ar&lang=en&empty=#section'));
  assert.equal(result.host, 'moe.dev');
  assert.deepEqual(result.query, [
    { name: 'lang', value: 'ar' }, { name: 'lang', value: 'en' }, { name: 'empty', value: '' }
  ]);
  assert.equal(result.fragment, 'section');
  assert.throws(() => inspectUrl('no scheme'));
});

test('HTML entities are processed once and reject invalid code points', () => {
  const original = '<i a="b">Café & hi</i>';
  assert.equal(decodeHtml(encodeHtml(original)), original);
  assert.equal(decodeHtml('&amp;lt; &#x1f44b; &#0;'), '&lt; 👋 &#0;');
});

test('CSV supports quoted delimiters, quotes, multiline text and heterogeneous objects', () => {
  const input = '\uFEFFname,notes\r\nMoe,"hi, friend\r\n""quoted"""\r\n';
  assert.deepEqual(JSON.parse(csvToJson(input)), [{ name: 'Moe', notes: 'hi, friend\r\n"quoted"' }]);
  assert.equal(jsonToCsv('[{"a":0},{"b":"a,b"}]'), 'a,b\n0,\n,"a,b"');
  assert.throws(() => csvToJson('a,a\n1,2'), /header row/);
  assert.throws(() => csvToJson('a,b\n1'), /wrong number/);
  assert.throws(() => csvToJson('a,b\n1,"oops'), /left open/);
  assert.throws(() => jsonToCsv('[{"id":900719925474099355}]'), /safe range/);
  assert.equal(jsonToCsv('[{"id":"900719925474099355"}]'), 'id\n900719925474099355');
});

test('JSON to CSV accepts a single object and can select rows from an API response', () => {
  const response = '{"status":"ok","data":[{"id":"a"},{"id":"b"}],"meta":{"items":[]}}';
  assert.equal(jsonToCsv('{"id":"a","name":"one"}'), 'id,name\na,one');
  assert.equal(jsonToCsv(response, 'data'), 'id\na\nb');
  assert.equal(jsonToCsv(response, 'meta.items'), '');
  assert.match(jsonToCsv(response), /^status,data,meta\nok,/);
  assert.throws(() => jsonToCsv(response, 'meta.missing'), /No rows found/);
  assert.throws(() => jsonToCsv(response, 'status'), /Use a JSON object/);
  assert.throws(() => jsonToCsv('{}', 'constructor'), /No rows found/);
});

test('CSV flattens nested objects into columns and keeps arrays in their own cells', () => {
  const input = '{"data":[{"customer":{"name":"Moe"},"items":["first","second"]},{"customer":{"email":"a@example.com"}}]}';
  assert.deepEqual(JSON.parse(csvToJson(jsonToCsv(input, 'data', true))), [
    { 'customer.name': 'Moe', items: '["first","second"]', 'customer.email': '' },
    { 'customer.name': '', items: '', 'customer.email': 'a@example.com' }
  ]);
  assert.throws(() => jsonToCsv('{"a.b":1,"a":{"b":2}}', '', true), /same flattened column/);
  assert.deepEqual(JSON.parse(csvToJson(jsonToCsv('[{"value":null}]'))), [{ value: '' }]);
});

test('generators use the requested number and character groups', () => {
  const uuids = uuidBatch(12).split('\n');
  assert.equal(new Set(uuids).size, 12);
  assert.ok(uuids.every(value => /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value)));
  const password = makePassword(21, true);
  assert.equal(password.length, 21);
  for (const group of [/[A-Z]/, /[a-z]/, /\d/, /[!@#$%^&*+\-_=?]/]) {
    assert.match(password, group);
  }
  assert.match(makePassword(15, false), /^[A-Za-z0-9]{15}$/);
});

test('SHA-256 matches the standard hello digest', async () => {
  assert.equal(await hashText('hello', 'SHA-256'), '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
});

test('text operations handle Unicode and preserve intended line behavior', () => {
  assert.equal(slugify('Café & مرحبا'), 'cafe-مرحبا');
  assert.equal(changeCase('parseHTTPResponse', 'snake'), 'parse_http_response');
  assert.equal(changeCase('HELLO world', 'camel'), 'helloWorld');
  assert.equal(countText('Hi 👨‍👩‍👧‍👦'), '1 word\n4 characters\n1 line\n28 UTF-8 bytes');
  assert.equal(editLines('z\r\na\r\nz', 'unique'), 'z\na');
  assert.equal(editLines(' a \n  \nb', 'empty'), ' a \nb');
});

test('numeric and CSS conversions check bounds and keep large integers exact', () => {
  assert.equal(convertBase('-FFFFFFFFFFFFFFFF', 16, 10), '-18446744073709551615');
  assert.throws(() => convertBase('102', 2, 16), /selected base/);
  assert.equal(convertColor('#0891b2'), '#0891b2\nrgb(8 145 178)');
  assert.equal(convertColor('8,145,178,0.5'), '#0891b280\nrgb(8 145 178 / 0.5)');
  assert.throws(() => convertColor('256,0,0'), /HEX|#RGB/);
  assert.equal(convertCssUnits('24', 'rem', '16'), '1.5rem');
  assert.equal(convertCssUnits('1.5', 'px', '16'), '24px');
  assert.throws(() => convertCssUnits('', 'px', '16'));
  assert.throws(() => convertCssUnits('1', 'rem', '0'));
});
