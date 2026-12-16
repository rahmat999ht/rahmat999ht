import test from 'node:test';
import assert from 'node:assert';
import { Chess } from './vendor/chess.mjs';
import { pieceMap, diffPositions, moveTitle, issueUrl, findClosedIssue, plainText, accepted, movePairs, authorizeUrl, tokenValid } from './logic.mjs';

const diffAfter = (fen, move) => {
  const g = new Chess(fen);
  const before = pieceMap(g.board());
  g.move(move);
  return diffPositions(before, pieceMap(g.board()));
};

test('langkah biasa: satu bidak pindah', () => {
  assert.deepStrictEqual(diffAfter(undefined, 'e4'), { moved: [{ from: 'e2', to: 'e4', piece: 'wP' }], appeared: [], vanished: [] });
});

test('rokade: raja dan benteng sama-sama pindah', () => {
  const d = diffAfter('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'O-O');
  assert.deepStrictEqual(d.moved.sort((a, b) => a.piece.localeCompare(b.piece)), [
    { from: 'e1', to: 'g1', piece: 'wK' },
    { from: 'h1', to: 'f1', piece: 'wR' },
  ]);
});

test('makan & en passant: bidak lawan hilang', () => {
  const d = diffAfter('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'exd6');
  assert.deepStrictEqual(d.moved, [{ from: 'e5', to: 'd6', piece: 'wP' }]);
  assert.deepStrictEqual(d.vanished, [{ sq: 'd5', piece: 'bP' }]);
});

test('promosi: pion hilang, ratu muncul', () => {
  const d = diffAfter('4k3/P7/8/8/8/8/8/4K3 w - - 0 1', { from: 'a7', to: 'a8', promotion: 'q' });
  assert.deepStrictEqual(d, { moved: [], appeared: [{ sq: 'a8', piece: 'wQ' }], vanished: [{ sq: 'a7', piece: 'wP' }] });
});

test('judul & link Issue', () => {
  assert.strictEqual(moveTitle('e7', 'e8', 'n'), 'chess|move|e7e8n');
  assert.match(issueUrl('u/r', 'chess|move|e2e4'), /^https:\/\/github\.com\/u\/r\/issues\/new\?title=chess%7Cmove%7Ce2e4&body=/);
});

test('mencari Issue yang sudah dibalas bot', () => {
  const t = Date.parse('2026-12-16T10:00:00Z');
  const issues = [
    { title: 'chess|move|e7e5', state: 'closed', created_at: '2026-12-16T09:00:00Z' }, // terlalu lama
    { title: 'chess|move|e7e5', state: 'open', created_at: '2026-12-16T10:00:05Z' }, // belum dibalas
    { title: 'chess|move|e7e5', state: 'closed', created_at: '2026-12-16T10:00:09Z', number: 7 },
  ];
  assert.strictEqual(findClosedIssue(issues, 'chess|move|e7e5', t).number, 7);
  assert.strictEqual(findClosedIssue(issues, 'chess|move|d7d5', t), null);
});

test('balasan bot jadi teks biasa & status diterima', () => {
  const ok = 'Langkah **e5** diterima. Giliran **Putih**.\n\nLihat papan terbaru di profil.';
  assert.strictEqual(plainText('Langkah `e2e5` tidak sah'), 'Langkah e2e5 tidak sah');
  assert.ok(accepted(ok));
  assert.ok(!accepted('Kamu baru saja jalan. Tunggu pemain lain.'));
});

test('riwayat berpasangan', () => {
  assert.deepStrictEqual(movePairs([{ san: 'e4' }, { san: 'e5' }, { san: 'Nf3' }]), [
    [1, 'e4', 'e5'],
    [2, 'Nf3', undefined],
  ]);
});

test('login: URL otorisasi dan masa berlaku token', () => {
  const u = new URL(authorizeUrl('Iv1.abc', 'https://u.github.io/r/chess/', 's t'));
  assert.equal(u.origin + u.pathname, 'https://github.com/login/oauth/authorize');
  assert.equal(u.searchParams.get('client_id'), 'Iv1.abc');
  assert.equal(u.searchParams.get('redirect_uri'), 'https://u.github.io/r/chess/');
  assert.equal(u.searchParams.get('state'), 's t');
  assert.ok(tokenValid({ token: 'x', exp: null }));
  assert.ok(tokenValid({ token: 'x', exp: 10 * 60_000 }, 0));
  assert.ok(!tokenValid({ token: 'x', exp: 30_000 }, 0));
  assert.ok(!tokenValid(null));
});
