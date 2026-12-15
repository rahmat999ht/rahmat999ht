const test = require('node:test');
const assert = require('node:assert');
const { renderCard, formatTime } = require('./card.js');

test('formatTime', () => {
  assert.strictEqual(formatTime(0), '0 mins');
  assert.strictEqual(formatTime(45 * 60), '45 mins');
  assert.strictEqual(formatTime(2 * 3600), '2 hrs');
  assert.strictEqual(formatTime(12 * 3600 + 40 * 60), '12 hrs 40 mins');
});

test('kartu kosong menampilkan pesan, bukan bar', () => {
  const svg = renderCard({ total_seconds: 0, languages: [], editors: [] }, 'dark');
  assert.match(svg, /No activity yet/);
  assert.doesNotMatch(svg, /<animate/);
});

test('kartu berisi: maksimal 5 bahasa, warna, editor, dan nama di-escape', () => {
  const languages = ['Dart', 'PHP', 'TypeScript', 'Kotlin', 'C<x>', 'Java'].map((name, i) => ({ name, percent: 30 - i * 5 }));
  const svg = renderCard({ total_seconds: 45600, languages, editors: [{ name: 'VS Code', percent: 80 }] }, 'light');
  assert.match(svg, /12 hrs 40 mins/);
  assert.match(svg, /#00B4AB/);
  assert.match(svg, /C&lt;x&gt;/);
  assert.doesNotMatch(svg, />Java</);
  assert.strictEqual((svg.match(/<animate/g) || []).length, 5);
  assert.match(svg, /Editors: VS Code 80%/);
});
