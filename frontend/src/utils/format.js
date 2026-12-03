/**
 * utils/format.js : petites fonctions de mise en forme (pures, testables)
 */

/** 1536000 → "1,5 Mo" */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 o';
  const units = ['o', 'Ko', 'Mo', 'Go'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** i;
  return `${value.toLocaleString('fr-FR', { maximumFractionDigits: i === 0 ? 0 : 1 })} ${units[i]}`;
}

/** ISO → "2 déc. 2026, 14:05" */
export function formatDate(iso) {
  return new Date(iso).toLocaleString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Transforme les citations « [1] » d'une réponse en liens Markdown « [1](#source-1) »
 * pour pouvoir les afficher comme des pastilles cliquables.
 * N'intervient pas sur les liens Markdown déjà présents ([texte](url)).
 */
export function linkCitations(text) {
  return text.replace(/\[(\d{1,2})\](?!\()/g, '[$1](#source-$1)');
}
