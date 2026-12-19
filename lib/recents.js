const CLE = 'qr-recents', MAX = 12;

export function lire(stock) {
  try {
    const l = JSON.parse(stock.getItem(CLE));
    return Array.isArray(l) ? l.filter(x => typeof x === 'string').slice(0, MAX) : [];
  } catch { return []; }
}

function ecrire(stock, liste) {
  try { stock.setItem(CLE, JSON.stringify(liste)); } catch { /* navigation privée : tant pis */ }
  return liste;
}

export const ajouter = (stock, lien) =>
  ecrire(stock, [lien, ...lire(stock).filter(x => x !== lien)].slice(0, MAX));
export const retirer = (stock, lien) => ecrire(stock, lire(stock).filter(x => x !== lien));
