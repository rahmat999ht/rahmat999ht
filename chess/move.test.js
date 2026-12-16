const test = require('node:test');
const assert = require('node:assert');
const { play, render, boardSvg, replaceSection, newState } = require('./move');

test('papan SVG: 32 bidak di awal, sorot langkah terakhir, tanda skak di raja', () => {
  const start = boardSvg(newState());
  assert.strictEqual((start.match(/<use /g) || []).length, 32);
  assert.ok(!start.includes('#9bc700'));
  let s = play(newState(), 'chess|move|e2e4', 'a', 'o').state;
  assert.strictEqual((boardSvg(s).match(/#9bc700/g) || []).length, 2);
  ['e7e5', 'd1h5', 'b8c6', 'h5f7'].forEach((m, i) => (s = play(s, `chess|move|${m}`, `p${i}`, 'o').state));
  assert.ok(boardSvg(s).includes('#e24b4a')); // Qxf7 skak ke raja hitam
});

test('langkah sah diterima dan giliran berganti', () => {
  const r = play(newState(), 'chess|move|e2e4', 'alice', 'owner');
  assert.ok(r.ok);
  assert.match(r.state.fen, / b /);
  assert.strictEqual(r.state.history[0].san, 'e4');
});

test('langkah tidak sah dan format aneh ditolak', () => {
  assert.ok(!play(newState(), 'chess|move|e2e5', 'alice', 'o').ok);
  assert.ok(!play(newState(), 'chess|move|e2e4; rm -rf /', 'alice', 'o').ok);
  assert.ok(!play(newState(), 'halo', 'alice', 'o').ok);
});

test('pemain yang sama tidak boleh jalan dua kali berturut-turut', () => {
  const s = play(newState(), 'chess|move|e2e4', 'alice', 'o').state;
  assert.ok(!play(s, 'chess|move|e7e5', 'alice', 'o').ok);
  assert.ok(play(s, 'chess|move|e7e5', 'bob', 'o').ok);
});

test('game baru: ditolak saat berjalan, kecuali pemilik; boleh setelah skakmat', () => {
  let s = newState();
  const moves = ['f2f3', 'e7e5', 'g2g4', 'd8h4']; // fool's mate
  moves.forEach((m, i) => (s = play(s, `chess|move|${m}`, `p${i}`, 'o').state));
  assert.match(render(s, 'u/u'), /Skakmat/);
  assert.ok(play(s, 'chess|new', 'siapa', 'o').ok);
  assert.ok(!play(newState(), 'chess|new', 'siapa', 'o').ok);
  assert.ok(play(newState(), 'chess|new', 'o', 'o').ok);
});

test('langkah biasa dengan huruf promosi tetap sah', () => {
  assert.ok(play(newState(), 'chess|move|e2e4q', 'a', 'o').ok);
});

test('render menulis papan yang menaut ke papan interaktif, replaceSection hanya mengganti bagian catur', () => {
  const md = render(newState(), 'User/repo');
  assert.match(md, /<a href="https:\/\/user\.github\.io\/repo\/chess\/"><img src="chess\/board.svg\?v=/);
  assert.match(md, /Main di papan interaktif/);
  assert.doesNotMatch(md, /chess%7Cmove/); // daftar pilihan langkah sudah dihapus
  const readme = `atas\n<!--START_SECTION:chess-->\nISI_LAMA\n<!--END_SECTION:chess-->\nbawah`;
  const out = replaceSection(readme, md);
  assert.ok(out.startsWith('atas\n') && out.endsWith('\nbawah') && !out.includes("ISI_LAMA"));
  assert.throws(() => replaceSection('tanpa penanda', md));
});
