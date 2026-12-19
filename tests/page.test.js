import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import puppeteer from 'puppeteer-core';
import { PNG } from 'pngjs';
import { demarrer } from './serveur.js';
import { lireImage } from './lire.js';

const LIEN = 'https://example.com/photos?album=ete&n=3';
let serveur, nav, base, dossier;
before(async () => {
  serveur = await demarrer();
  base = `http://127.0.0.1:${serveur.address().port}/qr/`;
  nav = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  dossier = await mkdtemp(join(tmpdir(), 'qr-'));
  await mkdir('captures', { recursive: true });
});
after(async () => { await nav?.close(); serveur?.closeAllConnections(); serveur?.close(); await rm(dossier, { recursive: true, force: true }); });

async function ouvrir({ w = 390, h = 844, sombre = false, avant } = {}) {
  const ctx = await nav.createBrowserContext(), p = await ctx.newPage();
  p.erreurs = []; p.requetes = [];
  p.on('pageerror', e => p.erreurs.push(e.message));
  p.on('console', m => m.type() === 'error' && p.erreurs.push(m.text()));
  p.on('request', r => p.requetes.push(r.url()));
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 2 });
  await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: sombre ? 'dark' : 'light' }]);
  if (avant) await p.evaluateOnNewDocument(avant);
  await p.goto(base, { waitUntil: 'networkidle0' });
  return p;
}
const ecrire = (p, t) => p.evaluate(t => { const c = document.querySelector('#lien'); c.value = t; c.dispatchEvent(new Event('input', { bubbles: true })); }, t);
const message = p => p.$eval('#message', e => e.textContent);
const fini = p => p.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => {}))));
async function lireEcran(p) {
  await fini(p);
  const i = PNG.sync.read(Buffer.from(await (await p.$('#carte')).screenshot()));
  return lireImage(i.data, i.width, i.height);
}
const recents = p => p.$$eval('#recents li', l => l.map(x => x.querySelector('button').title));

test('taper un lien affiche un QR scannable, clair et sombre', async () => {
  for (const sombre of [false, true]) {
    const p = await ouvrir({ sombre });
    assert.equal(await p.$eval('#png', b => b.disabled), true);
    await p.type('#lien', LIEN);
    assert.equal(await lireEcran(p), LIEN);
    assert.equal(await p.$eval('#png', b => b.disabled), false);
    assert.deepEqual(p.erreurs, []);
  }
});

test('lien invalide ou trop long : message et aucun QR', async () => {
  const p = await ouvrir();
  await ecrire(p, LIEN);
  await ecrire(p, 'bonjour');
  await p.waitForFunction(() => document.querySelector('#message').textContent.includes('adresse'));
  assert.equal(await p.$eval('#png', b => b.disabled), true);
  assert.equal(await lireEcran(p), null);
  await ecrire(p, 'example.com/' + 'a'.repeat(3000));
  await p.waitForFunction(() => document.querySelector('#message').textContent.includes('trop long'));
  await ecrire(p, '');
  assert.equal(await message(p), '');
});

test('PNG et SVG téléchargés redonnent le lien, puis entrent dans Récents', async () => {
  const p = await ouvrir();
  const cdp = await p.createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dossier, browserContextId: p.browserContext().id, eventsEnabled: true });
  let finis = 0; cdp.on('Browser.downloadProgress', e => e.state === 'completed' && finis++);
  await ecrire(p, LIEN);
  assert.deepEqual(await recents(p), []);
  const place = () => p.$eval('#svg', b => b.getBoundingClientRect().top);
  const avant = await place();
  await p.click('#png'); await p.waitForSelector('#recents li');
  assert.equal(await place(), avant, 'les boutons ne doivent pas bouger');
  await p.click('#svg');
  for (let i = 0; finis < 2 && i < 100; i++) await new Promise(r => setTimeout(r, 50));
  assert.deepEqual((await readdir(dossier)).sort(), ['qr-example.com.png', 'qr-example.com.svg']);
  const i = PNG.sync.read(await readFile(join(dossier, 'qr-example.com.png')));
  assert.ok(Math.abs(i.width - 2000) <= 100);
  assert.equal(lireImage(i.data, i.width, i.height), LIEN);
  const svg = await readFile(join(dossier, 'qr-example.com.svg'), 'utf8');
  const q = await nav.newPage();
  await q.setViewport({ width: 600, height: 600 });
  await q.setContent(svg.replace(/width="\d+" height="\d+" viewBox/, 'width="500" height="500" viewBox'));
  const s = PNG.sync.read(Buffer.from(await q.screenshot()));
  assert.equal(lireImage(s.data, s.width, s.height), LIEN);
  await q.close();
  assert.deepEqual(await recents(p), [LIEN]);
  await p.reload({ waitUntil: 'networkidle0' });
  await p.click('#recents li button');
  assert.equal(await lireEcran(p), LIEN);
  await p.click('#recents li button.retirer');
  assert.deepEqual(await recents(p), []);
});

test('partage : fichier PNG transmis ; annulation silencieuse', async () => {
  const p = await ouvrir({ avant: () => {
    navigator.canShare = () => true;
    navigator.share = async d => { window.envoi = [d.files[0].name, d.files[0].type]; if (window.annuler) throw new DOMException('', 'AbortError'); };
  } });
  await ecrire(p, LIEN);
  await p.evaluate(() => { window.annuler = true; });
  await p.click('#partager'); await p.waitForFunction(() => window.envoi && !document.querySelector('#partager').disabled);
  await new Promise(r => setTimeout(r, 50));
  assert.equal(await message(p), ''); assert.deepEqual(await recents(p), []);
  await p.evaluate(() => { window.annuler = false; });
  await p.click('#partager'); await p.waitForSelector('#recents li');
  assert.deepEqual(await p.evaluate(() => window.envoi), ['qr-example.com.png', 'image/png']);
});

test('sans partage : le bouton copie l’image', async () => {
  const p = await ouvrir({ avant: () => {
    navigator.canShare = undefined;
    Object.defineProperty(navigator, 'clipboard', { value: { write: async i => { window.types = i[0].types; } } });
  } });
  assert.match(await p.$eval('#partager', b => b.textContent), /Copier/);
  await ecrire(p, LIEN); await p.click('#partager');
  await p.waitForFunction(() => document.querySelector('#message').textContent.includes('copiée'));
  assert.deepEqual(await p.evaluate(() => window.types), ['image/png']);
});

test('stockage interdit : l’outil marche quand même', async () => {
  const p = await ouvrir({ avant: () => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('', 'SecurityError'); } }) });
  await ecrire(p, LIEN);
  assert.equal(await lireEcran(p), LIEN);
  assert.deepEqual(p.erreurs, []);
});

test('léger, sans requête externe, et disponible hors connexion', async () => {
  const p = await ouvrir();
  await p.evaluate(() => navigator.serviceWorker.ready.then(r => r.active.state === 'activated' || new Promise(ok => r.active.addEventListener('statechange', ok))));
  assert.ok(p.requetes.every(u => u.startsWith(base) || /^(data|blob):/.test(u)), p.requetes.join('\n'));
  const poids = await p.evaluate(async () => {
    let t = 0;
    for (const n of await caches.keys()) { const c = await caches.open(n); for (const r of await c.keys()) t += (await (await c.match(r)).arrayBuffer()).byteLength; }
    return t;
  });
  console.log('poids total (octets) :', poids);
  assert.ok(poids > 50000 && poids < 100000, String(poids));
  await p.setOfflineMode(true);
  await p.reload({ waitUntil: 'load' });
  await ecrire(p, LIEN);
  assert.equal(await lireEcran(p), LIEN);
});

test('aucun débordement, et captures', async () => {
  for (const [nom, w, h] of [['petit', 320, 568], ['telephone', 390, 844], ['ordinateur', 1440, 900], ['paysage', 844, 390]])
    for (const sombre of [false, true]) {
      const p = await ouvrir({ w, h, sombre });
      if (nom !== 'petit') {
        await p.evaluate(() => localStorage.setItem('qr-recents', JSON.stringify(['https://example.com/photos/vacances-en-famille-au-bord-de-la-mer-2026', 'https://fr.wikipedia.org/wiki/QR_code', 'https://example.org/'])));
        await p.reload({ waitUntil: 'networkidle0' });
        await ecrire(p, LIEN);
      }
      await fini(p);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), nom);
      await p.screenshot({ path: `captures/${nom}-${sombre ? 'sombre' : 'clair'}.png` });
    }
});
