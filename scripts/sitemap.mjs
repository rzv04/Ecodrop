import { readFile, writeFile } from 'node:fs/promises';

const origin = new URL(process.argv[2] ?? '');
if (origin.protocol !== 'https:' || origin.href !== origin.origin + '/') {
  throw new Error('Provide the public HTTPS origin, without a path.');
}

const output = new URL('../dist/ecodrop/browser/', import.meta.url);
const routes = ['/harta', '/despre', '/confidentialitate', '/termeni', '/accesibilitate'];
const entries = routes.map((path) => `  <url><loc>${origin.origin}${path}</loc></url>`);
await writeFile(
  new URL('sitemap.xml', output),
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n'),
);
const robots = await readFile(new URL('../public/robots.txt', import.meta.url), 'utf8');
await writeFile(
  new URL('robots.txt', output),
  `${robots.trimEnd()}\n\nSitemap: ${origin.origin}/sitemap.xml\n`,
);
