// Membuat ikon "Languages and tools" bergaya skillicons: satu file per ikon (terang & gelap),
// lalu menulis ulang tabel ikon di README.md di antara penanda ICONS:START / ICONS:END.
// Tiap ikon jadi gambar sendiri karena GitHub tidak bisa membuat link di dalam satu gambar SVG.
// Ubah daftar ROWS, lalu jalankan: node assets/make-icons.js   (butuh Node 18+ dan internet)
//
// Sumber ikon (kolom pertama):
//   'id'                      -> skillicons.dev           (MIT)
//   { si: slug, light, dark } -> simple-icons             (CC0)
//   { lobe: name }            -> LobeHub icons            (MIT, lihat assets/ICONS-NOTICE.md);
//                                logo satu warna (currentColor) diwarnai hitam/putih sesuai tema
//   { png: url }              -> logo PNG resmi dari situsnya (untuk yang tidak ada di koleksi ikon)
//   { text, color }           -> kotak berisi teks (untuk tools tanpa logo resmi)
const fs = require('fs');
const path = require('path');

const ROWS = [
  ['📋 Project management', [
    [{ si: 'jira', light: '#0052CC', dark: '#2684FF' }, 'Jira', 'https://www.atlassian.com/software/jira'],
    [{ si: 'trello', light: '#0052CC', dark: '#2684FF' }, 'Trello', 'https://trello.com'],
    [{ si: 'notion', light: '#000000', dark: '#FFFFFF' }, 'Notion', 'https://www.notion.com'],
    [{ si: 'clickup', light: '#7B68EE', dark: '#7B68EE' }, 'ClickUp', 'https://clickup.com'],
  ]],
  ['⚙️ Backend & DB', [
    ['nodejs', 'Node.js', 'https://nodejs.org'],
    ['express', 'Express', 'https://expressjs.com'],
    ['nestjs', 'NestJS', 'https://nestjs.com'],
    ['prisma', 'Prisma', 'https://www.prisma.io'],
    ['php', 'PHP', 'https://www.php.net'],
    ['mysql', 'MySQL', 'https://www.mysql.com'],
    ['postgres', 'PostgreSQL', 'https://www.postgresql.org'],
    ['mongodb', 'MongoDB', 'https://www.mongodb.com'],
    ['sqlite', 'SQLite', 'https://www.sqlite.org'],
    ['firebase', 'Firebase', 'https://firebase.google.com'],
    [{ si: 'dbeaver', light: '#382923', dark: '#E8D9BE' }, 'DBeaver', 'https://dbeaver.io'],
  ]],
  ['📱 Mobile', [
    ['flutter', 'Flutter', 'https://flutter.dev'],
    ['dart', 'Dart', 'https://dart.dev'],
    ['kotlin', 'Kotlin', 'https://kotlinlang.org'],
    ['java', 'Java', 'https://dev.java'],
  ]],
  ['🌐 Web', [
    ['html', 'HTML5', 'https://developer.mozilla.org/en-US/docs/Web/HTML'],
    ['css', 'CSS3', 'https://developer.mozilla.org/en-US/docs/Web/CSS'],
    ['js', 'JavaScript', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript'],
    ['ts', 'TypeScript', 'https://www.typescriptlang.org'],
    ['react', 'React', 'https://react.dev'],
    ['nextjs', 'Next.js', 'https://nextjs.org'],
    ['tailwind', 'Tailwind CSS', 'https://tailwindcss.com'],
    ['bootstrap', 'Bootstrap', 'https://getbootstrap.com'],
    ['laravel', 'Laravel', 'https://laravel.com'],
    [{ text: 'Blade', color: '#FF2D20' }, 'Blade', 'https://laravel.com/docs/blade'],
  ]],
  ['🧩 System design & tools', [
    ['figma', 'Figma / FigJam', 'https://www.figma.com'],
    ['postman', 'Postman', 'https://www.postman.com'],
    ['docker', 'Docker', 'https://www.docker.com'],
    ['git', 'Git', 'https://git-scm.com'],
    ['linux', 'Linux', 'https://www.kernel.org'],
    ['vscode', 'VS Code', 'https://code.visualstudio.com'],
    ['androidstudio', 'Android Studio', 'https://developer.android.com/studio'],
  ]],
  ['🤖 AI assistants', [
    [{ lobe: 'claude-color' }, 'Claude', 'https://www.claude.com'],
    [{ lobe: 'openai' }, 'ChatGPT', 'https://chatgpt.com'],
    [{ lobe: 'gemini-color' }, 'Gemini', 'https://gemini.google.com'],
    [{ lobe: 'deepseek-color' }, 'DeepSeek', 'https://www.deepseek.com'],
    [{ lobe: 'kimi-color' }, 'Kimi', 'https://www.kimi.com'],
    [{ lobe: 'perplexity-color' }, 'Perplexity', 'https://www.perplexity.ai'],
    [{ lobe: 'notebooklm' }, 'NotebookLM', 'https://notebooklm.google'],
  ]],
  ['🦾 AI agents & dev', [
    [{ lobe: 'claudecode-color' }, 'Claude Code', 'https://www.claude.com/product/claude-code'],
    [{ lobe: 'codex-color' }, 'Codex', 'https://openai.com/codex/'],
    [{ lobe: 'antigravity-color' }, 'Antigravity', 'https://antigravity.google'],
    [{ lobe: 'cursor' }, 'Cursor', 'https://cursor.com'],
    [{ lobe: 'mcp' }, 'MCP', 'https://modelcontextprotocol.io'],
    [{ lobe: 'n8n-color' }, 'n8n', 'https://n8n.io'],
    [{ lobe: 'ollama' }, 'Ollama', 'https://ollama.com'],
    [{ lobe: 'openrouter' }, 'OpenRouter', 'https://openrouter.ai'],
    [{ png: 'https://agentrouter.org/logo.png' }, 'AgentRouter', 'https://agentrouter.org'],
  ]],
];
const PER_LINE = 6; // maksimal 6 per baris; isi tiap baris dibagi rata (7 ikon jadi 4+3, bukan 6+1)
const SIZE = 48;
const BG = { light: '#F4F2ED', dark: '#242938' };
const INK = { light: '#1F2328', dark: '#FFFFFF' };
const README = path.join(__dirname, '..', 'README.md');

const get = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
};
const inner = (svg) => svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function tile(icon, theme) {
  const bg = `<rect width="256" height="256" rx="60" fill="${BG[theme]}"/>`;
  const logo = (body) => `${bg}<svg x="53" y="53" width="150" height="150" viewBox="0 0 24 24">${body}</svg>`;
  if (typeof icon === 'string') return inner(await get(`https://skillicons.dev/icons?i=${icon}&theme=${theme}`));
  if (icon.si) {
    const d = /<path d="([^"]+)"/.exec(await get(`https://cdn.jsdelivr.net/npm/simple-icons@16/icons/${icon.si}.svg`))[1];
    return logo(`<path fill="${icon[theme]}" d="${d}"/>`);
  }
  if (icon.lobe) {
    const svg = await get(`https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@1/icons/${icon.lobe}.svg`);
    // fill/fill-rule ada di tag <svg> luar yang dibuang inner(), jadi dipindah ke <g>.
    const root = svg.slice(0, svg.indexOf('>'));
    const attrs = ['fill', 'fill-rule'].map((k) => (root.match(new RegExp(` ${k}="([^"]+)"`)) || [])[0] || '').join('');
    return logo(`<g${attrs}>${inner(svg)}</g>`.replace(/currentColor/g, INK[theme]));
  }
  if (icon.png) {
    const r = await fetch(icon.png);
    if (!r.ok) throw new Error(`${r.status} ${icon.png}`);
    const b64 = Buffer.from(await r.arrayBuffer()).toString('base64');
    return `${bg}<image x="53" y="53" width="150" height="150" href="data:image/png;base64,${b64}"/>`;
  }
  return `${bg}<text x="128" y="152" text-anchor="middle" font-family="Segoe UI,Helvetica,Arial,sans-serif" font-weight="700" font-size="70" fill="${icon.color}">${icon.text}</text>`;
}

function linkedIcon(name, url) {
  const f = `./assets/icons/${slug(name)}`;
  return `<a href="${url}" title="${name}"><picture><source media="(prefers-color-scheme: dark)" srcset="${f}-dark.svg" /><img src="${f}-light.svg" alt="${name}" width="${SIZE}" height="${SIZE}" /></picture></a>`;
}

function table() {
  const rows = ROWS.map(([label, icons], r) => {
    const lines = [];
    const perLine = Math.ceil(icons.length / Math.ceil(icons.length / PER_LINE));
    for (let i = 0; i < icons.length; i += perLine) {
      lines.push(icons.slice(i, i + perLine).map(([, name, url]) => linkedIcon(name, url)).join('\n      '));
    }
    const width = r === 0 ? ' width="130"' : '';
    return `  <tr>\n    <td align="center"${width}><b>${label}</b></td>\n    <td>\n      ${lines.join('\n      <br />\n      ')}\n    </td>\n  </tr>`;
  });
  return `<table align="center">\n${rows.join('\n')}\n</table>`;
}

function writeReadme() {
  const raw = fs.readFileSync(README, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const text = raw.replace(/\r\n/g, '\n');
  const start = '<!--ICONS:START-->';
  const end = '<!--ICONS:END-->';
  const i = text.indexOf(start);
  const j = text.indexOf(end);
  if (i < 0 || j < i) throw new Error(`Penanda ${start} / ${end} tidak ada di README.md`);
  const out = `${text.slice(0, i + start.length)}\n${table()}\n${text.slice(j)}`;
  fs.writeFileSync(README, out.replace(/\n/g, eol));
}

async function main() {
  const names = ROWS.flatMap(([, icons]) => icons.map(([, name]) => slug(name)));
  const dup = names.find((n, i) => names.indexOf(n) !== i);
  if (dup) throw new Error(`Nama file ikon dobel: ${dup}`);
  if (!ROWS.every(([, icons]) => icons.every(([, , url]) => url.startsWith('https://')))) throw new Error('Semua link harus https://');
  const dir = path.join(__dirname, 'icons');
  fs.mkdirSync(dir, { recursive: true });
  for (const [label, icons] of ROWS) {
    for (const [icon, name] of icons) {
      for (const theme of ['light', 'dark']) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${SIZE}" height="${SIZE}" viewBox="0 0 256 256">${await tile(icon, theme)}</svg>\n`;
        fs.writeFileSync(path.join(dir, `${slug(name)}-${theme}.svg`), svg);
      }
    }
    console.log('ok', label, icons.length, 'ikon');
  }
  writeReadme();
  console.log('README.md diperbarui');
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

module.exports = { ROWS, slug, table };
