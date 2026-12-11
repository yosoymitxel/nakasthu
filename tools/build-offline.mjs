/**
 * BUILD-OFFLINE.MJS
 * Copia el juego a android-www/ y baja lo que viene de afuera (modelos de polyfork.dev,
 * sonidos de mixkit, texturas y los addons de three) para que el APK funcione sin red.
 * Uso: node tools/build-offline.mjs [carpeta]   (por defecto android-www)
 */
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.resolve(ROOT, process.argv[2] || 'android-www');
const COPY = ['index.html', 'main.js', 'src', 'assets', 'vendor'];
const HOSTS = ['polyfork.dev', 'assets.mixkit.co', 'www.transparenttextures.com'];
const URL_RE = new RegExp(`https://(?:${HOSTS.map(h => h.replace(/\./g, '\\.')).join('|')})/[^\\s'"\`)\\]]+`, 'g');
const TEXT = /\.(html|m?js|css|json)$/;
// Solo se bajan archivos; enlaces a páginas (licencias en comentarios, por ejemplo) se dejan
const ASSET = /\.(m?js|json|glb|gltf|bin|ktx2|png|jpe?g|webp|svg|mp3|ogg|wav)$/;
const assets = code => [...new Set(code.match(URL_RE) || [])].filter(u => ASSET.test(u));
const LOCAL = '/vendor/offline/';
const ADDONS_SRC = path.join(ROOT, 'node_modules/three/examples/jsm');
const ADDONS_URL = '/vendor/three-addons/';

const localPath = url => LOCAL + url.replace('https://', '');
const skipped = [];
const tryDownload = url => download(url).then(() => true, e => (skipped.push(`${url} (${e.message})`), false));

async function walk(dir) {
    const out = [];
    for (const e of await readdir(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) out.push(...await walk(p));
        else out.push(p);
    }
    return out;
}

async function download(url) {
    const dest = path.join(OUT, localPath(url));
    if (existsSync(dest)) return dest;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} al bajar ${url}`);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, Buffer.from(await res.arrayBuffer()));
    return dest;
}

// Copia un addon de three y, recursivamente, los archivos que importa por ruta relativa
const addons = new Set();
async function copyAddon(rel) {
    if (addons.has(rel)) return;
    addons.add(rel);
    const src = path.join(ADDONS_SRC, rel);
    const dest = path.join(OUT, ADDONS_URL, rel);
    await mkdir(path.dirname(dest), { recursive: true });
    await cp(src, dest);
    const code = await readFile(src, 'utf8');
    for (const [, spec] of code.matchAll(/from\s+['"](\.{1,2}\/[^'"]+)['"]/g)) {
        await copyAddon(path.posix.join(path.posix.dirname(rel), spec));
    }
}

// Revisa un módulo bajado: addons de three, URLs absolutas e imports relativos a su origen
const scanned = new Set();
async function scanModule(file, from) {
    if (scanned.has(file)) return;
    scanned.add(file);
    const code = await readFile(file, 'utf8');
    for (const [, rel] of code.matchAll(/['"]three\/addons\/([^'"]+)['"]/g)) await copyAddon(rel);
    let next = code;
    // Lo que aparece dentro de un modelo puede ser solo una referencia: si no baja, se anota
    // y decide la prueba sin red (check-offline), que ve lo que el juego pide de verdad
    for (const url of assets(code)) {
        if (!await tryDownload(url)) continue;
        if (/\.(m?js|json)$/.test(url)) await scanModule(path.join(OUT, localPath(url)), url);
        next = next.split(url).join(localPath(url));
    }
    for (const [, spec] of code.matchAll(/(?:from\s+|import\s*\(\s*)['"]((?:\.{1,2})?\/[^'"]+)['"]/g)) {
        const url = new URL(spec, from).href;
        if (!await tryDownload(url)) continue;
        if (/\.(m?js|json)$/.test(url)) await scanModule(path.join(OUT, localPath(url)), url);
        if (spec.startsWith('/')) next = next.split(`'${spec}'`).join(`'${localPath(url)}'`).split(`"${spec}"`).join(`"${localPath(url)}"`);
    }
    if (next !== code) await writeFile(file, next);
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
for (const f of COPY) await cp(path.join(ROOT, f), path.join(OUT, f), { recursive: true });

// Modelos 3D: el componente arma la URL con `${CDN}${id}.mjs`, así que se listan los ids
const backdrop = path.join(OUT, 'src/ui/components/Backdrop3D.js');
const src3d = await readFile(backdrop, 'utf8');
const ids = new Set(src3d.match(/'[a-z0-9]+(?:-[a-z0-9]+)*-[0-9a-f]{6}'/g).map(s => s.slice(1, -1)));
for (const id of ids) {
    const url = `https://polyfork.dev/cdn/${id}.mjs`;
    await scanModule(await download(url), url);
}
await writeFile(backdrop, src3d.replace("'https://polyfork.dev/cdn/'", `'${localPath('https://polyfork.dev/cdn/')}'`));

// index.html: addons locales y una CSP sin orígenes remotos
const indexFile = path.join(OUT, 'index.html');
let index = await readFile(indexFile, 'utf8');
index = index.replace(/(content="default-src[^"]*")/, m => m.replace(/\s*https:\/\/[^\s;"]+/g, ''));
index = index.replaceAll('https://unpkg.com/three@0.180.0/examples/jsm/', ADDONS_URL);
// La CSP permite el importmap por su hash: al cambiarlo hay que recalcularlo
const map = index.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1];
index = index.replace(/'sha256-[^']+'/, `'sha256-${createHash('sha256').update(map).digest('base64')}'`);
await writeFile(indexFile, index);

// Sonidos, texturas y cualquier otra URL de esos hosts en el código copiado.
// Son adornos: si un host no los entrega, el APK sale sin ellos en vez de fallar.
for (const file of await walk(OUT)) {
    if (!TEXT.test(file) || file.includes(`${path.sep}offline${path.sep}`)) continue;
    let code = await readFile(file, 'utf8');
    const urls = assets(code);
    if (!urls.length) continue;
    if (file.endsWith('AudioConfig.json')) {
        const config = JSON.parse(code);
        for (const [id, sound] of Object.entries(config)) {
            if (!URL_RE.test(sound.src)) continue;
            URL_RE.lastIndex = 0;
            if (await tryDownload(sound.src)) sound.src = localPath(sound.src);
            else delete config[id]; // sin entrada, Audio.play() no suena
        }
        URL_RE.lastIndex = 0;
        await writeFile(file, JSON.stringify(config, null, 4));
        continue;
    }
    for (const url of urls) {
        const local = await tryDownload(url) ? localPath(url) : 'data:,';
        // En el JS, `bg-[url('…')]` es un nombre de clase: se deja igual y se reescribe su regla en el CSS
        code = code.split(url).map((part, i, all) => i === all.length - 1 ? part : part + (file.endsWith('.js') && part.endsWith("bg-[url('") ? url : local)).join('');
    }
    await writeFile(file, code);
}
if (skipped.length) console.warn(`Sin descargar (el APK sale sin esto; la prueba sin red dice si hacía falta):\n  ${skipped.join('\n  ')}`);

const left = [];
for (const f of (await walk(OUT)).filter(f => TEXT.test(f))) {
    const url = assets((await readFile(f, 'utf8')).replace(/bg-\[url\('https:[^']+'\)\]/g, ''))[0];
    if (url && !f.includes(`${path.sep}offline${path.sep}`)) left.push(`${path.relative(OUT, f)}: ${url}`);
}
if (left.length) {
    console.error(`Quedaron URLs remotas:\n${left.join('\n')}`);
    process.exit(1);
}
console.log(`Listo: ${path.relative(ROOT, OUT)} con ${ids.size} modelos y ${addons.size} addons de three.`);
