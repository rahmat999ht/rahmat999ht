// Membuat baris ikon "Languages and tools" (versi terang dan gelap) bergaya skillicons.
// Ubah daftar ROWS, lalu jalankan: node assets/make-icons.js   (butuh Node 18+ dan internet)
//
// Sumber ikon:
//   'id'                      -> skillicons.dev           (MIT)
//   { si: slug, light, dark } -> simple-icons             (CC0)
//   { lobe: name }            -> LobeHub icons            (MIT, lihat assets/ICONS-NOTICE.md)
//   { text, color }           -> kotak berisi teks (untuk tools tanpa logo resmi)
const fs = require('fs');
const path = require('path');

const ROWS = {
  pm: [
    { si: 'jira', light: '#0052CC', dark: '#2684FF' },
    { si: 'trello', light: '#0052CC', dark: '#2684FF' },
    { si: 'notion', light: '#000000', dark: '#FFFFFF' },
    { si: 'clickup', light: '#7B68EE', dark: '#7B68EE' },
  ],
  backend: [
    'nodejs', 'express', 'nestjs', 'prisma', 'php', 'mysql', 'postgres', 'mongodb', 'sqlite', 'firebase',
    { si: 'dbeaver', light: '#382923', dark: '#E8D9BE' },
  ],
  mobile: ['flutter', 'dart', 'kotlin', 'java'],
  web: ['html', 'css', 'js', 'ts', 'react', 'nextjs', 'tailwind', 'bootstrap', 'laravel', { text: 'Blade', color: '#FF2D20' }],
  tools: [
    'figma', 'postman', 'docker', 'git', 'linux', 'vscode', 'androidstudio',
    { lobe: 'antigravity-color' }, { lobe: 'claudecode-color' }, { lobe: 'codex-color' },
  ],
};
const PER_LINE = 6; // 6 per baris: 11 ikon jadi 6+5, lebih seimbang daripada 8+3
const BG = { light: '#F4F2ED', dark: '#242938' };

const get = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
};
const inner = (svg) => svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
// ID di tiap ikon diberi awalan unik agar tidak bentrok saat digabung dalam satu file.
const prefixIds = (s, p) =>
  s.replace(/id="([^"]+)"/g, `id="${p}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`).replace(/href="#([^"]+)"/g, `href="#${p}$1"`);

async function tile(icon, theme) {
  const bg = `<rect width="256" height="256" rx="60" fill="${BG[theme]}"/>`;
  const logo = (body) => `${bg}<svg x="53" y="53" width="150" height="150" viewBox="0 0 24 24">${body}</svg>`;
  if (typeof icon === 'string') return inner(await get(`https://skillicons.dev/icons?i=${icon}&theme=${theme}`));
  if (icon.si) {
    const d = /<path d="([^"]+)"/.exec(await get(`https://cdn.jsdelivr.net/npm/simple-icons@16/icons/${icon.si}.svg`))[1];
    return logo(`<path fill="${icon[theme]}" d="${d}"/>`);
  }
  if (icon.lobe) return logo(inner(await get(`https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@1/icons/${icon.lobe}.svg`)));
  return `${bg}<text x="128" y="152" text-anchor="middle" font-family="Segoe UI,Helvetica,Arial,sans-serif" font-weight="700" font-size="70" fill="${icon.color}">${icon.text}</text>`;
}

(async () => {
  for (const [name, icons] of Object.entries(ROWS)) {
    for (const theme of ['light', 'dark']) {
      const parts = [];
      for (const [i, icon] of icons.entries()) {
        const x = (i % PER_LINE) * 300;
        const y = Math.floor(i / PER_LINE) * 300;
        parts.push(`<g transform="translate(${x} ${y})">${prefixIds(await tile(icon, theme), `${name}${i}-`)}</g>`);
      }
      const w = Math.min(icons.length, PER_LINE) * 300 - 44;
      const h = Math.ceil(icons.length / PER_LINE) * 300 - 44;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${(w * 48) / 256}" height="${(h * 48) / 256}" viewBox="0 0 ${w} ${h}">${parts.join('')}</svg>\n`;
      fs.writeFileSync(path.join(__dirname, `${name}-${theme}.svg`), svg);
    }
    console.log('ok', name, icons.length, 'ikon');
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
