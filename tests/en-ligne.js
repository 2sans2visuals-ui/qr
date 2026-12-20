// Vérifie le site publié : node tests/en-ligne.js <adresse>
import puppeteer from 'puppeteer-core';
import { PNG } from 'pngjs';
import { lireImage } from './lire.js';
const url = process.argv[2], lien = 'https://example.com/photos?album=ete&n=3';
const n = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
try {
  const p = await n.newPage(), erreurs = [];
  p.on('pageerror', e => erreurs.push(e.message));
  p.on('response', r => r.status() >= 400 && erreurs.push(r.status() + ' ' + r.url()));
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await p.goto(url, { waitUntil: 'load' });
  const ms = await p.evaluate(() => Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd));
  const lire = async () => {
    await p.type('#lien', lien);
    await p.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => {}))));
    const i = PNG.sync.read(Buffer.from(await (await p.$('#carte')).screenshot()));
    return lireImage(i.data, i.width, i.height) === lien;
  };
  const enLigne = await lire();
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForFunction(() => navigator.serviceWorker.controller);
  await p.setOfflineMode(true);
  await p.reload({ waitUntil: 'load' });
  await p.click('#lien', { clickCount: 3 }); await p.keyboard.press('Backspace');
  const horsLigne = await lire();
  console.log({ chargementMs: ms, enLigne, horsLigne, erreurs });
  if (!enLigne || !horsLigne || erreurs.length) process.exitCode = 1;
} finally { await n.close(); }
