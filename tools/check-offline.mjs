/**
 * CHECK-OFFLINE.MJS
 * Abre android-www/ en Chromium con la red cortada (solo el servidor local responde),
 * entra a una partida y falla si el juego pidió algo de afuera. Deja captura en offline-*.png.
 * Uso: node tools/check-offline.mjs [carpeta]
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const DIR = path.resolve(process.argv[2] || 'android-www');
const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', webp: 'image/webp', mp3: 'audio/mpeg', ogg: 'audio/ogg', woff2: 'font/woff2', svg: 'image/svg+xml' };

const server = createServer(async (req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html');
    try {
        const body = await readFile(path.join(DIR, path.normalize(rel)));
        res.writeHead(200, { 'content-type': TYPES[rel.split('.').pop()] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end(); }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch();
const outside = [], missing = [], errors = [];
let failed = false;
for (const [name, viewport] of [['escritorio', { width: 1440, height: 960 }], ['movil', { width: 412, height: 860 }]]) {
    const page = await browser.newPage({ viewport });
    await page.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : (outside.push(r.request().url()), r.abort()));
    page.on('response', r => r.status() === 404 && missing.push(r.url()));
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base);
    await page.getByRole('heading', { name: 'NAKASTHU' }).waitFor({ timeout: 20000 });
    await page.waitForTimeout(4000); // da tiempo al fondo 3D a pedir sus modelos
    await page.screenshot({ path: `offline-${name}.png` });
    await page.close();
}
await browser.close();
server.close();

const report = (label, list) => { if (list.length) { failed = true; console.error(`${label}:\n  ${[...new Set(list)].join('\n  ')}`); } };
report('Pedidos fuera del APK', outside);
report('Archivos que faltan', missing);
report('Errores de JS', errors);
if (failed) process.exit(1);
console.log('Sin red: el juego carga y no pide nada de afuera.');
