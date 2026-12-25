// Tek dosyalık index.html üretir.
// Kullanım: node build.mjs <node_modules klasörü> [--dev] [--out <dosya>]
//   Gerekenler: three 0.188, esbuild
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const here = dirname(fileURLToPath(import.meta.url)), nm = resolve(process.argv[2] || join(here, 'node_modules')), dev = process.argv.includes('--dev'), oi = process.argv.indexOf('--out'), hedef = oi > 0 ? resolve(process.argv[oi + 1]) : join(here, '..', 'index.html');
const esbuild = createRequire(pathToFileURL(join(nm, 'x.js')))('esbuild'), r = f => readFileSync(join(here, f), 'utf8'), b64 = f => readFileSync(join(here, 'yazi', f)).toString('base64');
const ortak = { bundle: true, format: 'iife', minify: !dev, write: false, target: 'es2020', legalComments: 'none', logLevel: 'warning', charset: 'utf8' };
// Ses üretimi ayrı bir işçide çalışır; kodu metin olarak ana dosyanın içine girer
const ses = (await esbuild.build({ ...ortak, entryPoints: [join(here, 'synth-worker.js')] })).outputFiles[0].text;
const sanal = { name: 'sanal', setup(b) { b.onResolve({ filter: /^virtual:synth$/ }, a => ({ path: a.path, namespace: 's' })); b.onLoad({ filter: /.*/, namespace: 's' }, () => ({ contents: 'export default ' + JSON.stringify(ses), loader: 'js' })); } };
const out = await esbuild.build({ ...ortak, entryPoints: [join(here, 'main.js')], alias: { three: join(nm, 'three/build/three.module.js') }, plugins: [sanal] });
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--'), css = (await esbuild.transform(r('style.css'), { loader: 'css', minify: !dev })).code;
const fonts = [['Head', 'brine.woff'], ['Body', 'rubik.woff'], ['Body', 'rubik-ext.woff', 1]].map(([n, f, ext]) => `@font-face{font-family:${n};font-weight:700;font-display:block;src:url(data:font/woff;base64,${b64(f)}) format('woff')${ext ? ';unicode-range:U+11E-11F,U+130,U+15E-15F' : ''}}`).join('\n');
const L = p => (existsSync(join(nm, p)) ? readFileSync(join(nm, p), 'utf8') : '');
const lic = `Scrap Tide\nCode, models, textures, music and sounds were made for this game; everything is computed on this device.\n\n=== three.js (MIT) ===\n${L('three/LICENSE')}\n=== Brine Display, made from Skranji (SIL OFL 1.1) ===\n${r('yazi/OFL-brine-display.txt')}\n=== Rubik (SIL OFL 1.1) ===\n${r('yazi/OFL-rubik.txt')}`.replace(/--+/g, m => '='.repeat(m.length));
const html = `<!doctype html>
<html lang="en" translate="no"><head><meta charset="utf-8"><meta name="google" content="notranslate"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><title>Scrap Tide</title><meta name="description" content="Defend a scrap-metal warship inside a glass bottle."><meta property="og:type" content="website"><meta property="og:title" content="Scrap Tide"><meta property="og:description" content="Defend a scrap-metal warship inside a glass bottle."><meta property="og:url" content="https://furkiozknn.github.io/scrap-tide/"><meta property="og:image" content="https://furkiozknn.github.io/scrap-tide/yayin/gamejolt-kapak.jpg"><meta property="og:image:width" content="1920"><meta property="og:image:height" content="1080"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#072228"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230b7d78'/%3E%3Cpath d='M19 2 6 18h8l-3 12 15-17h-9z' fill='%23ffc929' stroke='%2324100b' stroke-width='2' stroke-linejoin='round'/%3E%3C/svg%3E">
<!--
${lic}
-->
<style>${fonts}
${css}</style></head>
<body><canvas id="gl"></canvas><div id="boot"><b>SCRAP TIDE</b><i><u></u></i><p></p></div><noscript>Scrap Tide needs JavaScript.</noscript><script>${js}</script></body></html>
`;
writeFileSync(hedef, html);
console.log(hedef, (html.length / 1024).toFixed(0) + ' KB', /https?:\/\/(?!www\.w3\.org|scripts\.sil\.org|openfontlicense|github\.com|threejs\.org)[^"'\s)]+/.exec(html.replace(/<!--[\s\S]*?-->/, ''))?.[0] || 'dış adres yok');
