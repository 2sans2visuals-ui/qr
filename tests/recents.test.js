import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lire, ajouter, retirer } from '../lib/recents.js';

const stock = (v = {}) => ({ getItem: k => v[k] ?? null, setItem: (k, x) => { v[k] = x; } });
const casse = { getItem() { throw new Error(); }, setItem() { throw new Error(); } };

test('plus récent d’abord, sans doublon, 12 au plus', () => {
  const s = stock();
  for (let i = 0; i < 15; i++) ajouter(s, 'https://a.fr/' + i);
  assert.equal(lire(s).length, 12);
  assert.equal(lire(s)[0], 'https://a.fr/14');
  ajouter(s, 'https://a.fr/10');
  assert.equal(lire(s).length, 12);
  assert.equal(lire(s)[0], 'https://a.fr/10');
  assert.ok(!retirer(s, 'https://a.fr/10').includes('https://a.fr/10'));
  assert.equal(lire(s).length, 11);
});

test('stockage corrompu ou interdit : liste vide, pas d’erreur', () => {
  assert.deepEqual(lire(stock({ 'qr-recents': '{oups' })), []);
  assert.deepEqual(lire(stock({ 'qr-recents': '{"a":1}' })), []);
  assert.deepEqual(lire(stock({ 'qr-recents': '[1,"https://a.fr/"]' })), ['https://a.fr/']);
  assert.deepEqual(lire(casse), []);
  assert.deepEqual(lire(null), []);
  assert.deepEqual(ajouter(casse, 'https://a.fr/'), ['https://a.fr/']);
});
