import qrcode from '../vendor/qrcode.js';

export const MARGE = 4; // blanc obligatoire autour du QR, en modules

export function creerQr(lien) {
  try {
    const qr = qrcode(0, 'M');
    qr.addData(lien, 'Byte');
    qr.make();
    return { taille: qr.getModuleCount(), estNoir: (l, c) => qr.isDark(l, c) };
  } catch {
    return null; // lien trop long
  }
}

// Suites horizontales de modules noirs : [x, y, longueur], marge comprise.
export function bandes({ taille, estNoir }) {
  const r = [];
  for (let l = 0; l < taille; l++)
    for (let c = 0; c < taille; c++) {
      const debut = c;
      while (c < taille && estNoir(l, c)) c++;
      if (c > debut) r.push([debut + MARGE, l + MARGE, c - debut]);
    }
  return r;
}

export function versSvg(qr) {
  const n = qr.taille + 2 * MARGE;
  const d = bandes(qr).map(([x, y, l]) => `M${x} ${y}h${l}v1h-${l}z`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n * 10}" height="${n * 10}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path fill="#000" d="${d}"/></svg>`;
}

export const echellePng = (qr, cible = 2000) => Math.max(1, Math.round(cible / (qr.taille + 2 * MARGE)));
