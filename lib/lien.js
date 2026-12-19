// Renvoie le lien complet, ou null si le texte n'est pas une adresse web.
export function normaliserLien(texte) {
  const t = texte.trim();
  if (!t || /\s/.test(t)) return null;
  const complet = /^https?:\/\//i.test(t);
  // Autre protocole (mailto:, javascript:...), sans confondre avec un port (site.fr:8080).
  if (!complet && /^[a-z][a-z0-9+-]*:(?!\d)/i.test(t)) return null;

  let url;
  try { url = new URL(complet ? t : 'https://' + t); } catch { return null; }
  if (url.username && !complet) return null; // adresse mail

  const hote = url.hostname;
  if (/^[\d.]+$/.test(hote)) return t.includes(hote) ? url.href : null; // "1.5" deviendrait 1.0.0.5
  const parties = hote.split('.');
  if (parties.length < 2 || parties.some(p => !p) || parties.at(-1).length < 2) return null;
  return url.href;
}

export const nomFichier = lien => 'qr-' + new URL(lien).hostname.replace(/^www\./, '');
