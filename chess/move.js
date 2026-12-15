// Catur lewat Issues: baca langkah dari judul Issue, simpan posisi di game.json,
// lalu tulis ulang bagian catur di README.md dan gambar papan board.svg.
// Tanpa TITLE: hanya render ulang README dan papan.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Chess } = require('chess.js');

// Gambar bidak Chessnut (Apache 2.0, lihat pieces/NOTICE.txt) dijadikan <symbol> di dalam board.svg.
const SYMBOLS = ['w', 'b']
  .flatMap((c) => ['K', 'Q', 'R', 'B', 'N', 'P'].map((t) => c + t))
  .map((id) => {
    const svg = fs.readFileSync(path.join(__dirname, 'pieces', `${id}.svg`), 'utf8');
    const inner = svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
    return `<symbol id="${id}" viewBox="0 0 800 800">${inner}</symbol>`;
  })
  .join('');
const START = '<!--START_SECTION:chess-->';
const END = '<!--END_SECTION:chess-->';
const side = (c) => (c === 'w' ? 'Putih' : 'Hitam');

const newState = () => ({ fen: new Chess().fen(), lastMover: null, history: [] });

function status(game) {
  if (game.isCheckmate()) return `Skakmat! **${side(game.turn() === 'w' ? 'b' : 'w')} menang.**`;
  if (game.isDraw()) return '**Remis.** Game selesai.';
  return `Giliran **${side(game.turn())}**${game.inCheck() ? ' (sedang skak!)' : ''}.`;
}

// Judul Issue datang dari siapa saja: hanya format di bawah ini yang diterima.
function play(state, title, author, owner) {
  const parts = String(title).trim().toLowerCase().split('|');
  if (parts[0] !== 'chess') return { ok: false, msg: 'Judul Issue harus diawali `chess|`.' };
  const game = new Chess(state.fen);

  if (parts[1] === 'new') {
    if (!game.isGameOver() && author !== owner) {
      return { ok: false, msg: 'Game masih berjalan. Game baru bisa dimulai setelah game ini selesai.' };
    }
    return { ok: true, state: newState(), msg: 'Game baru dimulai. Putih jalan duluan!' };
  }

  const m = parts[1] === 'move' && /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(parts[2] || '');
  if (!m) return { ok: false, msg: 'Format langkah tidak dikenal. Contoh: `chess|move|e2e4`.' };
  if (game.isGameOver()) return { ok: false, msg: 'Game sudah selesai. Mulai game baru dulu.' };
  if (author === state.lastMover) {
    return { ok: false, msg: 'Kamu baru saja jalan. Tunggu pemain lain mengambil giliran berikutnya.' };
  }

  // Huruf promosi hanya dipakai kalau langkahnya memang promosi (default ratu).
  const legal = game.moves({ verbose: true }).find(
    (x) => x.from === m[1] && x.to === m[2] && (!x.promotion || x.promotion === (m[3] || 'q')),
  );
  if (!legal) return { ok: false, msg: `Langkah \`${m[1]}${m[2]}\` tidak sah di posisi ini.` };
  const mv = game.move(legal);
  const next = { fen: game.fen(), lastMover: author, history: [...state.history, { san: mv.san, by: author, color: mv.color, from: mv.from, to: mv.to }] };
  return { ok: true, state: next, msg: `Langkah **${mv.san}** diterima. ${status(game)}\n\nLihat papan terbaru di profil.` };
}

function render(state, repo) {
  const game = new Chess(state.fen);
  const issue = (title) =>
    `https://github.com/${repo}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent('Klik **Create** saja, tidak perlu menulis apa pun.')}`;

  // ?v= berubah tiap langkah supaya GitHub tidak menampilkan papan lama dari cache.
  const v = `${state.history.length}-${state.fen.split(' ')[0].length}`;
  const out = [
    START,
    '',
    status(game),
    '',
    `<img src="chess/board.svg?v=${v}" width="400" alt="Papan catur. ${side(game.turn())} jalan." />`,
    '',
  ];

  if (game.isGameOver()) {
    out.push(`[Mulai game baru](${issue('chess|new')})`, '');
  } else {
    const byFrom = {};
    for (const mv of game.moves({ verbose: true })) {
      if (mv.promotion && mv.promotion !== 'q') continue; // promosi selalu jadi ratu
      (byFrom[mv.from] ||= []).push(`[${mv.to}](${issue(`chess|move|${mv.from}${mv.to}`)})`);
    }
    out.push('**Pilih langkah** (klik, lalu klik **Create** di halaman Issue):', '');
    for (const [from, links] of Object.entries(byFrom)) out.push(`- **${from}** → ${links.join(' · ')}`);
    out.push('');
  }

  const recent = state.history.slice(-5).reverse();
  if (recent.length) {
    out.push('**Langkah terakhir:**', '');
    for (const h of recent) out.push(`- ${side(h.color)} **${h.san}** oleh [@${h.by}](https://github.com/${h.by})`);
    out.push('');
  }
  out.push(END);
  return out.join('\n');
}

// Papan 8x8 sebagai satu gambar: petak gaya kayu, sorot langkah terakhir, tanda merah di raja yang diskak.
function boardSvg(state) {
  const game = new Chess(state.fen);
  const S = 60;
  const M = 22; // margin untuk koordinat
  const last = state.history.at(-1);
  const parts = [];

  game.board().forEach((rank, r) =>
    rank.forEach((p, c) => {
      const x = M + c * S;
      const y = M + r * S;
      const name = String.fromCharCode(97 + c) + (8 - r);
      parts.push(`<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="${(r + c) % 2 ? '#b58863' : '#f0d9b5'}"/>`);
      if (last && (name === last.from || name === last.to)) {
        parts.push(`<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="#9bc700" fill-opacity="0.45"/>`);
      }
      if (p && p.type === 'k' && p.color === game.turn() && game.inCheck()) {
        parts.push(`<circle cx="${x + S / 2}" cy="${y + S / 2}" r="${S / 2}" fill="#e24b4a" fill-opacity="0.55"/>`);
      }
      if (p) parts.push(`<use href="#${p.color}${p.type.toUpperCase()}" x="${x}" y="${y}" width="${S}" height="${S}"/>`);
    }),
  );

  const label = 'font-family="Segoe UI,Helvetica,Arial,sans-serif" font-size="13" fill="#8b949e" text-anchor="middle"';
  for (let i = 0; i < 8; i++) {
    parts.push(`<text x="${M + i * S + S / 2}" y="${M + 8 * S + 16}" ${label}>${String.fromCharCode(97 + i)}</text>`);
    parts.push(`<text x="${M / 2}" y="${M + i * S + S / 2 + 5}" ${label}>${8 - i}</text>`);
  }
  const W = M * 2 + 8 * S;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}"><defs>${SYMBOLS}</defs><rect x="${M - 3}" y="${M - 3}" width="${8 * S + 6}" height="${8 * S + 6}" rx="4" fill="#7a5a3c"/>${parts.join('')}</svg>\n`;
}

function replaceSection(readme, section) {
  const a = readme.indexOf(START);
  const b = readme.indexOf(END);
  if (a === -1 || b === -1 || b < a) throw new Error('Penanda bagian catur tidak ditemukan di README.md');
  return readme.slice(0, a) + section + readme.slice(b + END.length);
}

module.exports = { play, render, boardSvg, replaceSection, newState };

if (require.main === module) {
  const gameFile = path.join(__dirname, 'game.json');
  const readmeFile = path.join(__dirname, '..', 'README.md');
  const { TITLE = '', AUTHOR = '', OWNER = '', REPO = 'rahmat999ht/rahmat999ht' } = process.env;
  const replyFile = process.env.REPLY_FILE || path.join(os.tmpdir(), 'chess-reply.md');

  const state = fs.existsSync(gameFile) ? JSON.parse(fs.readFileSync(gameFile, 'utf8')) : newState();
  const res = TITLE ? play(state, TITLE, AUTHOR, OWNER) : { ok: true, state, msg: '' };
  if (res.ok) {
    fs.writeFileSync(gameFile, JSON.stringify(res.state, null, 2) + '\n');
    fs.writeFileSync(path.join(__dirname, 'board.svg'), boardSvg(res.state));
    const readme = fs.readFileSync(readmeFile, 'utf8');
    fs.writeFileSync(readmeFile, replaceSection(readme, render(res.state, REPO)));
  }
  fs.writeFileSync(replyFile, res.msg);
  console.log(res.ok ? 'OK' : 'DITOLAK', '-', res.msg);
}
