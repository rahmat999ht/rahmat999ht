// Logika murni untuk halaman papan interaktif (chess/index.html). Tanpa DOM, jadi bisa dites di Node.

export const side = (c) => (c === 'w' ? 'Putih' : 'Hitam');

export const moveTitle = (from, to, promotion) => `chess|move|${from}${to}${promotion || ''}`;

export const issueUrl = (repo, title) =>
  `https://github.com/${repo}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(
    'Klik **Create** saja, tidak perlu menulis apa pun. Langkah ini dikirim dari papan interaktif.',
  )}`;

// Peta petak -> kode bidak ('wP', 'bK', ...) dari chess.js board().
export function pieceMap(board) {
  const map = {};
  board.forEach((rank, r) =>
    rank.forEach((p, c) => {
      if (p) map[String.fromCharCode(97 + c) + (8 - r)] = p.color + p.type.toUpperCase();
    }),
  );
  return map;
}

const dist = (a, b) => Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) + Math.abs(a[1] - b[1]);

// Bandingkan dua posisi untuk animasi: bidak yang pindah, yang hilang (dimakan/promosi), dan yang muncul.
// Berlaku umum, jadi rokade, en passant, dan promosi tertangani tanpa kasus khusus.
export function diffPositions(before, after) {
  const moved = [];
  const appeared = [];
  const gone = Object.keys(before).filter((sq) => before[sq] !== after[sq]);
  for (const sq of Object.keys(after)) {
    if (before[sq] === after[sq]) continue;
    const candidates = gone.filter((g) => before[g] === after[sq]).sort((a, b) => dist(a, sq) - dist(b, sq));
    if (candidates.length) {
      moved.push({ from: candidates[0], to: sq, piece: after[sq] });
      gone.splice(gone.indexOf(candidates[0]), 1);
    } else {
      appeared.push({ sq, piece: after[sq] });
    }
  }
  const vanished = gone.map((sq) => ({ sq, piece: before[sq] }));
  return { moved, appeared, vanished };
}

// Cari Issue langkah kita yang sudah ditutup bot (dibuat setelah sinceMs, judul sama persis).
export function findClosedIssue(issues, title, sinceMs) {
  return (
    issues.find((i) => i.title === title && i.state === 'closed' && !i.pull_request && Date.parse(i.created_at) >= sinceMs) || null
  );
}

// Balasan bot berupa Markdown pendek; tampilkan sebagai teks biasa.
export const plainText = (md) =>
  String(md)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*`_]/g, '')
    .trim();

export const accepted = (reply) => /diterima|game baru dimulai/i.test(reply);

// Nomor langkah berpasangan untuk daftar riwayat: [[1, 'e4', 'e5'], [2, 'Nf3', undefined]].
export function movePairs(history) {
  const pairs = [];
  for (let i = 0; i < history.length; i += 2) pairs.push([i / 2 + 1, history[i]?.san, history[i + 1]?.san]);
  return pairs;
}

// Halaman login GitHub App; GitHub mengembalikan ?code=&state= ke redirect.
export const authorizeUrl = (clientId, redirect, state) =>
  `https://github.com/login/oauth/authorize?${new URLSearchParams({ client_id: clientId, redirect_uri: redirect, state })}`;

// Token tersimpan masih bisa dipakai? Diberi jeda 1 menit sebelum kedaluwarsa.
export const tokenValid = (auth, now = Date.now()) => !!auth?.token && (!auth.exp || auth.exp - 60_000 > now);
