// Régénère les icônes PNG depuis icone.svg : node tests/icones.js
import { readFile } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
const svg = await readFile('icons/icone.svg', 'utf8');
const n = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await n.newPage();
for (const t of [180, 512]) {
  await p.setViewport({ width: t, height: t });
  await p.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${svg}`);
  await p.screenshot({ path: `icons/icone-${t}.png` });
}
await n.close();
