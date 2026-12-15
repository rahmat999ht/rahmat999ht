// Membuat kartu SVG WakaTime (7 hari terakhir) versi terang dan gelap.
// Dipanggil oleh .github/workflows/waka.yml; tanpa dependensi (Node 24 punya fetch).
const fs = require('fs');
const path = require('path');

const THEMES = {
  light: { bg: '#F4F2ED', text: '#24292f', muted: '#57606a', track: '#e2ded5', accent: '#1D9E75' },
  dark: { bg: '#242938', text: '#e6edf3', muted: '#8b949e', track: '#353b4b', accent: '#3fbf8f' },
};

// Warna bahasa mengikuti GitHub linguist; bahasa lain memakai warna aksen.
const LANG_COLORS = {
  Dart: '#00B4AB', PHP: '#4F5D95', Blade: '#f7523f', TypeScript: '#3178c6', JavaScript: '#f1e05a',
  Kotlin: '#A97BFF', Java: '#b07219', HTML: '#e34c26', CSS: '#663399', SCSS: '#c6538c', SQL: '#e38c00',
  Python: '#3572A5', Go: '#00ADD8', Vue: '#41b883', Swift: '#F05138', Bash: '#89e051', Shell: '#89e051',
  YAML: '#cb171e', JSON: '#8e8e8e', Markdown: '#083fa1', Groovy: '#4298b8', Gradle: '#02303a', Docker: '#384d54',
};

const W = 495;
const FONT = "'Segoe UI', Ubuntu, Helvetica, Arial, sans-serif";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function formatTime(seconds) {
  const total = Math.round((seconds || 0) / 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} mins`;
  return m === 0 ? `${h} hrs` : `${h} hrs ${m} mins`;
}

function renderCard(data, themeName) {
  const t = THEMES[themeName];
  const langs = (data.languages || []).filter((l) => l.percent > 0).slice(0, 5);
  const editors = (data.editors || []).filter((e) => e.percent > 0).slice(0, 3);
  const parts = [];

  parts.push(`<text x="25" y="38" fill="${t.accent}" font-size="15" font-weight="600">Coding time · last 7 days</text>`);

  let y;
  if (langs.length === 0) {
    parts.push(`<text x="25" y="80" fill="${t.text}" font-size="22" font-weight="700">No activity yet</text>`);
    parts.push(`<text x="25" y="106" fill="${t.muted}" font-size="13">Stats will appear here once WakaTime has tracked some coding this week.</text>`);
    y = 130;
  } else {
    parts.push(`<text x="25" y="76" fill="${t.text}" font-size="26" font-weight="700">${esc(formatTime(data.total_seconds))}</text>`);
    const barX = 140;
    const barW = 270;
    y = 108;
    for (const l of langs) {
      const color = LANG_COLORS[l.name] || t.accent;
      const w = Math.max(4, Math.round((barW * l.percent) / 100));
      parts.push(`<text x="25" y="${y + 9}" fill="${t.text}" font-size="13">${esc(l.name)}</text>`);
      parts.push(`<rect x="${barX}" y="${y}" width="${barW}" height="10" rx="5" fill="${t.track}"/>`);
      parts.push(`<rect x="${barX}" y="${y}" width="${w}" height="10" rx="5" fill="${color}"><animate attributeName="width" from="0" to="${w}" dur="0.8s" fill="freeze"/></rect>`);
      parts.push(`<text x="${W - 25}" y="${y + 9}" fill="${t.muted}" font-size="12" text-anchor="end">${l.percent.toFixed(1)}%</text>`);
      y += 26;
    }
    if (editors.length) {
      const list = editors.map((e) => `${e.name} ${Math.round(e.percent)}%`).join('  ·  ');
      parts.push(`<text x="25" y="${y + 14}" fill="${t.muted}" font-size="12">Editors: ${esc(list)}</text>`);
      y += 28;
    }
    y += 6;
  }

  const h = y;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-label="WakaTime coding stats, last 7 days">
<rect width="${W}" height="${h}" rx="10" fill="${t.bg}"/>
<g font-family="${FONT}">
${parts.join('\n')}
</g>
</svg>
`;
}

async function main() {
  const key = process.env.WAKATIME_API_KEY;
  if (!key) throw new Error('Secret WAKATIME_API_KEY belum diisi.');
  // Cara autentikasi sama dengan waka-readme-stats yang sudah terbukti jalan dengan token ini.
  const res = await fetch(`https://wakatime.com/api/v1/users/current/stats/last_7_days?api_key=${encodeURIComponent(key)}`);
  if (res.status === 201 || res.status === 202) {
    console.log('WakaTime masih menghitung statistik; kartu lama dipertahankan.');
    return;
  }
  if (!res.ok) throw new Error(`WakaTime API membalas status ${res.status}.`);
  const { data } = await res.json();
  for (const theme of Object.keys(THEMES)) {
    fs.writeFileSync(path.join(__dirname, `waka-${theme}.svg`), renderCard(data, theme));
  }
  console.log(`Kartu dibuat: ${formatTime(data.total_seconds)}, ${(data.languages || []).length} bahasa.`);
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = { renderCard, formatTime };
