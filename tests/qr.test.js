import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normaliserLien, nomFichier } from '../lib/lien.js';
import { creerQr, versSvg, echellePng } from '../lib/qr.js';
import { lireImage } from './lire.js';

test('complète et nettoie les liens', () => {
  assert.equal(normaliserLien('example.com'), 'https://example.com/');
  assert.equal(normaliserLien('  \nhttps://example.com/a?b=1&c=2#d \n'), 'https://example.com/a?b=1&c=2#d');
  assert.equal(normaliserLien('HTTP://Example.com/A'), 'http://example.com/A');
  assert.equal(normaliserLien('example.com:8080/x'), 'https://example.com:8080/x');
  assert.equal(normaliserLien('192.168.1.10/tv'), 'https://192.168.1.10/tv');
  assert.equal(normaliserLien('https://fr.wikipedia.org/wiki/Été'), 'https://fr.wikipedia.org/wiki/%C3%89t%C3%A9');
  assert.equal(normaliserLien('café.fr'), 'https://xn--caf-dma.fr/');
});

test('refuse ce qui n’est pas un lien web', () => {
  for (const t of ['', '   ', 'bonjour', 'deux mots.fr', 'javascript:alert(1)', 'mailto:a@b.fr', 'a@b.fr',
    'ftp://example.com', 'tel:0612345678', '1234', '1.5', 'https://', 'http://exemple', 'https//example.com', 'site.', '.fr', 'a..fr'])
    assert.equal(normaliserLien(t), null, t);
});

test('nomme les fichiers d’après le site', () => {
  assert.equal(nomFichier('https://www.example.com/a'), 'qr-example.com');
});

function pixels(svg) {
  const n = Number(svg.match(/viewBox="0 0 (\d+)/)[1]), e = 6, w = n * e;
  const d = new Uint8ClampedArray(w * w * 4).fill(255);
  for (const [, x, y, l] of svg.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g))
    for (let j = y * e; j < (+y + 1) * e; j++)
      for (let i = x * e; i < (+x + +l) * e; i++) d.fill(0, (j * w + i) * 4, (j * w + i) * 4 + 3);
  return [d, w, w];
}

test('le QR redonne exactement le lien', () => {
  for (const l of ['https://example.com/', 'https://example.com/a?b=1&c=%C3%A9#z', 'https://example.com/' + 'a1'.repeat(300)])
    assert.equal(lireImage(...pixels(versSvg(creerQr(l)))), l);
});

test('marge de 4 modules et fond blanc', () => {
  const qr = creerQr('https://example.com/'), svg = versSvg(qr);
  assert.match(svg, new RegExp(`viewBox="0 0 ${qr.taille + 8} ${qr.taille + 8}"`));
  assert.match(svg, /fill="#fff"/);
  assert.match(svg, /d="M4 4h7/);
});

test('lien trop long : null', () => assert.equal(creerQr('https://example.com/' + 'a'.repeat(3000)), null));

test('PNG proche de 2000 px à échelle entière', () => {
  for (const l of [20, 200, 2000]) {
    const qr = creerQr('https://example.com/' + 'a'.repeat(l)), e = echellePng(qr);
    assert.ok(Number.isInteger(e));
    assert.ok(Math.abs(e * (qr.taille + 8) - 2000) <= 100);
  }
});
