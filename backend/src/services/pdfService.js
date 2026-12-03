/**
 * services/pdfService.js : ÉTAPE 2 du pipeline : extraire le texte des PDF
 * ----------------------------------------------------------------------------
 * On utilise pdfjs-dist (le moteur PDF de Firefox) plutôt qu'un loader « tout
 * en un » car il nous donne le texte PAGE PAR PAGE : c'est indispensable pour
 * pouvoir afficher plus tard « Source : contrat.pdf, page 4 ».
 *
 * Limite connue : un PDF scanné (image sans couche texte) ne contient pas de
 * texte extractible ; il faudrait un OCR (hors périmètre). On le détecte et on
 * renvoie une erreur explicite.
 */
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { AppError } from '../utils/AppError.js';

/**
 * Nettoie le texte brut d'une page :
 *  - recolle les mots coupés par un tiret en fin de ligne (« informa-\ntion »)
 *  - normalise les espaces multiples
 */
export function cleanText(text) {
  return text
    .replace(/(\w)-\n(\w)/g, '$1$2')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Extrait le texte de chaque page d'un PDF.
 *
 * @param {Buffer|Uint8Array} buffer  Contenu binaire du fichier PDF
 * @returns {Promise<{ pageCount: number, pages: { pageNumber: number, text: string }[] }>}
 */
export async function extractPdfPages(buffer) {
  // La « tâche de chargement » permet de libérer la mémoire à la fin (destroy)
  const loadingTask = getDocument({
    // pdf.js exige un Uint8Array « pur » (pas un Buffer Node)
    data: new Uint8Array(buffer),
    // Pas d'évaluation de code dynamique, et on coupe les avertissements bruyants
    isEvalSupported: false,
    useSystemFonts: true,
    verbosity: 0,
  });

  let pdf;
  try {
    pdf = await loadingTask.promise;
  } catch (err) {
    await loadingTask.destroy();
    throw new AppError(`Fichier PDF illisible ou corrompu (${err.message})`, 400, 'PDF_INVALID');
  }

  const pages = [];
  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();

      // Chaque "item" est un fragment de texte positionné sur la page.
      // hasEOL indique une fin de ligne : on la convertit en "\n".
      const raw = content.items
        .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : ''))
        .join('');

      const text = cleanText(raw);
      if (text.length > 0) pages.push({ pageNumber, text });
      page.cleanup();
    }
  } finally {
    await loadingTask.destroy();
  }

  if (pages.length === 0) {
    throw new AppError(
      "Aucun texte n'a pu être extrait de ce PDF (document scanné ?). Un OCR serait nécessaire.",
      422,
      'PDF_EMPTY',
    );
  }

  return { pageCount: pdf.numPages, pages };
}
