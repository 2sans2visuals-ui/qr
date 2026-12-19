import { normaliserLien, nomFichier } from './lib/lien.js';
import { creerQr, versSvg, echellePng, bandes, MARGE } from './lib/qr.js';
import { lire, ajouter, retirer } from './lib/recents.js';

const $ = id => document.getElementById(id);
const champ = $('lien'), message = $('message'), image = $('qr'), carte = $('carte'), action = $('champ-action');
const boutons = [$('partager'), $('png'), $('svg')];

const stock = (() => { try { return localStorage; } catch { return null; } })();
let lien = null, qr = null, minuteur;

const dire = texte => { clearTimeout(minuteur); message.textContent = texte; };

function actualiser() {
  dire('');
  action.textContent = champ.value ? 'Effacer' : 'Coller';
  const nouveau = normaliserLien(champ.value);
  const avait = qr;
  if (nouveau !== lien) {
    lien = nouveau;
    qr = lien && creerQr(lien);
    if (qr) {
      image.src = 'data:image/svg+xml,' + encodeURIComponent(versSvg(qr));
      if (!avait) {
        image.classList.remove('apparait');
        void image.offsetWidth; // relance l'animation
        image.classList.add('apparait');
      }
    }
  }
  image.hidden = !qr;
  carte.querySelector('.attente').toggleAttribute('hidden', !!qr);
  carte.setAttribute('aria-label', qr ? 'QR code vers ' + lien : 'Aucun QR code pour l’instant');
  for (const b of boutons) b.disabled = !qr;

  if (lien && !qr) dire('Ce lien est trop long pour un QR code.');
  else if (!lien && champ.value.trim())
    // On laisse finir de taper avant de signaler une erreur.
    minuteur = setTimeout(() => dire('Entre une adresse web complète, comme exemple.fr.'), 700);
}

function ouvrir(texte) {
  champ.value = texte;
  actualiser();
}

function creerPng() {
  const e = echellePng(qr), n = (qr.taille + 2 * MARGE) * e;
  const toile = document.createElement('canvas');
  toile.width = toile.height = n;
  const c = toile.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, n, n);
  c.fillStyle = '#000';
  for (const [x, y, l] of bandes(qr)) c.fillRect(x * e, y * e, l * e, e);
  return new Promise((ok, non) => toile.toBlob(b => (b ? ok(b) : non(new Error('PNG'))), 'image/png'));
}

function telecharger(blob, nom) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

function afficherRecents(liste) {
  $('bloc-recents').hidden = !liste.length;
  $('recents').replaceChildren(...liste.map(l => {
    const li = document.createElement('li');
    const o = document.createElement('button'), r = document.createElement('button');
    o.type = r.type = 'button';
    o.className = 'ouvrir'; o.title = l;
    o.textContent = l.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    o.onclick = () => { ouvrir(l); scrollTo({ top: 0, behavior: 'smooth' }); };
    r.className = 'retirer'; r.textContent = '×';
    r.setAttribute('aria-label', 'Retirer ' + o.textContent);
    r.onclick = () => { afficherRecents(retirer(stock, l)); };
    li.append(o, r);
    return li;
  }));
}
const retenir = l => afficherRecents(ajouter(stock, l));

const partageable = (() => {
  try { return navigator.canShare({ files: [new File([''], 'qr.png', { type: 'image/png' })] }); } catch { return false; }
})();
if (!partageable) $('partager').textContent = 'Copier l’image';

$('partager').onclick = async () => {
  const l = lien;
  dire('');
  try {
    if (partageable) {
      await navigator.share({ files: [new File([await creerPng()], nomFichier(l) + '.png', { type: 'image/png' })] });
    } else {
      // Safari exige que la promesse soit donnée telle quelle.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': creerPng() })]);
      dire('Image copiée.');
    }
    retenir(l);
  } catch (e) {
    if (e.name !== 'AbortError') dire(`${partageable ? 'Le partage' : 'La copie'} n’a pas marché. Utilise PNG à la place.`);
  }
};
$('png').onclick = async () => {
  const l = lien;
  try {
    telecharger(await creerPng(), nomFichier(l) + '.png');
    retenir(l);
  } catch { dire('L’image n’a pas pu être créée. Utilise SVG à la place.'); }
};
$('svg').onclick = () => {
  telecharger(new Blob([versSvg(qr)], { type: 'image/svg+xml' }), nomFichier(lien) + '.svg');
  retenir(lien);
};

action.onclick = async () => {
  if (champ.value) { ouvrir(''); champ.focus(); return; }
  try { ouvrir(await navigator.clipboard.readText()); }
  catch { champ.focus(); dire('Colle le lien directement dans le champ.'); }
};
champ.addEventListener('input', actualiser);
champ.addEventListener('keydown', e => { if (e.key === 'Enter') champ.blur(); });

afficherRecents(lire(stock));
actualiser(); // le navigateur peut avoir gardé l'ancien texte
navigator.serviceWorker?.register('sw.js').catch(() => {});
