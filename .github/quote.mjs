import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';

// GitHub only allows links around complete images. Crop the same animated
// header into adjacent viewports, linking just the author's column.
const source = theme => `assets/hero-${theme}.svg`;
if (!existsSync(source('dark'))) process.exit(0); // unchanged scheduled run
const parts = [
  { x: 0, width: 560, alt: 'Wans: «idea -&gt; prompt -&gt; commit»' },
  { x: 560, width: 140, alt: '@TheDreamty' },
  { x: 700, width: 140, alt: '' },
];
for (const theme of ['dark', 'light']) {
  const svg = readFileSync(source(theme), 'utf8');
  const frame = 'width="840" height="300" viewBox="0 0 840 300"';
  const color = svg.match(/<rect x="[\d.]+" y="177"[^>]*fill="(#[a-f0-9]+)"/i)?.[1];
  const end = svg.match(/<animate attributeName="opacity"[^>]*begin="([\d.]+)s"/i)?.[1];
  if (!color || !end || !svg.includes(frame)) throw Error('Unexpected header format');
  const reveal = index => `<set attributeName="opacity" to="0" begin="0s" dur="${(+end + index * 0.05).toFixed(2)}s"/>`;
  for (const part of parts) {
    const {x, width} = part;
    let crop = svg.replace(frame, `width="${width}" height="300" viewBox="${x} 0 ${width} 300"`);
    if (x) crop = crop.replace(/<image\b[^>]*\/>/g, '');
    let label = '';
    if (x === 0) {
      label = `<text x="549" y="194" text-anchor="middle" font-size="19">${reveal(1)}&#8211;</text>`;
    } else if (x === 560) {
      const letters = Array.from(part.alt, (char, i) =>
        `<tspan text-decoration="underline">${reveal(i + 2)}${char}</tspan>`).join('');
      label = `<text x="564" y="194" font-size="19" font-weight="600">${letters}</text>`;
    }
    crop = crop.replace('</svg>', `<g fill="${color}">${label}</g></svg>`);
    const hash = createHash('sha256').update(crop).digest('hex').slice(0,16);
    part[theme] = `assets/header-${x}-${theme}-${hash}.svg`;
    writeFileSync(part[theme], crop);
  }
  unlinkSync(source(theme));
}
const header = parts.map(({dark,light,width,alt,x}) => {
  const percent = Math.floor(width / 840 * 100000) / 1000;
  const picture = `<picture><source media="(prefers-color-scheme: dark)" srcset="${dark}"><img src="${light}" width="${percent}%" alt="${alt}"></picture>`;
  return x === 560 ? `<a href="https://github.com/thedreamty">${picture}</a>` : picture;
}).join('');
const readme = readFileSync('README.md','utf8');
if (!readme.includes(source('light'))) throw Error('Missing header');
writeFileSync('README.md', readme.replace(/^.*assets\/hero-light\.svg.*$/m, header));
